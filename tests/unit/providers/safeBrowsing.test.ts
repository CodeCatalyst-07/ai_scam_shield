import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { parseEnv } from "@/config/env";
import { createProviders } from "@/providers";
import { SafeBrowsingUrlReputation, stripUrlQueryAndFragment } from "@/providers/safeBrowsing";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("SafeBrowsingUrlReputation adapter and createProviders factory", () => {
  it("strips query strings and fragments while rejecting non-http schemes", () => {
    expect(stripUrlQueryAndFragment("https://evil.example/kyc?token=secret#frag")).toBe(
      "https://evil.example/kyc",
    );
    expect(stripUrlQueryAndFragment("hxxps://sbi[.]example/login?a=1")).toBe(
      "https://sbi.example/login",
    );
    expect(stripUrlQueryAndFragment("javascript:alert(1)")).toBeNull();
    expect(stripUrlQueryAndFragment("upi://pay?pa=foo@okaxis")).toBeNull();
  });

  it("batches all http(s) URLs in one request with x-goog-api-key header and stripped queries", async () => {
    let capturedUrl = "";
    let capturedKeyHeader: string | null = null;
    let capturedBody: Record<string, unknown> | null = null;
    let callCount = 0;

    server.use(
      http.post(
        "https://safebrowsing.googleapis.com/v4/threatMatches:find",
        async ({ request }) => {
          callCount += 1;
          capturedUrl = request.url;
          capturedKeyHeader = request.headers.get("x-goog-api-key");
          capturedBody = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({
            matches: [
              {
                threatType: "SOCIAL_ENGINEERING",
                threat: { url: "https://phish.example/login" },
                cacheDuration: "600s",
              },
            ],
          });
        },
      ),
    );

    let currentMs = 1_000_000;
    const sb = new SafeBrowsingUrlReputation({
      apiKey: "gsb-secret",
      timeoutMs: 4_000,
      maxUrls: 10,
      now: () => new Date(currentMs),
    });

    const res = await sb.check([
      "https://phish.example/login?uid=123",
      "https://clean.example/home#top",
      "upi://pay?pa=test@okaxis",
    ]);

    expect(callCount).toBe(1);
    expect(capturedUrl).not.toContain("key=");
    expect(capturedKeyHeader).toBe("gsb-secret");
    expect(capturedBody).toMatchObject({
      client: { clientId: "ai-scam-shield", clientVersion: "0.1.0" },
      threatInfo: {
        threatTypes: [
          "MALWARE",
          "SOCIAL_ENGINEERING",
          "UNWANTED_SOFTWARE",
          "POTENTIALLY_HARMFUL_APPLICATION",
        ],
        platformTypes: ["ANY_PLATFORM"],
        threatEntryTypes: ["URL"],
        threatEntries: [
          { url: "https://phish.example/login" },
          { url: "https://clean.example/home" },
        ],
      },
    });

    expect(res).toEqual([
      {
        url: "https://phish.example/login?uid=123",
        verdict: "listed",
        threatTypes: ["SOCIAL_ENGINEERING"],
      },
      { url: "https://clean.example/home#top", verdict: "not_listed" },
      { url: "upi://pay?pa=test@okaxis", verdict: "unknown" },
    ]);

    // Second check within cache TTL hits memory cache without another network call.
    await sb.check(["https://phish.example/login?uid=999"]);
    expect(callCount).toBe(1);

    // Advance clock past 600s -> cache expires and re-fetches.
    currentMs += 601_000;
    await sb.check(["https://phish.example/login"]);
    expect(callCount).toBe(2);
  });

  it("caps listed cache TTL at 30 minutes even if server sends longer cacheDuration", async () => {
    let callCount = 0;
    server.use(
      http.post("https://safebrowsing.googleapis.com/v4/threatMatches:find", () => {
        callCount += 1;
        return HttpResponse.json({
          matches: [
            {
              threatType: "MALWARE",
              threat: { url: "https://malware.example/dl" },
              cacheDuration: "7200s",
            },
          ],
        });
      }),
    );

    let currentMs = 10_000;
    const sb = new SafeBrowsingUrlReputation({
      apiKey: "gsb-secret",
      timeoutMs: 4_000,
      maxUrls: 10,
      now: () => new Date(currentMs),
    });

    await sb.check(["https://malware.example/dl"]);
    expect(callCount).toBe(1);

    currentMs += 29 * 60_000;
    await sb.check(["https://malware.example/dl"]);
    expect(callCount).toBe(1);

    currentMs += 2 * 60_000; // 31 min total > 30 min max
    await sb.check(["https://malware.example/dl"]);
    expect(callCount).toBe(2);
  });

  it("returns verdict 'unknown' and never throws when Safe Browsing fails", async () => {
    server.use(
      http.post(
        "https://safebrowsing.googleapis.com/v4/threatMatches:find",
        () => new HttpResponse("unavailable", { status: 503 }),
      ),
    );

    const sb = new SafeBrowsingUrlReputation({
      apiKey: "gsb-secret",
      timeoutMs: 1_000,
      maxUrls: 10,
      sleep: async () => undefined,
    });

    const results = await sb.check(["https://a.example", "https://b.example"]);
    expect(results).toEqual([
      { url: "https://a.example", verdict: "unknown" },
      { url: "https://b.example", verdict: "unknown" },
    ]);
  });

  it("createProviders returns configured vs not_configured slots based on env", () => {
    const emptyEnv = parseEnv({});
    const unconfigured = createProviders(emptyEnv);
    expect(unconfigured.llm.get("jarvis")?.status).toBe("not_configured");
    expect(unconfigured.llm.get("gemini")?.status).toBe("not_configured");
    expect(unconfigured.urlReputation.status).toBe("not_configured");
    expect(unconfigured.translate.status).toBe("not_configured");

    const fullEnv = parseEnv({
      JARVISLABS_API_KEY: "jl",
      GEMINI_API_KEY: "gem",
      GOOGLE_SAFE_BROWSING_API_KEY: "sb",
    });
    const configured = createProviders(fullEnv);
    expect(configured.llm.get("jarvis")?.status).toBe("configured");
    expect(configured.llm.get("gemini")?.status).toBe("configured");
    expect(configured.urlReputation.status).toBe("configured");
    expect(configured.translate.status).toBe("configured");
  });
});
