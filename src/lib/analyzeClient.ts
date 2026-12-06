import {
  AnalyzeResponseSchema,
  type AnalyzeRequestBody,
  type AnalyzeResponse,
} from "@/contracts/analyzeResponse";

export type AnalyzeClientErrorCode =
  "validation" | "too_long" | "rate_limit" | "forbidden" | "server" | "network" | "aborted";

export type AnalyzeClientResult =
  | { readonly ok: true; readonly data: AnalyzeResponse }
  | {
      readonly ok: false;
      readonly code: AnalyzeClientErrorCode;
      readonly retryAfterSeconds?: number;
      readonly status?: number;
    };

export interface CheckTextOptions {
  readonly signal?: AbortSignal;
  readonly fetchFn?: typeof fetch;
}

function parseRetryAfter(headerValue: string | null): number {
  if (!headerValue) return 60;
  const parsed = Number.parseInt(headerValue, 10);
  if (Number.isFinite(parsed) && parsed > 0 && parsed <= 3600) {
    return parsed;
  }
  return 60;
}

export async function checkText(
  body: AnalyzeRequestBody,
  options: CheckTextOptions = {},
): Promise<AnalyzeClientResult> {
  const fetchFn = options.fetchFn ?? fetch;

  if (options.signal?.aborted) {
    return { ok: false, code: "aborted" };
  }

  let response: Response;
  try {
    response = await fetchFn("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: options.signal ?? null,
    });
  } catch (err) {
    if (options.signal?.aborted || (err instanceof Error && err.name === "AbortError")) {
      return { ok: false, code: "aborted" };
    }
    return { ok: false, code: "network" };
  }

  if (!response.ok) {
    if (response.status === 400) {
      try {
        const errJson = (await response.json()) as { error?: { code?: string } };
        if (errJson?.error?.code === "too_long") {
          return { ok: false, code: "too_long", status: 400 };
        }
      } catch {
        // Ignore parse error on non-JSON 400 body
      }
      return { ok: false, code: "validation", status: 400 };
    }
    if (response.status === 403) {
      return { ok: false, code: "forbidden", status: 403 };
    }
    if (response.status === 413) {
      return { ok: false, code: "too_long", status: 413 };
    }
    if (response.status === 429) {
      return {
        ok: false,
        code: "rate_limit",
        retryAfterSeconds: parseRetryAfter(response.headers.get("Retry-After")),
        status: 429,
      };
    }
    return { ok: false, code: "server", status: response.status };
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    return { ok: false, code: "server", status: response.status };
  }

  const parsed = AnalyzeResponseSchema.safeParse(rawJson);
  if (!parsed.success) {
    return { ok: false, code: "server", status: response.status };
  }

  return { ok: true, data: parsed.data };
}
