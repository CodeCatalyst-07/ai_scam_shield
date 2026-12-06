import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { mapSpanToOriginal, normalizeText } from "@/core/text/normalize";

describe("text normalisation and offset mapping", () => {
  it("strips zero-width characters splitting a word while mapping span back accurately", () => {
    const raw = "Please act u\u200Br\u200Cg\uFEFFe\u2060ntly now";
    const norm = normalizeText(raw);

    expect(norm.text).toBe("please act urgently now");
    const idx = norm.text.indexOf("urgently");
    const span = mapSpanToOriginal(norm, idx, idx + "urgently".length);
    expect(raw.slice(span.start, span.end)).toBe("u\u200Br\u200Cg\uFEFFe\u2060ntly");
  });

  it("folds Cyrillic and Greek homoglyphs to Latin equivalents", () => {
    // Uses Cyrillic а, е, о, р, с, х and Greek ο, α.
    const raw = "Click \u0440\u0430y\u03b1l \u0430cc\u043eunt";
    const norm = normalizeText(raw);

    expect(norm.text).toBe("click payal account");
    const idx = norm.text.indexOf("account");
    const span = mapSpanToOriginal(norm, idx, idx + "account".length);
    expect(raw.slice(span.start, span.end)).toBe("\u0430cc\u043eunt");
  });

  it("handles NFKC ligature expansions without breaking spans", () => {
    const raw = "Verify \uFB01nancial o\uFB03ce";
    const norm = normalizeText(raw);

    expect(norm.text).toBe("verify financial office");
    const finIdx = norm.text.indexOf("financial");
    const span = mapSpanToOriginal(norm, finIdx, finIdx + "financial".length);
    expect(raw.slice(span.start, span.end)).toBe("\uFB01nancial");
  });

  it("preserves Devanagari and emoji with valid original offsets", () => {
    const raw = "🚨 तुरंत लिंक पर क्लिक करें 🚨";
    const norm = normalizeText(raw);

    expect(norm.text).toContain("तुरंत");
    const idx = norm.text.indexOf("तुरंत");
    const span = mapSpanToOriginal(norm, idx, idx + "तुरंत".length);
    expect(raw.slice(span.start, span.end)).toBe("तुरंत");
  });

  it("returns empty span for empty inputs or reversed bounds and strips control characters", () => {
    const emptyNorm = normalizeText("   \u200B  ");
    expect(emptyNorm.text).toBe("");
    expect(mapSpanToOriginal(emptyNorm, 0, 1)).toEqual({ start: 0, end: 0 });

    const withControls = normalizeText("\u0007hello\t\t\n  world\u007F ");
    expect(withControls.text).toBe("hello world");

    const norm = normalizeText("hello");
    expect(mapSpanToOriginal(norm, 3, 3)).toEqual({ start: 0, end: 0 });
  });

  it("never produces out-of-bounds spans for arbitrary unicode strings", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (raw) => {
        const norm = normalizeText(raw);
        expect(norm.toOriginalIndex.length).toBe(norm.text.length);

        for (let i = 0; i < norm.text.length; i += 1) {
          const span = mapSpanToOriginal(norm, i, Math.min(norm.text.length, i + 3));
          expect(span.start).toBeGreaterThanOrEqual(0);
          expect(span.end).toBeLessThanOrEqual(raw.length);
          expect(span.start).toBeLessThanOrEqual(span.end);
        }
      }),
      { numRuns: 100 },
    );
  });
});
