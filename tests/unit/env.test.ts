import fs from "node:fs";
import path from "node:path";
import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerEnv, parseEnv } from "@/config/env";

function collectSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (entry.isFile() && /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

describe("server environment validation", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("applies safe defaults and typed not_configured states when keys are missing", () => {
    const env = parseEnv({});

    expect(env.llmProvider).toBe("jarvis");
    expect(env.llmFallbackProvider).toBe("none");
    expect(env.llmTimeoutMs).toBe(20_000);
    expect(env.llmMaxTokens).toBe(1_200);
    expect(env.safeBrowsingTimeoutMs).toBe(4_000);
    expect(env.translateTimeoutMs).toBe(6_000);
    expect(env.maxInputChars).toBe(5_000);
    expect(env.maxUrls).toBe(10);
    expect(env.rateLimitPerMinute).toBe(15);
    expect(env.rateLimitSalt).toBe("");

    expect(env.jarvis.baseUrl).toBe("https://models.jarvislabs.net/v1");
    expect(env.jarvis.model).toBe("gemma-4-31b-it");
    expect(env.jarvis.credentials).toEqual({ status: "not_configured" });

    expect(env.safeBrowsing.credentials).toEqual({ status: "not_configured" });

    expect(env.gemini.model).toBe("gemini-3.5-flash-lite");
    expect(env.gemini.translateModel).toBe("gemini-3.5-flash-lite");
    expect(env.gemini.credentials).toEqual({ status: "not_configured" });
  });

  it("treats blank whitespace values as missing and falls back cleanly", () => {
    const env = parseEnv({
      JARVISLABS_API_KEY: "   ",
      JARVISLABS_BASE_URL: "",
      JARVISLABS_MODEL: " ",
      GOOGLE_SAFE_BROWSING_API_KEY: "",
      GEMINI_API_KEY: "",
      GEMINI_MODEL: "",
      LLM_PROVIDER: "",
      LLM_TIMEOUT_MS: "",
      MAX_INPUT_CHARS: "",
      MAX_URLS: "",
    });

    expect(env.jarvis.credentials).toEqual({ status: "not_configured" });
    expect(env.safeBrowsing.credentials).toEqual({ status: "not_configured" });
    expect(env.gemini.credentials).toEqual({ status: "not_configured" });
    expect(env.llmProvider).toBe("jarvis");
    expect(env.llmTimeoutMs).toBe(20_000);
  });

  it("accepts valid explicit keys and overrides", () => {
    const env = parseEnv({
      JARVISLABS_API_KEY: "jl-test-key",
      JARVISLABS_BASE_URL: "https://example.test/v1",
      JARVISLABS_MODEL: "gemma-custom",
      GOOGLE_SAFE_BROWSING_API_KEY: "gsb-test-key",
      GEMINI_API_KEY: "gem-test-key",
      GEMINI_MODEL: "gemini-custom",
      GEMINI_TRANSLATE_MODEL: "gemini-translate-custom",
      LLM_PROVIDER: "gemini",
      LLM_FALLBACK_PROVIDER: "jarvis",
      LLM_TIMEOUT_MS: "15000",
      LLM_MAX_TOKENS: "2400",
      SAFE_BROWSING_TIMEOUT_MS: "3500",
      TRANSLATE_TIMEOUT_MS: "5500",
      MAX_INPUT_CHARS: "3000",
      MAX_URLS: "5",
      RATE_LIMIT_PER_MINUTE: "30",
      RATE_LIMIT_SALT: "salt-value",
    });

    expect(env.llmProvider).toBe("gemini");
    expect(env.llmFallbackProvider).toBe("jarvis");
    expect(env.llmTimeoutMs).toBe(15_000);
    expect(env.llmMaxTokens).toBe(2_400);
    expect(env.safeBrowsingTimeoutMs).toBe(3_500);
    expect(env.translateTimeoutMs).toBe(5_500);
    expect(env.maxInputChars).toBe(3_000);
    expect(env.maxUrls).toBe(5);
    expect(env.rateLimitPerMinute).toBe(30);
    expect(env.rateLimitSalt).toBe("salt-value");
    expect(env.jarvis).toEqual({
      baseUrl: "https://example.test/v1",
      model: "gemma-custom",
      credentials: { status: "configured", apiKey: "jl-test-key" },
    });
    expect(env.safeBrowsing.credentials).toEqual({
      status: "configured",
      apiKey: "gsb-test-key",
    });
    expect(env.gemini).toEqual({
      model: "gemini-custom",
      translateModel: "gemini-translate-custom",
      credentials: { status: "configured", apiKey: "gem-test-key" },
    });
  });

  it("rejects invalid URLs, providers, and out-of-range integers", () => {
    expect(() => parseEnv({ JARVISLABS_BASE_URL: "not-a-url" })).toThrow(/JARVISLABS_BASE_URL/);
    expect(() => parseEnv({ JARVISLABS_BASE_URL: "ftp://models.jarvislabs.net/v1" })).toThrow(
      /JARVISLABS_BASE_URL/,
    );
    expect(() => parseEnv({ LLM_PROVIDER: "openai" })).toThrow(/LLM_PROVIDER/);
    expect(() => parseEnv({ LLM_FALLBACK_PROVIDER: "anthropic" })).toThrow(/LLM_FALLBACK_PROVIDER/);
    expect(() => parseEnv({ LLM_TIMEOUT_MS: "abc" })).toThrow(/LLM_TIMEOUT_MS/);
    expect(() => parseEnv({ LLM_TIMEOUT_MS: "-10" })).toThrow(/LLM_TIMEOUT_MS/);
    expect(() => parseEnv({ LLM_MAX_TOKENS: "100" })).toThrow(/LLM_MAX_TOKENS/);
    expect(() => parseEnv({ LLM_MAX_TOKENS: "5000" })).toThrow(/LLM_MAX_TOKENS/);
    expect(() => parseEnv({ SAFE_BROWSING_TIMEOUT_MS: "50" })).toThrow(/SAFE_BROWSING_TIMEOUT_MS/);
    expect(() => parseEnv({ TRANSLATE_TIMEOUT_MS: "50" })).toThrow(/TRANSLATE_TIMEOUT_MS/);
    expect(() => parseEnv({ RATE_LIMIT_PER_MINUTE: "0" })).toThrow(/RATE_LIMIT_PER_MINUTE/);
    expect(() => parseEnv({ MAX_INPUT_CHARS: "0" })).toThrow(/MAX_INPUT_CHARS/);
    expect(() => parseEnv({ MAX_URLS: "2.5" })).toThrow(/MAX_URLS/);
  });

  it("refuses to run in a browser context", () => {
    vi.stubGlobal("window", {});
    expect(() => getServerEnv()).toThrow(/client/i);
  });

  it("preserves non-empty arbitrary secret keys without throwing", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
        (key) => {
          const env = parseEnv({ JARVISLABS_API_KEY: key });
          expect(env.jarvis.credentials).toEqual({ status: "configured", apiKey: key.trim() });
        },
      ),
    );
  });

  it("never defines or references any NEXT_PUBLIC_ secret environment variables", () => {
    const repoRoot = path.resolve(__dirname, "../..");
    const envExample = fs.readFileSync(path.join(repoRoot, ".env.example"), "utf8");
    const envExampleLines = envExample
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith("#"));

    for (const line of envExampleLines) {
      expect(line).not.toMatch(/^NEXT_PUBLIC_/);
    }

    const srcFiles = collectSourceFiles(path.join(repoRoot, "src"));
    for (const filePath of srcFiles) {
      const content = fs.readFileSync(filePath, "utf8");
      const matches = content.match(/NEXT_PUBLIC_[A-Z0-9_]*/g) ?? [];
      for (const match of matches) {
        expect(match).not.toMatch(/(KEY|SECRET|TOKEN|PASSWORD)/);
      }
      expect(matches).toEqual([]);
    }
  });
});
