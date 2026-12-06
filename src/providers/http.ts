import { ProviderError } from "./errors";

export interface FetchJsonOptions {
  readonly method?: "POST" | "GET";
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: unknown;
  readonly timeoutMs: number;
  readonly provider: string;
  readonly fetchFn?: typeof fetch;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly jitter?: () => number;
}

const MAX_RETRY_DELAY_MS = 2_000;
const BASE_5XX_DELAY_MS = 150;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function defaultJitter(): number {
  return 0.75 + Math.random() * 0.5;
}

function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const seconds = Number(headerValue.trim());
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(MAX_RETRY_DELAY_MS, Math.round(seconds * 1_000));
  }
  return null;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

/**
 * Fetches JSON with AbortController timeout, at most one retry on 429/5xx,
 * capped Retry-After/jittered backoff, and safe ProviderError mapping (never logs bodies or keys).
 */
export async function fetchJson<T = unknown>(
  url: string,
  options: FetchJsonOptions,
): Promise<T> {
  const fetchImpl = options.fetchFn ?? fetch;
  const sleepImpl = options.sleep ?? defaultSleep;
  const jitterImpl = options.jitter ?? defaultJitter;
  const method = options.method ?? "POST";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs);

    try {
      const init: RequestInit = {
        method,
        headers: options.headers,
        signal: controller.signal,
      };
      if (options.body !== undefined) {
        init.body = JSON.stringify(options.body);
      }

      const response = await fetchImpl(url, init);

      if (!response.ok) {
        if (attempt === 0 && isRetryableStatus(response.status)) {
          const retryAfterMs =
            response.status === 429 ? parseRetryAfterMs(response.headers.get("retry-after")) : null;
          const fallbackDelay = Math.min(
            MAX_RETRY_DELAY_MS,
            Math.round(BASE_5XX_DELAY_MS * jitterImpl()),
          );
          await sleepImpl(retryAfterMs ?? fallbackDelay);
          continue;
        }

        if (response.status === 429) {
          throw new ProviderError(
            "rate_limited",
            options.provider,
            `${options.provider} rate limit exceeded`,
            429,
          );
        }

        throw new ProviderError(
          "upstream",
          options.provider,
          `${options.provider} returned HTTP ${response.status}`,
          response.status,
        );
      }

      try {
        return (await response.json()) as T;
      } catch {
        throw new ProviderError(
          "invalid_response",
          options.provider,
          `${options.provider} returned invalid JSON`,
        );
      }
    } catch (error) {
      if (error instanceof ProviderError) {
        throw error;
      }

      if (error instanceof Error && error.name === "AbortError") {
        throw new ProviderError(
          "timeout",
          options.provider,
          `${options.provider} request timed out after ${options.timeoutMs}ms`,
        );
      }

      throw new ProviderError(
        "upstream",
        options.provider,
        `Network request to ${options.provider} failed`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  throw new ProviderError("upstream", options.provider, `${options.provider} request failed`);
}
