import { describe, expect, it } from "vitest";
import { parseEnv } from "@/config/env";
import { analyzeDeterministic } from "@/core";
import type { ProviderRegistry } from "@/providers";
import { createAnalyzeHttpHandler } from "@/services/analyzeHttp";
import { createLogger } from "@/services/logger";
import { DEFAULT_MAX_ENTRIES, InMemoryRateLimiter } from "@/services/rateLimit";

function makeAbuseHandler(options: { maxPerMinute?: number; maxInputChars?: number } = {}) {
  const env = parseEnv({
    MAX_INPUT_CHARS: String(options.maxInputChars ?? 5_000),
    RATE_LIMIT_PER_MINUTE: String(options.maxPerMinute ?? 15),
    RATE_LIMIT_SALT: "abuse-test-salt",
  });

  const providers: ProviderRegistry = {
    llm: new Map([
      ["jarvis", { status: "not_configured" }],
      ["gemini", { status: "not_configured" }],
    ]),
    urlReputation: { status: "not_configured" },
    translate: { status: "not_configured" },
  };

  let tick = 1_700_000_000_000;
  return createAnalyzeHttpHandler({
    env,
    providers,
    now: () => {
      tick += 5;
      return new Date(tick);
    },
    newNonce: () => "abuse-nonce",
    logger: createLogger(() => {}),
    rateLimiter: new InMemoryRateLimiter({
      maxPerMinute: options.maxPerMinute ?? 15,
      salt: "abuse-test-salt",
      now: () => new Date(1_700_000_000_000),
    }),
  });
}

describe("POST /api/analyze abuse cases", () => {
  it("1. rejects oversized Content-Length header early with 413 payload_too_large", async () => {
    const handler = makeAbuseHandler();
    const req = new Request("https://scamshield.example/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "content-length": "999999",
        host: "scamshield.example",
        origin: "https://scamshield.example",
      },
      body: JSON.stringify({ kind: "message", text: "short" }),
    });

    const res = await handler(req);
    expect(res.status).toBe(413);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("payload_too_large");
  });

  it("2. rejects chunked stream whose actual byte length exceeds cap with 413 payload_too_large", async () => {
    const handler = makeAbuseHandler();
    const chunk = new TextEncoder().encode("a".repeat(12_000));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(chunk);
        controller.enqueue(chunk);
        controller.enqueue(chunk);
        controller.close();
      },
    });

    const req = new Request("https://scamshield.example/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.example",
        origin: "https://scamshield.example",
      },
      body: stream,
      // @ts-expect-error Node fetch Request requires duplex for ReadableStream
      duplex: "half",
    });

    const res = await handler(req);
    expect(res.status).toBe(413);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("payload_too_large");
  });

  it("3. rejects malformed JSON with 400 invalid_json", async () => {
    const handler = makeAbuseHandler();
    const req = new Request("https://scamshield.example/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.example",
        origin: "https://scamshield.example",
      },
      body: "{bad json",
    });

    const res = await handler(req);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("invalid_json");
  });

  it("4. rejects non-JSON Content-Type (text/plain and missing) with 400 invalid_content_type", async () => {
    const handler = makeAbuseHandler();
    for (const headers of [
      { "content-type": "text/plain", host: "scamshield.example" },
      { host: "scamshield.example" },
    ]) {
      const req = new Request("https://scamshield.example/api/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({ kind: "message", text: "Hello" }),
      });

      const res = await handler(req);
      expect(res.status).toBe(400);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("invalid_content_type");
    }
  });

  it("5. rejects unexpected extra JSON fields via strict schema with 400 invalid_request", async () => {
    const handler = makeAbuseHandler();
    const req = new Request("https://scamshield.example/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.example",
        origin: "https://scamshield.example",
      },
      body: JSON.stringify({
        kind: "message",
        text: "Hello",
        adminOverride: true,
      }),
    });

    const res = await handler(req);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("invalid_request");
  });

  it("6. rejects text exceeding MAX_INPUT_CHARS with 400 too_long", async () => {
    const handler = makeAbuseHandler({ maxInputChars: 5_000 });
    const req = new Request("https://scamshield.example/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.example",
        origin: "https://scamshield.example",
      },
      body: JSON.stringify({ kind: "message", text: "x".repeat(5_001) }),
    });

    const res = await handler(req);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("too_long");
  });

  it("7. rejects unsupported kind or language with 400 invalid_request", async () => {
    const handler = makeAbuseHandler();
    for (const payload of [
      { kind: "voice_note", text: "Hello" },
      { kind: "message", text: "Hello", language: "xx" },
    ]) {
      const req = new Request("https://scamshield.example/api/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "scamshield.example",
          origin: "https://scamshield.example",
        },
        body: JSON.stringify(payload),
      });

      const res = await handler(req);
      expect(res.status).toBe(400);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("invalid_request");
    }
  });

  it("8. rejects inputs containing more than 10 URLs with 400 too_many_urls", async () => {
    const handler = makeAbuseHandler();
    const urls = Array.from({ length: 11 }, (_, i) => `https://site${i}.example/check`).join(" ");
    const req = new Request("https://scamshield.example/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.example",
        origin: "https://scamshield.example",
      },
      body: JSON.stringify({ kind: "message", text: `Click ${urls}` }),
    });

    const res = await handler(req);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("too_many_urls");
  });

  it("9. rejects mismatched Origin header with 403 origin_mismatch", async () => {
    const handler = makeAbuseHandler();
    const req = new Request("https://scamshield.example/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.example",
        origin: "https://evil.example",
      },
      body: JSON.stringify({ kind: "message", text: "Hello" }),
    });

    const res = await handler(req);
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("origin_mismatch");
  });

  it("10. rejects mismatched Referer when Origin header is absent with 403 origin_mismatch", async () => {
    const handler = makeAbuseHandler();
    const req = new Request("https://scamshield.example/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.example",
        referer: "https://evil.example/phish.html",
      },
      body: JSON.stringify({ kind: "message", text: "Hello" }),
    });

    const res = await handler(req);
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("origin_mismatch");
  });

  it("11. throttles single-IP flooding with 429 + Retry-After and bounds 10,000 distinct IP buckets", async () => {
    const handler = makeAbuseHandler({ maxPerMinute: 15 });
    for (let i = 0; i < 15; i += 1) {
      const okReq = new Request("https://scamshield.example/api/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "scamshield.example",
          origin: "https://scamshield.example",
          "x-forwarded-for": "198.51.100.55",
        },
        body: JSON.stringify({ kind: "message", text: "Hi friend" }),
      });
      const res = await handler(okReq);
      expect(res.status).toBe(200);
    }

    const blockedReq = new Request("https://scamshield.example/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.example",
        origin: "https://scamshield.example",
        "x-forwarded-for": "198.51.100.55",
      },
      body: JSON.stringify({ kind: "message", text: "Hi friend" }),
    });
    const blockedRes = await handler(blockedReq);
    expect(blockedRes.status).toBe(429);
    expect(Number(blockedRes.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);

    const limiter = new InMemoryRateLimiter({
      maxPerMinute: 15,
      salt: "bucket-bound-test",
      now: () => new Date(1_700_000_000_000),
    });
    for (let i = 0; i < 10_000; i += 1) {
      limiter.check(`10.0.${Math.floor(i / 256)}.${i % 256}`);
    }
    expect(limiter.size).toBeLessThanOrEqual(DEFAULT_MAX_ENTRIES);
  });

  it("12. bounds 50,000-char pathological ReDoS payloads under budget in deterministic core and rejects cleanly on API", async () => {
    const pathological = "Custom pay registration fee urgent otp https://sbi-kyc.example ".repeat(
      820,
    );
    const start = performance.now();
    const det = analyzeDeterministic({ kind: "message", text: pathological });
    const elapsedMs = performance.now() - start;

    expect(det.score).toBeGreaterThan(0);
    expect(elapsedMs).toBeLessThan(200);

    const handler = makeAbuseHandler({ maxInputChars: 5_000 });
    const res = await handler(
      new Request("https://scamshield.example/api/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "scamshield.example",
          origin: "https://scamshield.example",
        },
        body: JSON.stringify({ kind: "message", text: pathological }),
      }),
    );
    expect(res.status).toBe(413);
  });
});
