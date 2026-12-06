import type { LlmFallbackProviderName, LlmProviderName } from "@/config/env";
import {
  sanitizeModelOpinion,
  type LlmPort,
  type LlmPrompt,
  type ModelOpinion,
  type NormalisedText,
} from "@/core";
import { ProviderError, type ProviderSlot } from "@/providers";

export interface LlmExecutionOutcome {
  readonly opinion: ModelOpinion | null;
  readonly usedProvider: LlmProviderName | null;
  readonly degraded: boolean;
  readonly statusLabel: string;
}

const FALLBACK_TRIGGER_KINDS = new Set([
  "timeout",
  "upstream",
  "invalid_response",
  "truncated",
  "rate_limited",
]);

async function callSingleLlmWithRepair(
  provider: LlmPort,
  prompt: LlmPrompt,
  normalisedText: NormalisedText,
): Promise<ModelOpinion | null> {
  const firstRaw = await provider.analyze(prompt);
  const firstSanitized = sanitizeModelOpinion(firstRaw, normalisedText);
  if (firstSanitized !== null) {
    return firstSanitized;
  }

  const repairPrompt: LlmPrompt = {
    system: prompt.system,
    user: `${prompt.user}\n\nREPAIR REMINDER: Return ONLY one valid JSON object matching the exact schema keys, enum values, and length limits.`,
  };
  const retryRaw = await provider.analyze(repairPrompt);
  return sanitizeModelOpinion(retryRaw, normalisedText);
}

function shouldRetryWithFallback(error: unknown): boolean {
  if (error instanceof ProviderError) {
    return FALLBACK_TRIGGER_KINDS.has(error.kind);
  }
  return true;
}

/**
 * Executes primary LLM call with one schema-repair retry and optional fallback provider on failure.
 */
export async function executeLlmWithFallback(
  primaryProvider: LlmProviderName,
  fallbackProvider: LlmFallbackProviderName,
  llmProviders: ReadonlyMap<LlmProviderName, ProviderSlot<LlmPort>>,
  prompt: LlmPrompt,
  normalised: NormalisedText,
): Promise<LlmExecutionOutcome> {
  const primarySlot = llmProviders.get(primaryProvider);
  const hasFallback = fallbackProvider !== "none" && fallbackProvider !== primaryProvider;
  const fallbackSlot = hasFallback ? llmProviders.get(fallbackProvider) : undefined;

  if (primarySlot?.status === "configured") {
    try {
      const opinion = await callSingleLlmWithRepair(primarySlot.provider, prompt, normalised);
      if (opinion !== null) {
        return {
          opinion,
          usedProvider: primaryProvider,
          degraded: false,
          statusLabel: `${primaryProvider}:ok`,
        };
      }
      return {
        opinion: null,
        usedProvider: null,
        degraded: true,
        statusLabel: `${primaryProvider}:unusable`,
      };
    } catch (err) {
      if (hasFallback && fallbackSlot?.status === "configured" && shouldRetryWithFallback(err)) {
        try {
          const fbOpinion = await callSingleLlmWithRepair(
            fallbackSlot.provider,
            prompt,
            normalised,
          );
          if (fbOpinion !== null) {
            return {
              opinion: fbOpinion,
              usedProvider: fallbackProvider,
              degraded: false,
              statusLabel: `${primaryProvider}:failed->${fallbackProvider}:ok`,
            };
          }
        } catch {
          return {
            opinion: null,
            usedProvider: null,
            degraded: true,
            statusLabel: `${primaryProvider}:failed->${fallbackProvider}:failed`,
          };
        }
      }

      return {
        opinion: null,
        usedProvider: null,
        degraded: true,
        statusLabel: `${primaryProvider}:failed`,
      };
    }
  }

  if (hasFallback && fallbackSlot?.status === "configured") {
    try {
      const fbOpinion = await callSingleLlmWithRepair(fallbackSlot.provider, prompt, normalised);
      if (fbOpinion !== null) {
        return {
          opinion: fbOpinion,
          usedProvider: fallbackProvider,
          degraded: false,
          statusLabel: `${fallbackProvider}:ok`,
        };
      }
    } catch {
      return {
        opinion: null,
        usedProvider: null,
        degraded: true,
        statusLabel: `${fallbackProvider}:failed`,
      };
    }
  }

  return {
    opinion: null,
    usedProvider: null,
    degraded: true,
    statusLabel: "not_configured",
  };
}
