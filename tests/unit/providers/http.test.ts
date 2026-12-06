import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ProviderError } from "@/providers/errors";
import { fetchJson } from "@/providers/http";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("fetchJson HTTP wrapper", () => {
  it("retries once on 429 honoring capped Retry-After and succeeds", async () => {
    let calls = 0;
    const sleeps: number[] = [];

    server.use(
      http.post("https://api.example.test/v1/test", () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            { error: "rate limit" },
            { status: 429, headers: { "Retry-After": "10" } },
          );
        }
        return HttpResponse.json({ ok: true });
      }),
    );

    const res = await fetchJson<{ ok: boolean }>("https://api.example.test/v1/test", {
      headers: { Authorization: "Bearer secret-123" },
      body: { ping: true },
      timeoutMs: 2_000,
      provider: "test_provider",
      sleep: async (ms) => {
        sleeps.push(ms);
      },
    });

    expect(res).toEqual({ ok: true });
    expect(calls).toBe(2);
    expect(sleeps).toEqual([2_000]);
  });

  it("maps repeated 429, 500, invalid JSON, and timeouts to safe ProviderError without leaking secrets", async () => {
    server.use(
      http.post("https://api.example.test/v1/rate-limit", () =>
        HttpResponse.json({ secretBody: "should-not-leak" }, { status: 429 }),
      ),
      http.post(
        "https://api.example.test/v1/server-err",
        () => new HttpResponse("internal stack trace", { status: 502 }),
      ),
      http.post(
        "https://api.example.test/v1/bad-json",
        () => new HttpResponse("not-json", { status: 200 }),
      ),
      http.post("https://api.example.test/v1/slow", async () => {
        await new Promise((r) => setTimeout(r, 150));
        return HttpResponse.json({ ok: true });
      }),
    );

    const noSleep = async () => undefined;

    await expect(
      fetchJson("https://api.example.test/v1/rate-limit", {
        headers: { Authorization: "Bearer secret-key-xyz" },
        timeoutMs: 1_000,
        provider: "test_provider",
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({ kind: "rate_limited", statusCode: 429 });

    try {
      await fetchJson("https://api.example.test/v1/server-err", {
        headers: { Authorization: "Bearer secret-key-xyz" },
        timeoutMs: 1_000,
        provider: "test_provider",
        sleep: noSleep,
        jitter: () => 1,
      });
    } catch (err) {
      expect(err).toBeInstanceOf(ProviderError);
      const pe = err as ProviderError;
      expect(pe.kind).toBe("upstream");
      expect(pe.statusCode).toBe(502);
      expect(pe.message).not.toContain("secret-key-xyz");
      expect(pe.message).not.toContain("internal stack trace");
    }

    await expect(
      fetchJson("https://api.example.test/v1/bad-json", {
        headers: {},
        timeoutMs: 1_000,
        provider: "test_provider",
      }),
    ).rejects.toMatchObject({ kind: "invalid_response" });

    await expect(
      fetchJson("https://api.example.test/v1/slow", {
        headers: {},
        timeoutMs: 25,
        provider: "test_provider",
      }),
    ).rejects.toMatchObject({ kind: "timeout" });
  });
});
