import { describe, expect, it } from "vitest";
import type { TranslatePort } from "@/core";
import type { ProviderSlot } from "@/providers";
import {
  isAllowedTranslationLanguage,
  protectPlaceholders,
  restorePlaceholders,
  translateExplanation,
} from "@/services/translate";

describe("translation placeholder protection and fallback", () => {
  it("protects URLs, phone numbers, digits, and brand names and restores them cleanly", () => {
    const text =
      "SBI warning: do not call +91 98765 43210 or open https://evil.example/kyc for 24 hours.";
    const { maskedText, placeholders } = protectPlaceholders(text);

    expect(maskedText).not.toContain("SBI");
    expect(maskedText).not.toContain("98765");
    expect(maskedText).not.toContain("evil.example");
    expect(maskedText).not.toContain("24");
    expect(placeholders.size).toBeGreaterThanOrEqual(4);

    const restored = restorePlaceholders(maskedText, placeholders);
    expect(restored).toBe(text);

    // Duplicate or unknown placeholders must fail restoration.
    expect(restorePlaceholders(`${maskedText} ⟦P99⟧`, placeholders)).toBeNull();
    expect(restorePlaceholders(`${maskedText} ⟦P1⟧`, placeholders)).toBeNull();
  });

  it("translates summary and evidence why strings when placeholders survive intact", async () => {
    const fakeTranslate: ProviderSlot<TranslatePort> = {
      status: "configured",
      provider: {
        async translate(text) {
          return `[HI] ${text}`;
        },
      },
    };

    const res = await translateExplanation({
      plainSummary: "SBI alert looks risky within 2 hours.",
      evidenceWhys: ["Links to https://evil.example look suspicious."],
      targetLang: "hi",
      translateSlot: fakeTranslate,
    });

    expect(res.translated).toBe(true);
    expect(res.degraded).toBe(false);
    expect(res.plainSummary).toContain("SBI");
    expect(res.plainSummary).toContain("2");
    expect(res.evidenceWhys[0]).toContain("https://evil.example");
  });

  it("falls back to English with translated: false if translator corrupts placeholders or throws", async () => {
    const corruptTranslate: ProviderSlot<TranslatePort> = {
      status: "configured",
      provider: {
        async translate() {
          return "Corrupted text without tokens";
        },
      },
    };

    const corrupted = await translateExplanation({
      plainSummary: "Check https://evil.example carefully.",
      evidenceWhys: ["Call 1930 instead."],
      targetLang: "hi",
      translateSlot: corruptTranslate,
    });
    expect(corrupted.translated).toBe(false);
    expect(corrupted.degraded).toBe(true);
    expect(corrupted.plainSummary).toBe("Check https://evil.example carefully.");

    const throwingTranslate: ProviderSlot<TranslatePort> = {
      status: "configured",
      provider: {
        async translate() {
          throw new Error("upstream down");
        },
      },
    };
    const failed = await translateExplanation({
      plainSummary: "Be careful.",
      evidenceWhys: [],
      targetLang: "mr",
      translateSlot: throwingTranslate,
    });
    expect(failed.translated).toBe(false);
    expect(failed.degraded).toBe(true);
  });

  it("skips translation for 'en', handles unconfigured port, and checks language allowlist", async () => {
    expect(isAllowedTranslationLanguage("hi")).toBe(true);
    expect(isAllowedTranslationLanguage("fr")).toBe(false);

    const unconfigured: ProviderSlot<TranslatePort> = { status: "not_configured" };
    const enRes = await translateExplanation({
      plainSummary: "English summary.",
      evidenceWhys: [],
      targetLang: "en",
      translateSlot: unconfigured,
    });
    expect(enRes).toEqual({
      plainSummary: "English summary.",
      evidenceWhys: [],
      translated: false,
      degraded: false,
    });

    const missingPortRes = await translateExplanation({
      plainSummary: "English summary.",
      evidenceWhys: [],
      targetLang: "ta",
      translateSlot: unconfigured,
    });
    expect(missingPortRes.translated).toBe(false);
    expect(missingPortRes.degraded).toBe(true);

    const overLimit = await translateExplanation({
      plainSummary: "x".repeat(1_501),
      evidenceWhys: [],
      targetLang: "hi",
      translateSlot: {
        status: "configured",
        provider: {
          async translate(t) {
            return t;
          },
        },
      },
    });
    expect(overLimit.translated).toBe(false);
    expect(overLimit.degraded).toBe(true);
  });
});
