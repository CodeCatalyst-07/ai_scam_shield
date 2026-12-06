import { describe, expect, it } from "vitest";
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
});
