import safeRegex from "safe-regex2";
import { describe, expect, it } from "vitest";
import { analyzeDeterministic } from "@/core";
import { ALL_RULES, runRules } from "@/core/rules";
import { normalizeText } from "@/core/text/normalize";

describe("rules catalogue quality and engine", () => {
  it("has unique rule IDs, valid weights, and at least 2 positive and 2 negative examples per rule", () => {
    const seenIds = new Set<string>();
    expect(ALL_RULES.length).toBeGreaterThanOrEqual(32);

    for (const rule of ALL_RULES) {
      expect(seenIds.has(rule.id)).toBe(false);
      seenIds.add(rule.id);

      if (rule.family === "NEG") {
        expect(rule.weight).toBeLessThan(0);
        expect(rule.weight).toBeGreaterThanOrEqual(-30);
      } else {
        expect(rule.weight).toBeGreaterThanOrEqual(5);
        expect(rule.weight).toBeLessThanOrEqual(40);
      }

      expect(rule.examples.positive.length).toBeGreaterThanOrEqual(2);
      expect(rule.examples.negative.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("matches every positive example and rejects every negative example for every rule", () => {
    for (const rule of ALL_RULES) {
      for (const pos of rule.examples.positive) {
        const norm = normalizeText(pos);
        const findings = runRules(norm, pos, [rule]);
        expect(
          findings.map((f) => f.ruleId),
          `Expected rule ${rule.id} to fire on positive example: "${pos}"`,
        ).toContain(rule.id);
      }

      for (const neg of rule.examples.negative) {
        const norm = normalizeText(neg);
        const findings = runRules(norm, neg, [rule]);
        expect(
          findings.map((f) => f.ruleId),
          `Expected rule ${rule.id} NOT to fire on negative example: "${neg}"`,
        ).not.toContain(rule.id);
      }
    }
  });

  it("verifies all rule regex patterns pass safe-regex2 ReDoS checks", () => {
    for (const rule of ALL_RULES) {
      for (const pattern of rule.patterns) {
        expect(
          safeRegex(pattern),
          `Unsafe regex in rule ${rule.id}: ${pattern.source}`,
        ).toBe(true);
      }
    }
  });

  it("handles 50,000-character pathological inputs within 200ms per full deterministic analysis", () => {
    const pathologicalInputs = [
      " ".repeat(50_000),
      "a".repeat(50_000),
      "1234567890".repeat(5_000),
      "pay fee urgent block otp ".repeat(2_000),
    ];

    for (const text of pathologicalInputs) {
      const start = performance.now();
      const result = analyzeDeterministic({ kind: "message", text });
      const elapsedMs = performance.now() - start;

      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(elapsedMs).toBeLessThan(200);
    }
  });

  it("deduplicates overlapping spans for the same rule and handles empty input", () => {
    const normEmpty = normalizeText("");
    expect(runRules(normEmpty, "", ALL_RULES)).toEqual([]);

    const text = "Act immediately! Urgent action required within 2 hours, last warning!";
    const norm = normalizeText(text);
    const findings = runRules(norm, text, ALL_RULES);
    const urgDeadline = findings.find((f) => f.ruleId === "URG-DEADLINE");
    expect(urgDeadline).toBeDefined();
    expect(urgDeadline?.spans.length).toBeGreaterThanOrEqual(2);
  });
});
