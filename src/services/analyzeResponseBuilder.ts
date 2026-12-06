import type { LlmProviderName, SupportedRequestLanguage } from "@/config/env";
import type { AnalyzeResponse, DegradedReason } from "@/contracts/analyzeResponse";
import { RISK_LEVEL_LABELS, type FinalAnalysis, type ReputationResult, type Span } from "@/core";
import { defangUrl } from "@/core/url/parse";

export interface BuildAnalyzeResponseParams {
  readonly finalAnalysis: FinalAnalysis;
  readonly evidencePairs: ReadonlyArray<{
    readonly quote: string;
    readonly spans: Span[];
    readonly why: string;
  }>;
  readonly modelSummary: string | null;
  readonly repResults: readonly ReputationResult[];
  readonly repDegraded: boolean;
  readonly llmDegraded: boolean;
  readonly usedProvider: LlmProviderName | null;
  readonly translationDegraded: boolean;
  readonly translated: boolean;
  readonly translatedPayload: AnalyzeResponse["translated"];
  readonly requestedLang: SupportedRequestLanguage;
  readonly httpTargetCount: number;
  readonly durationMs: number;
  readonly requestId: string;
}

/**
 * Serializes fused core analysis, defanged URL reputation results, and optional
 * translation payload into the public version-1 `AnalyzeResponse` DTO.
 */
export function buildAnalyzeResponse(params: BuildAnalyzeResponseParams): {
  readonly response: AnalyzeResponse;
  readonly degraded: DegradedReason[];
} {
  const {
    finalAnalysis,
    evidencePairs,
    modelSummary,
    repResults,
    repDegraded,
    llmDegraded,
    usedProvider,
    translationDegraded,
    translated,
    translatedPayload,
    requestedLang,
    httpTargetCount,
    durationMs,
    requestId,
  } = params;

  const degraded: DegradedReason[] = [];
  if (llmDegraded) degraded.push("model_unavailable");
  if (repDegraded) degraded.push("reputation_unavailable");
  if (translationDegraded) degraded.push("translation_unavailable");

  const linksChecked = repResults.map((r) => ({
    display: defangUrl(r.url),
    verdict: r.verdict,
    ...(r.threatTypes !== undefined ? { threatTypes: [...r.threatTypes] } : {}),
    googleDerived: r.verdict === "listed" || r.verdict === "not_listed",
  }));

  const reputationChecked = httpTargetCount > 0 && repResults.some((r) => r.verdict !== "unknown");

  return {
    degraded,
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
      evidence: [...evidencePairs],
      modelSummary,
      linksChecked,
      translation: { language: requestedLang, translated },
      translated: translatedPayload,
      meta: {
        usedModel: finalAnalysis.usedModel,
        modelProvider: usedProvider,
        reputationChecked,
        degraded,
        durationMs,
        requestId,
      },
    },
  };
}
