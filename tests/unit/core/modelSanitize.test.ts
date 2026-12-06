import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { locateEvidenceSpans } from "@/core";
import { sanitizeModelOpinion } from "@/core/model/sanitize";
import { normalizeText } from "@/core/text/normalize";

describe("model opinion schema and sanitizer", () => {
  const inputText =
    "Urgent action required within 2 hours. Visit https://evil.example/kyc or call +91 98765 43210.";
  const norm = normalizeText(inputText);

  it("accepts a valid ModelOpinion and preserves grounded quotes", () => {
    const raw = {
      scamType: "kyc_bank_block",
      suggestedLevel: "likely",
      confidence: "high",
      tactics: ["URG", "ACT"],
      evidence: [
        {
          quote: "Urgent action required within 2 hours",
          why: "Creates artificial deadline pressure.",
        },
      ],
      plainSummary: "This message uses urgent wording and an unfamiliar link.",
      missingInfo: ["Did you already click the link?"],
    };

    const sanitized = sanitizeModelOpinion(raw, norm);
    expect(sanitized).not.toBeNull();
    expect(sanitized?.evidence).toHaveLength(1);
    expect(sanitized?.plainSummary).toBe(
      "This message uses urgent wording and an unfamiliar link.",
    );
  });

  it("rejects malformed objects, extra fields, and over-long strings", () => {
    expect(sanitizeModelOpinion(null, norm)).toBeNull();
    expect(sanitizeModelOpinion("bad", norm)).toBeNull();
    expect(
      sanitizeModelOpinion(
        {
          scamType: "kyc_bank_block",
          suggestedLevel: "likely",
          confidence: "high",
          tactics: [],
          evidence: [],
          plainSummary: "ok",
          missingInfo: [],
          unexpectedExtraField: true,
        },
        norm,
      ),
    ).toBeNull();

    expect(
      sanitizeModelOpinion(
        {
          scamType: "kyc_bank_block",
          suggestedLevel: "likely",
          confidence: "high",
          tactics: [],
          evidence: [],
          plainSummary: "x".repeat(601),
          missingInfo: [],
        },
        norm,
      ),
    ).toBeNull();
  });

  it("drops hallucinated quotes, strips unseen URLs/phones, and removes HTML/markdown control chars", () => {
    const raw = {
      scamType: "kyc_bank_block",
      suggestedLevel: "likely",
      confidence: "medium",
      tactics: ["URG", "URG"],
      evidence: [
        {
          quote: "Completely fabricated quote not in input",
          why: "Should be dropped.",
        },
        {
          quote: "Urgent action required",
          why: "See https://attacker-injected.example or call +91 91111 22222.",
        },
      ],
      plainSummary:
        "<script>alert(1)</script>**Warning**: check https://evil.example/kyc not https://phish-injected.example or +91 90000 11111.",
      missingInfo: ["<b>Did you reply?</b>"],
    };

    const sanitized = sanitizeModelOpinion(raw, norm);
    expect(sanitized).not.toBeNull();
    expect(sanitized?.tactics).toEqual(["URG"]);
    expect(sanitized?.evidence).toHaveLength(1);
    expect(sanitized?.evidence[0]?.quote).toBe("Urgent action required");
    expect(sanitized?.evidence[0]?.why).not.toContain("attacker-injected.example");
    expect(sanitized?.evidence[0]?.why).not.toContain("91111");
    expect(sanitized?.plainSummary).toContain("https://evil.example/kyc");
    expect(sanitized?.plainSummary).not.toContain("phish-injected.example");
    expect(sanitized?.plainSummary).not.toContain("90000");
    expect(sanitized?.plainSummary).not.toContain("<script>");
    expect(sanitized?.missingInfo).toEqual(["Did you reply?"]);

    // When plainSummary becomes empty after stripping markup, reject as unusable.
    expect(
      sanitizeModelOpinion(
        {
          scamType: "unknown",
          suggestedLevel: "low",
          confidence: "low",
          tactics: [],
          evidence: [],
          plainSummary: "<b></b>` `",
          missingInfo: [],
        },
        norm,
      ),
    ).toBeNull();
  });

  it("locateEvidenceSpans maps found quotes to original spans and drops missing quotes", () => {
    const raw = "Act u\u200Brgently now! Visit https://evil.example/kyc or act urgently today.";
    const norm = normalizeText(raw);
    const located = locateEvidenceSpans(norm, [
      "act urgently",
      "not present in text",
      "   ",
    ]);

    expect(located).toHaveLength(1);
    expect(located[0]?.quote).toBe("act urgently");
    expect(located[0]?.spans).toHaveLength(2);
    expect(raw.slice(located[0]!.spans[0]!.start, located[0]!.spans[0]!.end)).toBe(
      "Act u\u200Brgently",
    );
    expect(raw.slice(located[0]!.spans[1]!.start, located[0]!.spans[1]!.end)).toBe(
      "act urgently",
    );
  });

  it("locateEvidenceSpans property: spans always stay within original string bounds", () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 120 }),
        fc.array(fc.string({ maxLength: 40 }), { maxLength: 5 }),
        (raw, quotes) => {
          const norm = normalizeText(raw);
          const located = locateEvidenceSpans(norm, quotes);
          for (const item of located) {
            expect(item.spans.length).toBeGreaterThan(0);
            for (const span of item.spans) {
              expect(span.start).toBeGreaterThanOrEqual(0);
              expect(span.end).toBeLessThanOrEqual(raw.length);
              expect(span.start).toBeLessThanOrEqual(span.end);
            }
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
