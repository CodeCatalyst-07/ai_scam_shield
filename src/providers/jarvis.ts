import type { LlmPort, LlmPrompt } from "@/core";
import { ProviderError } from "./errors";
import { fetchJson } from "./http";
import { extractFirstJsonObject } from "./jsonExtract";

export interface JarvisLlmConfig {
  readonly baseUrl: string;
  readonly model: string;
  readonly apiKey: string;
  readonly timeoutMs: number;
  readonly maxTokens: number;
  readonly fetchFn?: typeof fetch;
  readonly sleep?: (ms: number) => Promise<void>;
}

interface ChatCompletionResponse {
  readonly choices?: ReadonlyArray<{
    readonly finish_reason?: string | null;
    readonly message?: {
      readonly content?: string | null;
    };
  }>;
}

const MAX_TOKENS_CEILING = 4_000;

/**
 * Jarvis Labs OpenAI-compatible adapter for Gemma 4 31B IT (`LlmPort`).
 * Passes `chat_template_kwargs: { enable_thinking: false }` at top level and omits `response_format`.
 */
export class JarvisLlm implements LlmPort {
  private readonly config: JarvisLlmConfig;

  public constructor(config: JarvisLlmConfig) {
    this.config = config;
  }

  public async analyze(prompt: LlmPrompt): Promise<unknown> {
    const first = await this.callCompletion(prompt, this.config.maxTokens);

    if (first.content.length === 0 || first.finishReason === "length") {
      const doubled = Math.min(MAX_TOKENS_CEILING, this.config.maxTokens * 2);
      if (doubled > this.config.maxTokens) {
        const retry = await this.callCompletion(prompt, doubled);
        if (retry.content.length === 0 || retry.finishReason === "length") {
          throw new ProviderError(
            "truncated",
            "jarvis",
            "Jarvis response was truncated or empty after token retry",
          );
        }
        return this.parseContent(retry.content);
      }

      throw new ProviderError("truncated", "jarvis", "Jarvis response was truncated or empty");
    }

    return this.parseContent(first.content);
  }

  private parseContent(content: string): unknown {
    const extracted = extractFirstJsonObject(content);
    if (extracted === null) {
      throw new ProviderError(
        "invalid_response",
        "jarvis",
        "Jarvis output did not contain a valid JSON object",
      );
    }
    return extracted;
  }

  private async callCompletion(
    prompt: LlmPrompt,
    maxTokens: number,
  ): Promise<{ readonly content: string; readonly finishReason: string | null }> {
    const endpoint = `${this.config.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const body = {
      model: this.config.model,
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
      temperature: 0,
      max_tokens: maxTokens,
      chat_template_kwargs: { enable_thinking: false },
    };

    const data = await fetchJson<ChatCompletionResponse>(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        "Content-Type": "application/json",
      },
      body,
      timeoutMs: this.config.timeoutMs,
      provider: "jarvis",
      ...(this.config.fetchFn !== undefined ? { fetchFn: this.config.fetchFn } : {}),
      ...(this.config.sleep !== undefined ? { sleep: this.config.sleep } : {}),
    });

    const choice = data.choices?.[0];
    const content = (choice?.message?.content ?? "").trim();
    const finishReason = choice?.finish_reason ?? null;
    return { content, finishReason };
  }
}
