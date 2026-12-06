import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { GeminiLlm, GeminiTranslate } from "@/providers/gemini";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("GeminiLlm and GeminiTranslate adapters (msw contract)", () => {
  it("GeminiLlm sends x-goog-api-key header (never query param) and JSON generationConfig", async () => {
    let capturedUrl = "";
    let capturedKeyHeader: string | null = null;
    let capturedBody: Record<string, unknown> | null = null;

    server.use(
      http.post(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        async ({ request }) => {
          capturedUrl = request.url;
          capturedKeyHeader = request.headers.get("x-goog-api-key");
          capturedBody = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({
            candidates: [
              {
                finishReason: "STOP",
                content: {
                  parts: [
                    { text: "ignored thought", thought: true },
                    { text: '{"scamType":"otp_theft","suggestedLevel":"likely"}' },
                  ],
                },
              },
            ],
          });
        },
      ),
    );

    const llm = new GeminiLlm({
      model: "gemini-3.5-flash-lite",
      apiKey: "gem-secret-key",
      timeoutMs: 5_000,
      maxTokens: 1_200,
    });

    const res = await llm.analyze({ system: "sys prompt", user: "usr prompt" });
    expect(capturedUrl).not.toContain("key=");
    expect(capturedKeyHeader).toBe("gem-secret-key");
    expect(capturedBody).toMatchObject({
      systemInstruction: { parts: [{ text: "sys prompt" }] },
      contents: [{ role: "user", parts: [{ text: "usr prompt" }] }],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 2_048,
        responseMimeType: "application/json",
      },
    });
    expect(res).toEqual({ scamType: "otp_theft", suggestedLevel: "likely" });
  });

  it("GeminiTranslate uses text/plain responseMimeType and x-goog-api-key header", async () => {
    let capturedKeyHeader: string | null = null;
    let capturedBody: Record<string, unknown> | null = null;

    server.use(
      http.post(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        async ({ request }) => {
          capturedKeyHeader = request.headers.get("x-goog-api-key");
          capturedBody = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({
            candidates: [
              {
                finishReason: "STOP",
                content: { parts: [{ text: "यह संदेश संदिग्ध लगता है ⟦P1⟧।" }] },
              },
            ],
          });
        },
      ),
    );

    const translator = new GeminiTranslate({
      model: "gemini-3.5-flash-lite",
      apiKey: "gem-secret-key",
      timeoutMs: 5_000,
    });

    const out = await translator.translate("This message looks suspicious ⟦P1⟧.", "hi");
    expect(capturedKeyHeader).toBe("gem-secret-key");
    expect(capturedBody).toMatchObject({
      generationConfig: {
        temperature: 0,
        responseMimeType: "text/plain",
      },
    });
    expect(out).toBe("यह संदेश संदिग्ध लगता है ⟦P1⟧।");
  });

  it("maps MAX_TOKENS and empty candidates to ProviderError", async () => {
    server.use(
      http.post(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        () =>
          HttpResponse.json({
            candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [] } }],
          }),
      ),
    );

    const llm = new GeminiLlm({
      model: "gemini-3.5-flash-lite",
      apiKey: "gem-secret-key",
      timeoutMs: 5_000,
    });

    await expect(llm.analyze({ system: "s", user: "u" })).rejects.toMatchObject({
      kind: "truncated",
    });

    server.use(
      http.post(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        () => HttpResponse.json({ candidates: [] }),
      ),
    );

    await expect(llm.analyze({ system: "s", user: "u" })).rejects.toMatchObject({
      kind: "invalid_response",
    });
  });
});
