import type { InputKind, ReputationResult } from "./types";

/**
 * Port for external LLM inference over already-redacted text.
 * Implementations live in `src/providers/` and return raw unvalidated model output.
 */
export interface LlmPort {
  analyze(
    redactedText: string,
    context: {
      readonly kind: InputKind;
      readonly deterministicSummary: string;
    },
  ): Promise<unknown>;
}

/**
 * Port for external URL reputation lookups (such as Google Safe Browsing).
 */
export interface UrlReputationPort {
  check(urls: readonly string[]): Promise<ReputationResult[]>;
}

/**
 * Port for translating user-facing guidance into another language.
 */
export interface TranslatePort {
  translate(text: string, targetLang: string): Promise<string>;
}
