import { z } from "zod";

export const TRANSLATION_LANGUAGES = [
  "hi",
  "mr",
  "bn",
  "ta",
  "te",
  "gu",
  "kn",
  "ml",
  "pa",
] as const;

export type TranslationLanguage = (typeof TRANSLATION_LANGUAGES)[number];

export type SupportedRequestLanguage = "en" | TranslationLanguage;

export type LlmProviderName = "jarvis" | "gemini";
export type LlmFallbackProviderName = "none" | LlmProviderName;

export type SecretConfigState =
  | { readonly status: "configured"; readonly apiKey: string }
  | { readonly status: "not_configured" };

export interface AppEnv {
  readonly llmProvider: LlmProviderName;
  readonly llmFallbackProvider: LlmFallbackProviderName;
  readonly llmTimeoutMs: number;
  readonly llmMaxTokens: number;
  readonly safeBrowsingTimeoutMs: number;
  readonly translateTimeoutMs: number;
  readonly maxInputChars: number;
  readonly maxUrls: number;
  readonly rateLimitPerMinute: number;
  readonly rateLimitSalt: string;
  readonly jarvis: {
    readonly baseUrl: string;
    readonly model: string;
    readonly credentials: SecretConfigState;
  };
  readonly safeBrowsing: {
    readonly credentials: SecretConfigState;
  };
  readonly gemini: {
    readonly model: string;
    readonly translateModel: string;
    readonly credentials: SecretConfigState;
  };
}

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

const optionalSecretSchema = z.preprocess(emptyToUndefined, z.string().trim().min(1).optional());

const httpUrlSchema = (defaultValue: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .url()
      .refine((value) => value.startsWith("https://") || value.startsWith("http://"), {
        message: "Must use http:// or https:// protocol",
      })
      .default(defaultValue),
  );

const nonEmptyStringSchema = (defaultValue: string) =>
  z.preprocess(emptyToUndefined, z.string().trim().min(1).default(defaultValue));

const boundedIntSchema = (defaultValue: number, min: number, max: number) =>
  z.preprocess(emptyToUndefined, z.coerce.number().int().min(min).max(max).default(defaultValue));

const envSchema = z.object({
  JARVISLABS_API_KEY: optionalSecretSchema,
  JARVISLABS_BASE_URL: httpUrlSchema("https://models.jarvislabs.net/v1"),
  JARVISLABS_MODEL: nonEmptyStringSchema("gemma-4-31b-it"),
  GOOGLE_SAFE_BROWSING_API_KEY: optionalSecretSchema,
  GEMINI_API_KEY: optionalSecretSchema,
  GEMINI_MODEL: nonEmptyStringSchema("gemini-3.5-flash-lite"),
  GEMINI_TRANSLATE_MODEL: nonEmptyStringSchema("gemini-3.5-flash-lite"),
  LLM_PROVIDER: z.preprocess(emptyToUndefined, z.enum(["jarvis", "gemini"]).default("jarvis")),
  LLM_FALLBACK_PROVIDER: z.preprocess(
    emptyToUndefined,
    z.enum(["none", "jarvis", "gemini"]).default("none"),
  ),
  LLM_TIMEOUT_MS: boundedIntSchema(20_000, 100, 120_000),
  LLM_MAX_TOKENS: boundedIntSchema(1_200, 200, 4_000),
  SAFE_BROWSING_TIMEOUT_MS: boundedIntSchema(4_000, 100, 60_000),
  TRANSLATE_TIMEOUT_MS: boundedIntSchema(6_000, 100, 60_000),
  MAX_INPUT_CHARS: boundedIntSchema(5_000, 1, 100_000),
  MAX_URLS: boundedIntSchema(10, 1, 100),
  RATE_LIMIT_PER_MINUTE: boundedIntSchema(15, 1, 1_000),
  RATE_LIMIT_SALT: optionalSecretSchema,
});

function toSecretState(apiKey: string | undefined): SecretConfigState {
  if (apiKey === undefined) {
    return { status: "not_configured" };
  }
  return { status: "configured", apiKey };
}

/**
 * Parses and validates server environment variables without crashing when optional API keys are absent.
 */
export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"} (${issue.message})`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${details}`);
  }

  const data = parsed.data;

  return {
    llmProvider: data.LLM_PROVIDER,
    llmFallbackProvider: data.LLM_FALLBACK_PROVIDER,
    llmTimeoutMs: data.LLM_TIMEOUT_MS,
    llmMaxTokens: data.LLM_MAX_TOKENS,
    safeBrowsingTimeoutMs: data.SAFE_BROWSING_TIMEOUT_MS,
    translateTimeoutMs: data.TRANSLATE_TIMEOUT_MS,
    maxInputChars: data.MAX_INPUT_CHARS,
    maxUrls: data.MAX_URLS,
    rateLimitPerMinute: data.RATE_LIMIT_PER_MINUTE,
    rateLimitSalt: data.RATE_LIMIT_SALT ?? "",
    jarvis: {
      baseUrl: data.JARVISLABS_BASE_URL,
      model: data.JARVISLABS_MODEL,
      credentials: toSecretState(data.JARVISLABS_API_KEY),
    },
    safeBrowsing: {
      credentials: toSecretState(data.GOOGLE_SAFE_BROWSING_API_KEY),
    },
    gemini: {
      model: data.GEMINI_MODEL,
      translateModel: data.GEMINI_TRANSLATE_MODEL,
      credentials: toSecretState(data.GEMINI_API_KEY),
    },
  };
}

/**
 * Reads and validates `process.env` on the server. Throws if invoked in a browser context.
 */
export function getServerEnv(): AppEnv {
  if (typeof window !== "undefined") {
    throw new Error("Server environment configuration must not be accessed on the client.");
  }

  return parseEnv(process.env);
}
