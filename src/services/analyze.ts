import type {
  LlmFallbackProviderName,
  LlmProviderName,
  SupportedRequestLanguage,
} from "@/config/env";
import {
  analyzeDeterministic,
  buildAnalysisPrompt,
  fuse,
  locateEvidenceSpans,
  redact,
  RISK_LEVEL_LABELS,
  validateInput,
  type AnalysisInput,
  type InputLimits,
  type InputValidationErrorCode,
  type LlmPort,
  type ReputationResult,
  type TranslatePort,
  type UrlReputationPort,
} from "@/core";
import { defangUrl } from "@/core/url/parse";
import type { ProviderSlot } from "@/providers";
import { stripUrlQueryAndFragment } from "@/providers/safeBrowsing";
import type {
  AnalyzeRequestBody,
  AnalyzeResponse,
  DegradedReason,
} from "@/contracts/analyzeResponse";
import { executeLlmWithFallback } from "./llmOrchestrator";
import type { StructuredLogger } from "./logger";
import { translateExplanation } from "./translate";

export interface AnalyzeServiceDeps {
  readonly primaryProvider: LlmProviderName;
  readonly fallbackProvider: LlmFallbackProviderName;
  readonly llmProviders: ReadonlyMap<LlmProviderName, ProviderSlot<LlmPort>>;
  readonly urlReputation: ProviderSlot<UrlReputationPort>;
  readonly translate: ProviderSlot<TranslatePort>;
  readonly limits: InputLimits;
  readonly now: () => Date;
  readonly newNonce: () => string;
  readonly logger: StructuredLogger;
}

export type AnalyzeServiceResult =
  | { readonly ok: true; readonly response: AnalyzeResponse }
  | {
      readonly ok: false;
      readonly error: { readonly code: InputValidationErrorCode; readonly message: string };
    };

/**
 * Builds the stateless analysis service using dependency-injected provider ports.
 */
export function createAnalyzeService(deps: AnalyzeServiceDeps) {
  return {
    async analyze(
      rawRequest: AnalyzeRequestBody,
      requestIdOverride?: string,
    ): Promise<AnalyzeServiceResult> {
      const startedAtMs = deps.now().getTime();
      const requestId = requestIdOverride ?? deps.newNonce();

      const validated = validateInput(
        {
          kind: rawRequest.kind,
          text: rawRequest.text,
          ...(rawRequest.senderHint !== undefined ? { senderHint: rawRequest.senderHint } : {}),
        },
        deps.limits,
      );

      if (!validated.ok) {
        return { ok: false, error: validated.error };
      }

      const input: AnalysisInput = validated.value;
      const deterministic = analyzeDeterministic(input, { maxUrls: deps.limits.maxUrls });

      const redactedBody = redact(input.text).redactedText;
      const redactedSenderHint =
        input.senderHint !== undefined
          ? redact(input.senderHint).redactedText.slice(0, 100)
          : undefined;

      const llmTextInput =
        redactedSenderHint !== undefined && redactedSenderHint.length > 0
          ? `[Sender hint: ${redactedSenderHint}]\n${redactedBody}`
          : redactedBody;

      const httpTargets: Array<{ readonly raw: string; readonly normalized: string }> = [];
      for (const parsed of deterministic.parsedUrls) {
        if (!parsed.ok) continue;
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          const stripped = stripUrlQueryAndFragment(parsed.normalizedUrl);
          if (stripped !== null) {
            httpTargets.push({ raw: parsed.original, normalized: parsed.normalizedUrl });
          }
        }
      }

      const prompt = buildAnalysisPrompt({
        redactedText: llmTextInput,
        kind: input.kind,
        firedRules: deterministic.findings
          .filter((f) => f.family !== "NEG")
          .map((f) => ({ id: f.ruleId, label: f.label })),
        urls: httpTargets.map((u) => defangUrl(u.raw)),
        brands: Array.from(new Set(deterministic.entities.brandMentions.map((b) => b.brandId))),
        nonce: deps.newNonce(),
        maxChars: deps.limits.maxChars,
      });

      const reputationPromise: Promise<{
        readonly results: readonly ReputationResult[];
        readonly degraded: boolean;
        readonly statusLabel: string;
      }> = (async () => {
        if (httpTargets.length === 0) {
          return { results: [], degraded: false, statusLabel: "no_urls" };
        }
        if (deps.urlReputation.status !== "configured") {
          return {
            results: httpTargets.map((t) => ({ url: t.normalized, verdict: "unknown" as const })),
            degraded: true,
            statusLabel: "not_configured",
          };
        }
        try {
          const results = await deps.urlReputation.provider.check(
            httpTargets.map((t) => t.normalized),
          );
          const allUnknown = results.length > 0 && results.every((r) => r.verdict === "unknown");
          return {
            results,
            degraded: allUnknown,
            statusLabel: allUnknown ? "unavailable" : "ok",
          };
        } catch {
          return {
            results: httpTargets.map((t) => ({ url: t.normalized, verdict: "unknown" as const })),
            degraded: true,
            statusLabel: "failed",
          };
        }
      })();

      const llmPromise = executeLlmWithFallback(
        deps.primaryProvider,
        deps.fallbackProvider,
        deps.llmProviders,
        prompt,
        deterministic.normalised,
      );

      const [repSettled, llmSettled] = await Promise.allSettled([reputationPromise, llmPromise]);

      const repOutcome =
        repSettled.status === "fulfilled"
          ? repSettled.value
          : { results: [] as ReputationResult[], degraded: true, statusLabel: "failed" };

      const llmOutcome =
        llmSettled.status === "fulfilled"
          ? llmSettled.value
          : { opinion: null, usedProvider: null, degraded: true, statusLabel: "failed" };

      const finalAnalysis = fuse(deterministic, {
        reputation: repOutcome.results,
        modelOpinion: llmOutcome.opinion,
      });

      const rawEvidence = llmOutcome.opinion?.evidence ?? [];
      const locatedEvidence = locateEvidenceSpans(
        deterministic.normalised,
        rawEvidence.map((e) => e.quote),
      );
      const whyByQuote = new Map(rawEvidence.map((e) => [e.quote, e.why]));
      const evidencePairs = locatedEvidence.map((item) => ({
        quote: item.quote,
        spans: [...item.spans],
        why: whyByQuote.get(item.quote) ?? "",
      }));

      const requestedLang: SupportedRequestLanguage = rawRequest.language ?? "en";
      const modelSummary: string | null = llmOutcome.opinion?.plainSummary ?? null;
      let translated = false;
      let translationDegraded = false;
      let translatedPayload: AnalyzeResponse["translated"] = null;

      if (requestedLang !== "en" && modelSummary !== null) {
        const transResult = await translateExplanation({
          plainSummary: modelSummary,
          evidenceWhys: evidencePairs.map((e) => e.why),
          targetLang: requestedLang,
          translateSlot: deps.translate,
        });
        translated = transResult.translated;
        translationDegraded = transResult.degraded;
        if (transResult.translated) {
          translatedPayload = {
            language: requestedLang,
            summary: transResult.plainSummary,
            evidenceWhys: [...transResult.evidenceWhys],
          };
        }
      }

      const degraded: DegradedReason[] = [];
      if (llmOutcome.degraded) degraded.push("model_unavailable");
      if (repOutcome.degraded) degraded.push("reputation_unavailable");
      if (translationDegraded) degraded.push("translation_unavailable");

      const linksChecked = repOutcome.results.map((r) => ({
        display: defangUrl(r.url),
        verdict: r.verdict,
        ...(r.threatTypes !== undefined ? { threatTypes: [...r.threatTypes] } : {}),
        googleDerived: r.verdict === "listed" || r.verdict === "not_listed",
      }));

      const reputationChecked =
        httpTargets.length > 0 && repOutcome.results.some((r) => r.verdict !== "unknown");
      const durationMs = Math.max(0, deps.now().getTime() - startedAtMs);

      deps.logger.log({
        requestId,
        route: "/api/analyze",
        status: 200,
        inputLength: input.text.length,
        level: finalAnalysis.level,
        ruleIds: finalAnalysis.findings.map((f) => f.ruleId),
        providerStatuses: { llm: llmOutcome.statusLabel, reputation: repOutcome.statusLabel },
        latencyMs: durationMs,
        degraded,
      });

      return {
        ok: true,
        response: {
          schemaVersion: 1,
          analysis: {
            level: finalAnalysis.level,
            label: RISK_LEVEL_LABELS[finalAnalysis.level],
            confidence: finalAnalysis.confidence,
            scamType: finalAnalysis.scamType,
            findings: finalAnalysis.findings.map((f) => ({
              ruleId: f.ruleId,
              family: f.family,
              weight: f.weight,
              label: f.label,
              why: f.why,
              spans: [...f.spans],
            })),
            tacticMeter: finalAnalysis.tacticMeter,
            whatWouldChangeThis: [...finalAnalysis.whatWouldChangeThis],
            missingInfo: [...finalAnalysis.missingInfo],
          },
          evidence: evidencePairs,
          modelSummary,
          linksChecked,
          translation: { language: requestedLang, translated },
          translated: translatedPayload,
          meta: {
            usedModel: finalAnalysis.usedModel,
            modelProvider: llmOutcome.usedProvider,
            reputationChecked,
            degraded,
            durationMs,
            requestId,
          },
        },
      };
    },
  };
}
