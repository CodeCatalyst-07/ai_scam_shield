import { describe, expect, it } from "vitest";
import { parseEnv } from "@/config/env";
import type { LlmPort } from "@/core";
import type { ProviderRegistry } from "@/providers";
import { createAnalyzeHttpHandler } from "@/services/analyzeHttp";
import { createLogger } from "@/services/logger";
import { InMemoryRateLimiter } from "@/services/rateLimit";

function makeTestHandler(
  options: {
    maxPerMinute?: number;
    maxInputChars?: number;
    logs?: string[];
    jarvisThrows?: boolean;
  } = {},
) {
  const env = parseEnv({
    MAX_INPUT_CHARS: String(options.maxInputChars ?? 5_000),
    RATE_LIMIT_PER_MINUTE: String(options.maxPerMinute ?? 15),
    RATE_LIMIT_SALT: "test-salt",
  });

  const jarvisProvider: LlmPort = {
    async analyze() {
      if (options.jarvisThrows) {
        throw new Error("internal provider failure sk-secret-do-not-leak");
      }
      return {
        scamType: "otp_theft",
        suggestedLevel: "likely",
        confidence: "high",
        tactics: ["CRED"],
        evidence: [{ quote: "share the otp", why: "Requests your OTP." }],
        plainSummary: "This looks like an OTP request scam.",
        missingInfo: [],
      };
    },
  };

  const providers: ProviderRegistry = {
    llm: new Map([
      ["jarvis", { status: "configured", provider: jarvisProvider }],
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
    newNonce: () => "req-nonce-1",
    logger: createLogger((line) => options.logs?.push(line)),
    rateLimiter: new InMemoryRateLimiter({
      maxPerMinute: options.maxPerMinute ?? 15,
      salt: "test-salt",
      now: () => new Date(1_700_000_000_000),
    }),
  });
}

describe("POST /api/analyze HTTP handler", () => {
  it("returns 200 with Cache-Control: no-store and never logs raw input", async () => {
    const logs: string[] = [];
    const handler = makeTestHandler({ logs });
    const rawSecretInput = "Please share the OTP 482913 immediately.";

    const req = new Request("https://scamshield.test/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.test",
        origin: "https://scamshield.test",
        "x-forwarded-for": "203.0.113.9",
      },
      body: JSON.stringify({ kind: "message", text: rawSecretInput }),
    });

    const res = await handler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const json = (await res.json()) as {
      schemaVersion: number;
      analysis: { level: string };
      meta: { usedModel: boolean };
    };
    expect(json.schemaVersion).toBe(1);
    expect(json.analysis.level).toBe("likely");
    expect(json.meta.usedModel).toBe(true);

    expect(logs).toHaveLength(1);
    expect(logs[0]).not.toContain(rawSecretInput);
    expect(logs[0]).not.toContain("482913");
  });

  it("allows absent Origin (curl) and rejects mismatched Origin with 403", async () => {
    const handler = makeTestHandler();

    const curlReq = new Request("https://scamshield.test/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json", host: "scamshield.test" },
      body: JSON.stringify({ kind: "message", text: "Hello friend" }),
    });
    expect((await handler(curlReq)).status).toBe(200);

    const badOriginReq = new Request("https://scamshield.test/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "scamshield.test",
        origin: "https://evil.example",
      },
      body: JSON.stringify({ kind: "message", text: "Hello friend" }),
    });
    const badRes = await handler(badOriginReq);
    expect(badRes.status).toBe(403);
    expect((await badRes.json()) as { error: { code: string } }).toMatchObject({
      error: { code: "origin_mismatch" },
    });

    const malformedOriginReq = new Request("https://scamshield.test/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-host": "scamshield.test",
        origin: "not-a-valid-url",
      },
      body: JSON.stringify({ kind: "message", text: "Hello friend" }),
    });
    expect((await handler(malformedOriginReq)).status).toBe(403);

    const forwardedHostMatchReq = new Request("http://internal-host/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-host": "public.scamshield.test",
        origin: "https://public.scamshield.test",
      },
      body: JSON.stringify({ kind: "message", text: "Hello friend" }),
    });
    expect((await handler(forwardedHostMatchReq)).status).toBe(200);
  });

  it("rejects non-JSON content-type, oversize payload (413), malformed JSON, bad language, and empty input", async () => {
    const handler = makeTestHandler({ maxInputChars: 100 });

    const badCt = await handler(
      new Request("https://scamshield.test/api/analyze", {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: "hi",
      }),
    );
    expect(badCt.status).toBe(400);

    const oversize = await handler(
      new Request("https://scamshield.test/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "message", text: "a".repeat(6_000) }),
      }),
    );
    expect(oversize.status).toBe(413);

    const declaredOversize = await handler(
      new Request("https://scamshield.test/api/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "content-length": "999999",
        },
        body: JSON.stringify({ kind: "message", text: "hi" }),
      }),
    );
    expect(declaredOversize.status).toBe(413);

    const badJson = await handler(
      new Request("https://scamshield.test/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{broken",
      }),
    );
    expect(badJson.status).toBe(400);

    const badLang = await handler(
      new Request("https://scamshield.test/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "message", text: "hello", language: "xx" }),
      }),
    );
    expect(badLang.status).toBe(400);

    const emptyText = await handler(
      new Request("https://scamshield.test/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "message", text: "   " }),
      }),
    );
    expect(emptyText.status).toBe(400);
  });

  it("returns 429 with Retry-After when rate limit is exceeded", async () => {
    const handler = makeTestHandler({ maxPerMinute: 1 });
    const makeReq = () =>
      new Request("https://scamshield.test/api/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.7",
        },
        body: JSON.stringify({ kind: "message", text: "Hello there" }),
      });

    expect((await handler(makeReq())).status).toBe(200);
    const second = await handler(makeReq());
    expect(second.status).toBe(429);
    expect(second.headers.get("retry-after")).toBeTruthy();
    expect(second.headers.get("cache-control")).toBe("no-store");
  });

  it("returns sanitized 500 without stack traces on unexpected internal error", async () => {
    const env = parseEnv({});
    const brokenProviders: ProviderRegistry = {
      llm: new Map(),
      urlReputation: { status: "not_configured" },
      translate: { status: "not_configured" },
    };
    const handler = createAnalyzeHttpHandler({
      env,
      providers: brokenProviders,
      newNonce: () => {
        throw new Error("boom at /Users/secret/path sk-secret");
      },
      logger: createLogger(() => undefined),
    });

    const res = await handler(
      new Request("https://scamshield.test/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "message", text: "Hello" }),
      }),
    );

    expect(res.status).toBe(500);
    const bodyText = await res.text();
    expect(bodyText).not.toContain("sk-secret");
    expect(bodyText).not.toContain("boom");
    expect(bodyText).not.toContain("/Users/");
  });
});
