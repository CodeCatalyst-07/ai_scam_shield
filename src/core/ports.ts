import type { LlmPrompt } from "./model/prompt";
import type { ReputationResult } from "./types";

/**
 * Port for external LLM inference over already-redacted prompts.
 * Implementations live in `src/providers/` and return raw unvalidated model output.
 */
export interface LlmPort {
  analyze(prompt: LlmPrompt): Promise<unknown>;
}

/**
 * Port for external URL reputation lookups (such as Google Safe Browsing).
 */
export interface UrlReputationPort {
  check(urls: readonly string[]): Promise<ReputationResult[]>;
}

/**
 * Port for translating user-facing English explanation text into another language.
 */
export interface TranslatePort {
  translate(text: string, targetLang: string): Promise<string>;
}
