import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { checkText } from "@/lib/analyzeClient";
import { makeMockAnalyzeResponse } from "../../fixtures/analyzeResponseFactory";

const server = setupServer();

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

describe("analyzeClient.checkText", () => {
  it("returns ok response when server returns valid schema", async () => {
    const payload = makeMockAnalyzeResponse();
    server.use(http.post("http://localhost/api/analyze", () => HttpResponse.json(payload)));

    const res = await checkText(
      { kind: "message", text: "Test message" },
      { fetchFn: (input, init) => fetch(`http://localhost${String(input)}`, init) },
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.analysis.level).toBe("critical");
    }
  });

  it("maps 400, 403, 413, 429 Retry-After, 500, and invalid schema payloads", async () => {
    const localFetch: typeof fetch = (input, init) =>
      fetch(`http://localhost${String(input)}`, init);

    server.use(
      http.post("http://localhost/api/analyze", () =>
        HttpResponse.json({ error: { code: "bad_request", message: "Invalid" } }, { status: 400 }),
      ),
    );
    expect(await checkText({ kind: "message", text: "x" }, { fetchFn: localFetch })).toEqual({
      ok: false,
      code: "validation",
      status: 400,
    });

    server.use(
      http.post("http://localhost/api/analyze", () =>
        HttpResponse.json({ error: { code: "too_long", message: "Too long" } }, { status: 400 }),
      ),
    );
    expect(await checkText({ kind: "message", text: "x" }, { fetchFn: localFetch })).toEqual({
      ok: false,
      code: "too_long",
      status: 400,
    });

    server.use(
      http.post("http://localhost/api/analyze", () => new HttpResponse(null, { status: 403 })),
    );
    expect(await checkText({ kind: "message", text: "x" }, { fetchFn: localFetch })).toEqual({
      ok: false,
      code: "forbidden",
      status: 403,
    });

    server.use(
      http.post("http://localhost/api/analyze", () => new HttpResponse(null, { status: 413 })),
    );
    expect(await checkText({ kind: "message", text: "x" }, { fetchFn: localFetch })).toEqual({
      ok: false,
      code: "too_long",
      status: 413,
    });

    server.use(
      http.post(
        "http://localhost/api/analyze",
        () => new HttpResponse(null, { status: 429, headers: { "Retry-After": "42" } }),
      ),
    );
    expect(await checkText({ kind: "message", text: "x" }, { fetchFn: localFetch })).toEqual({
      ok: false,
      code: "rate_limit",
      retryAfterSeconds: 42,
      status: 429,
    });

    server.use(
      http.post("http://localhost/api/analyze", () => new HttpResponse(null, { status: 502 })),
    );
    expect(await checkText({ kind: "message", text: "x" }, { fetchFn: localFetch })).toEqual({
      ok: false,
      code: "server",
      status: 502,
    });

    server.use(
      http.post("http://localhost/api/analyze", () => HttpResponse.json({ invalid: true })),
    );
    expect(await checkText({ kind: "message", text: "x" }, { fetchFn: localFetch })).toEqual({
      ok: false,
      code: "server",
      status: 200,
    });
  });

  it("handles aborted signal and network failures gracefully", async () => {
    const controller = new AbortController();
    controller.abort();

    const aborted = await checkText({ kind: "message", text: "x" }, { signal: controller.signal });
    expect(aborted).toEqual({ ok: false, code: "aborted" });

    server.use(http.post("http://localhost/api/analyze", () => HttpResponse.error()));
    const networkErr = await checkText(
      { kind: "message", text: "x" },
      { fetchFn: (input, init) => fetch(`http://localhost${String(input)}`, init) },
    );
    expect(networkErr).toEqual({ ok: false, code: "network" });
  });
});
