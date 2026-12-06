import { describe, expect, it, vi } from "vitest";
import { POST as postAnalyzeRoute } from "@/app/api/analyze/route";
import { GET as getHealthRoute } from "@/app/api/health/route";
import { parseEnv } from "@/config/env";
import type { LlmPort } from "@/core";
import type { ProviderRegistry } from "@/providers";
import { createAnalyzeHttpHandler } from "@/services/analyzeHttp";
import { createLogger } from "@/services/logger";
import { InMemoryRateLimiter } from "@/services/rateLimit";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    connection: vi.fn(async () => undefined),
  };
});

const SENSITIVE_TEXT =
  "Urgent! Transfer to fraud99@okaxis after visiting https://sbi-kyc.example/secret?token=abc&user=rahul or email rahul@example.com OTP 889911 call +91 9876543210";

const SENSITIVE_MARKERS = [
  "fraud99",
  "sbi-kyc.example",
  "token=abc",
  "rahul@example.com",
  "889911",
  "9876543210",
  "sk-secret-api-key-12345",
];

describe("API route handler logging audit", () => {
  it("never logs raw text, URLs, emails, phone numbers, OTPs, or API keys across /api/analyze paths", async () => {
    const capturedLogs: string[] = [];
    const logger = createLogger((line) => capturedLogs.push(line));
    const env = parseEnv({
      JARVISLABS_API_KEY: "sk-secret-api-key-12345",
      RATE_LIMIT_SALT: "audit-salt",
    });

    const throwingLlm: LlmPort = {
      async analyze() {
        throw new Error(
          "Upstream failed with key sk-secret-api-key-12345 and text " + SENSITIVE_TEXT,
        );
      },
    };

    const providers: ProviderRegistry = {
      llm: new Map([
        ["jarvis", { status: "configured", provider: throwingLlm }],
        ["gemini", { status: "not_configured" }],
      ]),
      urlReputation: { status: "not_configured" },
      translate: { status: "not_configured" },
    };

    const handler = createAnalyzeHttpHandler({
      env,
      providers,
      logger,
      now: () => new Date(1_700_000_000_000),
      newNonce: () => "audit-req-1",
      rateLimiter: new InMemoryRateLimiter({ maxPerMinute: 100, salt: "audit-salt" }),
    });

    // 1. Degraded / LLM throwing path
    const res1 = await handler(
      new Request("https://scamshield.example/api/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "scamshield.example",
          origin: "https://scamshield.example",
        },
        body: JSON.stringify({ kind: "message", text: SENSITIVE_TEXT }),
      }),
    );
    expect(res1.status).toBe(200);

    // 2. 400 validation error path
    const res2 = await handler(
      new Request("https://scamshield.example/api/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "scamshield.example",
          origin: "https://scamshield.example",
        },
        body: JSON.stringify({ kind: "message", text: "   " }),
      }),
    );
    expect(res2.status).toBe(400);

    expect(capturedLogs.length).toBeGreaterThanOrEqual(2);
    const joinedLogs = capturedLogs.join("\n");
    for (const secret of SENSITIVE_MARKERS) {
      expect(joinedLogs).not.toContain(secret);
    }

    // 3. Direct Next route entrypoints never leak stdout/console data
    const stdoutSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const consoleErrSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      const analyzeInvalidRes = await postAnalyzeRoute(
        new Request("https://scamshield.example/api/analyze", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            host: "scamshield.example",
            origin: "https://scamshield.example",
          },
          body: JSON.stringify({ kind: "message", text: "x".repeat(5_001) }),
        }),
      );
      expect(analyzeInvalidRes.status).toBe(400);

      const healthRes = await getHealthRoute();
      expect(healthRes.status).toBe(200);

      const emitted = stdoutSpy.mock.calls.map((c) => String(c[0])).join("\n");
      for (const secret of SENSITIVE_MARKERS) {
        expect(emitted).not.toContain(secret);
      }
      expect(consoleErrSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).not.toHaveBeenCalled();
    } finally {
      stdoutSpy.mockRestore();
      consoleErrSpy.mockRestore();
      consoleLogSpy.mockRestore();
    }
  });
});
