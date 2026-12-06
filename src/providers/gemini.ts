import type { LlmPort, LlmPrompt, TranslatePort } from "@/core";
import { ProviderError } from "./errors";
import { fetchJson } from "./http";
import { extractFirstJsonObject } from "./jsonExtract";

export interface GeminiConfig {
  readonly model: string;
  readonly apiKey: string;
  readonly timeoutMs: number;
  readonly maxTokens?: number;
  readonly fetchFn?: typeof fetch;
  readonly sleep?: (ms: number) => Promise<void>;
}

interface GeminiGenerateContentResponse {
  readonly candidates?: ReadonlyArray<{
    readonly finishReason?: string;
    readonly content?: {
      readonly parts?: ReadonlyArray<{
        readonly text?: string;
        readonly thought?: boolean;
      }>;
    };
  }>;
}

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

function extractCandidateText(data: GeminiGenerateContentResponse, providerName: string): string {
  const candidate = data.candidates?.[0];
  if (!candidate) {
    throw new ProviderError("invalid_response", providerName, "Gemini returned no candidates");
  }

  if (candidate.finishReason === "MAX_TOKENS") {
    throw new ProviderError("truncated", providerName, "Gemini response hit MAX_TOKENS limit");
  }

  const text = (candidate.content?.parts ?? [])
    .filter((part) => part.thought !== true && typeof part.text === "string")
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (text.length === 0) {
    throw new ProviderError("invalid_response", providerName, "Gemini returned empty text");
  }

  return text;
}

/**
 * Google Gemini REST adapter (`LlmPort`) authenticating via `x-goog-api-key` header.
 */
export class GeminiLlm implements LlmPort {
  private readonly config: GeminiConfig;

  public constructor(config: GeminiConfig) {
    this.config = config;
  }

  public async analyze(prompt: LlmPrompt): Promise<unknown> {
    const endpoint = `${GEMINI_BASE_URL}/${encodeURIComponent(this.config.model)}:generateContent`;
    const maxOutputTokens = Math.max(2_048, this.config.maxTokens ?? 1_200);

    const data = await fetchJson<GeminiGenerateContentResponse>(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": this.config.apiKey,
      },
      body: {
        systemInstruction: {
          parts: [{ text: prompt.system }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: prompt.user }],
          },
        ],
        generationConfig: {
          temperature: 0,
          maxOutputTokens,
          responseMimeType: "application/json",
        },
      },
      timeoutMs: this.config.timeoutMs,
      provider: "gemini",
      ...(this.config.fetchFn !== undefined ? { fetchFn: this.config.fetchFn } : {}),
      ...(this.config.sleep !== undefined ? { sleep: this.config.sleep } : {}),
    });

    const text = extractCandidateText(data, "gemini");
    const extracted = extractFirstJsonObject(text);
    if (extracted === null) {
      throw new ProviderError(
        "invalid_response",
        "gemini",
        "Gemini JSON output could not be parsed",
      );
    }

    return extracted;
  }
}

/**
 * Google Gemini REST adapter (`TranslatePort`) for translating dynamic English explanations.
 */
export class GeminiTranslate implements TranslatePort {
  private readonly config: GeminiConfig;

  public constructor(config: GeminiConfig) {
    this.config = config;
  }

  public async translate(text: string, targetLang: string): Promise<string> {
    const endpoint = `${GEMINI_BASE_URL}/${encodeURIComponent(this.config.model)}:generateContent`;

    const data = await fetchJson<GeminiGenerateContentResponse>(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": this.config.apiKey,
      },
      body: {
        systemInstruction: {
          parts: [
            {
              text: `Translate the following calm, plain-English safety guidance into language code "${targetLang}". Keep every placeholder token matching ⟦P<number>⟧ (for example ⟦P1⟧) EXACTLY unchanged and in place. Return only the translated text with no commentary.`,
            },
          ],
        },
        contents: [
          {
            role: "user",
            parts: [{ text }],
          },
        ],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: 1_500,
          responseMimeType: "text/plain",
        },
      },
      timeoutMs: this.config.timeoutMs,
      provider: "gemini_translate",
      ...(this.config.fetchFn !== undefined ? { fetchFn: this.config.fetchFn } : {}),
      ...(this.config.sleep !== undefined ? { sleep: this.config.sleep } : {}),
    });

    return extractCandidateText(data, "gemini_translate");
  }
}
