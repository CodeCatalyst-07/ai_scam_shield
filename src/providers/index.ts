import type { AppEnv, LlmProviderName } from "@/config/env";
import type { LlmPort, TranslatePort, UrlReputationPort } from "@/core";
import { GeminiLlm, GeminiTranslate } from "./gemini";
import { JarvisLlm } from "./jarvis";
import { SafeBrowsingUrlReputation } from "./safeBrowsing";

export { ProviderError, type ProviderErrorKind } from "./errors";

export type ProviderSlot<T> =
  | { readonly status: "configured"; readonly provider: T }
  | { readonly status: "not_configured" };

export interface ProviderRegistry {
  readonly llm: ReadonlyMap<LlmProviderName, ProviderSlot<LlmPort>>;
  readonly urlReputation: ProviderSlot<UrlReputationPort>;
  readonly translate: ProviderSlot<TranslatePort>;
}

export interface CreateProvidersDeps {
  readonly now?: () => Date;
  readonly fetchFn?: typeof fetch;
  readonly clientVersion?: string;
}

/**
 * Builds typed provider slots from validated server environment config without touching `process.env`.
 */
export function createProviders(env: AppEnv, deps: CreateProvidersDeps = {}): ProviderRegistry {
  const llm = new Map<LlmProviderName, ProviderSlot<LlmPort>>();

  if (env.jarvis.credentials.status === "configured") {
    llm.set("jarvis", {
      status: "configured",
      provider: new JarvisLlm({
        baseUrl: env.jarvis.baseUrl,
        model: env.jarvis.model,
        apiKey: env.jarvis.credentials.apiKey,
        timeoutMs: env.llmTimeoutMs,
        maxTokens: env.llmMaxTokens,
        ...(deps.fetchFn !== undefined ? { fetchFn: deps.fetchFn } : {}),
      }),
    });
  } else {
    llm.set("jarvis", { status: "not_configured" });
  }

  if (env.gemini.credentials.status === "configured") {
    llm.set("gemini", {
      status: "configured",
      provider: new GeminiLlm({
        model: env.gemini.model,
        apiKey: env.gemini.credentials.apiKey,
        timeoutMs: env.llmTimeoutMs,
        maxTokens: env.llmMaxTokens,
        ...(deps.fetchFn !== undefined ? { fetchFn: deps.fetchFn } : {}),
      }),
    });
  } else {
    llm.set("gemini", { status: "not_configured" });
  }

  const urlReputation: ProviderSlot<UrlReputationPort> =
    env.safeBrowsing.credentials.status === "configured"
      ? {
          status: "configured",
          provider: new SafeBrowsingUrlReputation({
            apiKey: env.safeBrowsing.credentials.apiKey,
            timeoutMs: env.safeBrowsingTimeoutMs,
            maxUrls: env.maxUrls,
            ...(deps.clientVersion !== undefined ? { clientVersion: deps.clientVersion } : {}),
            ...(deps.now !== undefined ? { now: deps.now } : {}),
            ...(deps.fetchFn !== undefined ? { fetchFn: deps.fetchFn } : {}),
          }),
        }
      : { status: "not_configured" };

  const translate: ProviderSlot<TranslatePort> =
    env.gemini.credentials.status === "configured"
      ? {
          status: "configured",
          provider: new GeminiTranslate({
            model: env.gemini.translateModel,
            apiKey: env.gemini.credentials.apiKey,
            timeoutMs: env.translateTimeoutMs,
            ...(deps.fetchFn !== undefined ? { fetchFn: deps.fetchFn } : {}),
          }),
        }
      : { status: "not_configured" };

  return {
    llm,
    urlReputation,
    translate,
  };
}
