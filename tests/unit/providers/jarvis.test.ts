import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { JarvisLlm } from "@/providers/jarvis";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("JarvisLlm adapter (msw contract)", () => {
  it("sends required headers and top-level chat_template_kwargs without response_format, and ignores reasoning_content", async () => {
    let capturedAuth: string | null = null;
    let capturedBody: Record<string, unknown> | null = null;

    server.use(
      http.post("https://models.jarvis.test/v1/chat/completions", async ({ request }) => {
        capturedAuth = request.headers.get("authorization");
        capturedBody = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json({
          choices: [
            {
              finish_reason: "stop",
              message: {
                reasoning_content: "internal chain of thought that should be ignored",
                content: '{"scamType":"kyc_bank_block","suggestedLevel":"likely"}',
              },
            },
          ],
        });
      }),
    );

    const adapter = new JarvisLlm({
      baseUrl: "https://models.jarvis.test/v1/",
      model: "gemma-4-31b-it",
      apiKey: "jl-secret-token",
      timeoutMs: 5_000,
      maxTokens: 1_200,
    });

    const result = await adapter.analyze({ system: "sys", user: "usr" });

    expect(capturedAuth).toBe("Bearer jl-secret-token");
    expect(capturedBody).toEqual({
      model: "gemma-4-31b-it",
      messages: [
        { role: "system", content: "sys" },
        { role: "user", content: "usr" },
      ],
      temperature: 0,
      max_tokens: 1_200,
      chat_template_kwargs: { enable_thinking: false },
    });
    expect(capturedBody).not.toHaveProperty("response_format");
    expect(result).toEqual({ scamType: "kyc_bank_block", suggestedLevel: "likely" });
  });

  it("retries once with doubled max_tokens when finish_reason is length or content is empty", async () => {
    const requestedTokens: number[] = [];

    server.use(
      http.post("https://models.jarvis.test/v1/chat/completions", async ({ request }) => {
        const body = (await request.json()) as { max_tokens: number };
        requestedTokens.push(body.max_tokens);

        if (requestedTokens.length === 1) {
          return HttpResponse.json({
            choices: [{ finish_reason: "length", message: { content: "" } }],
          });
        }

        return HttpResponse.json({
          choices: [
            {
              finish_reason: "stop",
              message: { content: '{"scamType":"unknown","suggestedLevel":"low"}' },
            },
          ],
        });
      }),
    );

    const adapter = new JarvisLlm({
      baseUrl: "https://models.jarvis.test/v1",
      model: "gemma-4-31b-it",
      apiKey: "jl-secret-token",
      timeoutMs: 5_000,
      maxTokens: 1_200,
    });

    const result = await adapter.analyze({ system: "sys", user: "usr" });
    expect(requestedTokens).toEqual([1_200, 2_400]);
    expect(result).toEqual({ scamType: "unknown", suggestedLevel: "low" });
  });

  it("throws ProviderError('truncated') when still truncated after retry and invalid_response on bad JSON", async () => {
    server.use(
      http.post("https://models.jarvis.test/v1/chat/completions", () =>
        HttpResponse.json({
          choices: [{ finish_reason: "length", message: { content: '{"partial":' } }],
        }),
      ),
    );

    const adapter = new JarvisLlm({
      baseUrl: "https://models.jarvis.test/v1",
      model: "gemma-4-31b-it",
      apiKey: "jl-secret-token",
      timeoutMs: 5_000,
      maxTokens: 2_500,
    });

    await expect(adapter.analyze({ system: "sys", user: "usr" })).rejects.toMatchObject({
      kind: "truncated",
    });

    server.use(
      http.post("https://models.jarvis.test/v1/chat/completions", () =>
        HttpResponse.json({
          choices: [{ finish_reason: "stop", message: { content: "not json" } }],
        }),
      ),
    );

    await expect(adapter.analyze({ system: "sys", user: "usr" })).rejects.toMatchObject({
      kind: "invalid_response",
    });
  });
});
