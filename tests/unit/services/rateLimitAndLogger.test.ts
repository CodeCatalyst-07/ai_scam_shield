import { describe, expect, it } from "vitest";
import { createLogger } from "@/services/logger";
import { extractClientIp, InMemoryRateLimiter } from "@/services/rateLimit";

describe("InMemoryRateLimiter and allowlist logger", () => {
  it("enforces per-minute window limits with injectable clock and resets cleanly", () => {
    let nowMs = 60_000;
    const limiter = new InMemoryRateLimiter({
      maxPerMinute: 2,
      salt: "test-salt",
      now: () => new Date(nowMs),
      maxEntries: 10,
    });

    expect(limiter.check("203.0.113.10")).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(limiter.check("203.0.113.10")).toEqual({ allowed: true, retryAfterSeconds: 0 });

    const blocked = limiter.check("203.0.113.10");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(60);

    // Different IP stays allowed.
    expect(limiter.check("203.0.113.11").allowed).toBe(true);

    // Advance into next minute window -> resets.
    nowMs += 60_000;
    expect(limiter.check("203.0.113.10").allowed).toBe(true);
  });

  it("evicts old entries at memory cap and extracts first x-forwarded-for IP", () => {
    const limiter = new InMemoryRateLimiter({
      maxPerMinute: 5,
      salt: "s",
      maxEntries: 10,
    });

    for (let i = 0; i < 15; i += 1) {
      expect(limiter.check(`198.51.100.${i}`).allowed).toBe(true);
    }

    const headers = new Headers({ "x-forwarded-for": "198.51.100.5, 10.0.0.1" });
    expect(extractClientIp(headers)).toBe("198.51.100.5");
    expect(extractClientIp(new Headers())).toBe("unknown-client");
  });

  it("logger drops disallowed sensitive fields and keeps only allowlisted telemetry", () => {
    const lines: string[] = [];
    const logger = createLogger((line) => lines.push(line));

    logger.log({
      requestId: "req-1",
      route: "/api/analyze",
      status: 200,
      inputLength: 42,
      level: "likely",
      ruleIds: ["CRED-OTP-SHARE-REQUEST"],
      providerStatuses: { llm: "jarvis:ok" },
      latencyMs: 120,
      degraded: [],
      text: "RAW USER SECRET TEXT",
      input: "RAW INPUT",
      body: "RAW BODY",
      url: "https://secret-query.example?token=123",
      key: "sk-secret",
      senderHint: "Mom",
    });

    expect(lines).toHaveLength(1);
    const parsed = JSON.parse(lines[0]!) as Record<string, unknown>;
    expect(parsed).toEqual({
      requestId: "req-1",
      route: "/api/analyze",
      status: 200,
      inputLength: 42,
      level: "likely",
      ruleIds: ["CRED-OTP-SHARE-REQUEST"],
      providerStatuses: { llm: "jarvis:ok" },
      latencyMs: 120,
      degraded: [],
    });
    expect(lines[0]).not.toContain("RAW USER SECRET TEXT");
    expect(lines[0]).not.toContain("sk-secret");
    expect(lines[0]).not.toContain("senderHint");
  });
});
