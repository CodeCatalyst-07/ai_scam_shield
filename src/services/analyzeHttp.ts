import { randomUUID } from "node:crypto";
import { getServerEnv, type AppEnv } from "@/config/env";
import { AnalyzeRequestSchema } from "@/contracts/analyzeResponse";
import { createProviders, type ProviderRegistry } from "@/providers";
import { createAnalyzeService } from "./analyze";
import { createLogger, type StructuredLogger } from "./logger";
import { extractClientIp, InMemoryRateLimiter } from "./rateLimit";

export interface AnalyzeHttpDeps {
  readonly env?: AppEnv;
  readonly providers?: ProviderRegistry;
  readonly rateLimiter?: InMemoryRateLimiter;
  readonly logger?: StructuredLogger;
  readonly now?: () => Date;
  readonly newNonce?: () => string;
}

interface ApiErrorPayload {
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

function jsonError(
  status: number,
  code: string,
  message: string,
  extraHeaders: Record<string, string> = {},
): Response {
  const payload: ApiErrorPayload = { error: { code, message } };
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function resolveRequestHost(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = request.headers.get("host")?.trim();
  const rawHost = (forwardedHost || hostHeader || "").toLowerCase();
  if (rawHost.length > 0) {
    return rawHost;
  }

  try {
    return new URL(request.url).host.toLowerCase();
  } catch {
    return "";
  }
}

function isOriginAllowed(request: Request): boolean {
  const requestHost = resolveRequestHost(request);
  if (requestHost.length === 0) {
    return false;
  }

  const originHeader = request.headers.get("origin");
  if (originHeader !== null) {
    try {
      const originHost = new URL(originHeader).host.toLowerCase();
      return originHost.length > 0 && originHost === requestHost;
    } catch {
      return false;
    }
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader !== null) {
    try {
      const refererHost = new URL(refererHeader).host.toLowerCase();
      return refererHost.length > 0 && refererHost === requestHost;
    } catch {
      return false;
    }
  }

  // CLI / non-browser callers that omit both Origin and Referer are permitted.
  return true;
}

async function readBoundedBody(
  request: Request,
  maxBytes: number,
): Promise<{ readonly ok: true; readonly text: string } | { readonly ok: false }> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return { ok: false };
    }
  }

  if (!request.body) {
    const text = await request.text();
    return Buffer.byteLength(text, "utf8") <= maxBytes ? { ok: true, text } : { ok: false };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false };
      }
      chunks.push(value);
    }
  }

  const combined = Buffer.concat(chunks.map((c) => Buffer.from(c)));
  return { ok: true, text: combined.toString("utf8") };
}

/**
 * Creates the HTTP POST handler for `/api/analyze` with strict request guards,
 * rate limiting, allowlist logging, and safe error responses.
 */
export function createAnalyzeHttpHandler(deps: AnalyzeHttpDeps = {}) {
  let defaultEnv: AppEnv | undefined;
  let defaultRateLimiter: InMemoryRateLimiter | undefined;
  let defaultProviders: ProviderRegistry | undefined;

  const getRuntimeDeps = () => {
    const env = deps.env ?? (defaultEnv ??= getServerEnv());
    const now = deps.now ?? (() => new Date());
    const newNonce = deps.newNonce ?? (() => randomUUID());
    const logger = deps.logger ?? createLogger();
    const rateLimiter =
      deps.rateLimiter ??
      (defaultRateLimiter ??= new InMemoryRateLimiter({
        maxPerMinute: env.rateLimitPerMinute,
        salt: env.rateLimitSalt,
        now,
      }));
    const providers = deps.providers ?? (defaultProviders ??= createProviders(env, { now }));

    return { env, now, newNonce, logger, rateLimiter, providers };
  };

  return async function handlePostAnalyze(request: Request): Promise<Response> {
    let runtime: ReturnType<typeof getRuntimeDeps> | undefined;
    let requestId = "unknown";
    let startedAtMs = 0;

    try {
      runtime = getRuntimeDeps();
      startedAtMs = runtime.now().getTime();
      requestId = runtime.newNonce();

      const contentType = request.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return jsonError(400, "invalid_content_type", "Content-Type must be application/json.");
      }

      const maxBodyBytes = runtime.env.maxInputChars * 4 + 4_096;
      const bodyResult = await readBoundedBody(request, maxBodyBytes);
      if (!bodyResult.ok) {
        return jsonError(413, "payload_too_large", "Request payload is too large.");
      }

      if (!isOriginAllowed(request)) {
        return jsonError(403, "origin_mismatch", "Request origin is not permitted.");
      }

      const clientIp = extractClientIp(request.headers);
      const limitDecision = runtime.rateLimiter.check(clientIp);
      if (!limitDecision.allowed) {
        return jsonError(
          429,
          "rate_limited",
          "Too many requests right now. Please wait a moment and try again.",
          { "Retry-After": String(limitDecision.retryAfterSeconds) },
        );
      }

      let rawJson: unknown;
      try {
        rawJson = JSON.parse(bodyResult.text) as unknown;
      } catch {
        return jsonError(400, "invalid_json", "Request body must be valid JSON.");
      }

      const parsedRequest = AnalyzeRequestSchema.safeParse(rawJson);
      if (!parsedRequest.success) {
        return jsonError(
          400,
          "invalid_request",
          "Please provide a valid input type, text, and optional supported language.",
        );
      }

      const service = createAnalyzeService({
        primaryProvider: runtime.env.llmProvider,
        fallbackProvider: runtime.env.llmFallbackProvider,
        llmProviders: runtime.providers.llm,
        urlReputation: runtime.providers.urlReputation,
        translate: runtime.providers.translate,
        limits: {
          maxChars: runtime.env.maxInputChars,
          maxUrls: runtime.env.maxUrls,
        },
        now: runtime.now,
        newNonce: runtime.newNonce,
        logger: runtime.logger,
      });

      const result = await service.analyze(parsedRequest.data, requestId);
      if (!result.ok) {
        runtime.logger.log({
          requestId,
          route: "/api/analyze",
          status: 400,
          inputLength: parsedRequest.data.text.length,
          latencyMs: Math.max(0, runtime.now().getTime() - startedAtMs),
        });
        return jsonError(400, result.error.code, result.error.message);
      }

      return Response.json(result.response, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      });
    } catch {
      if (runtime) {
        runtime.logger.log({
          requestId,
          route: "/api/analyze",
          status: 500,
          inputLength: 0,
          latencyMs: Math.max(0, runtime.now().getTime() - startedAtMs),
        });
      }
      return jsonError(
        500,
        "internal_error",
        "Something went wrong while checking this content. Please try again.",
      );
    }
  };
}
