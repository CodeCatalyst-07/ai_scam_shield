import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import packageJson from "../../package.json";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    connection: vi.fn(async () => undefined),
  };
});

describe("GET /api/health", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns ok with false service flags, null commit when unset, and Cache-Control: no-store", async () => {
    vi.stubEnv("JARVISLABS_API_KEY", "");
    vi.stubEnv("GOOGLE_SAFE_BROWSING_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "");

    const response = await GET();
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body).toEqual({
      status: "ok",
      version: packageJson.version,
      commit: null,
      llmProvider: "jarvis",
      llmFallback: "none",
      services: {
        jarvis: false,
        safeBrowsing: false,
        gemini: false,
      },
    });
  });

  it("includes short 7-char commit SHA when VERCEL_GIT_COMMIT_SHA is set", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "abcdef1234567890abcdef1234567890abcdef12");
    const response = await GET();
    const body = (await response.json()) as { commit: string | null };
    expect(body.commit).toBe("abcdef1");
  });

  it("returns boolean flags reflecting configured keys without leaking secret values", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 8, maxLength: 40 }).filter((s) => s.trim().length >= 8),
        fc.string({ minLength: 8, maxLength: 40 }).filter((s) => s.trim().length >= 8),
        async (jarvisKey, geminiKey) => {
          vi.stubEnv("JARVISLABS_API_KEY", jarvisKey);
          vi.stubEnv("GOOGLE_SAFE_BROWSING_API_KEY", "");
          vi.stubEnv("GEMINI_API_KEY", geminiKey);

          const response = await GET();
          const rawText = await response.text();
          const parsed = JSON.parse(rawText) as {
            status: string;
            version: string;
            services: { jarvis: boolean; safeBrowsing: boolean; gemini: boolean };
          };

          expect(parsed.status).toBe("ok");
          expect(parsed.services).toEqual({
            jarvis: true,
            safeBrowsing: false,
            gemini: true,
          });
          expect(rawText).not.toContain(jarvisKey.trim());
          expect(rawText).not.toContain(geminiKey.trim());
          expect(rawText).not.toContain(jarvisKey.trim().slice(0, 6));
          expect(rawText).not.toContain(geminiKey.trim().slice(0, 6));
        },
      ),
      { numRuns: 15 },
    );
  });
});
