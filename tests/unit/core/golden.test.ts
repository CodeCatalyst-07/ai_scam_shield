import { describe, expect, it } from "vitest";
import { analyzeDeterministic, compareRiskLevels, fuse, SCAM_TYPES } from "@/core";
import { GOLDEN_CASES } from "../../fixtures/golden";
import { HOLD_OUT_CASES } from "../../fixtures/holdout";

describe("golden regression suite", () => {
  it("meets minimum legitimate/scam counts and multi-language/scam-type coverage", () => {
    const legit = GOLDEN_CASES.filter((c) => c.category === "legit");
    const trickyLegit = legit.filter((c) => c.tricky);
    const scams = GOLDEN_CASES.filter((c) => c.category === "scam");
    const byLanguage = {
      en: GOLDEN_CASES.filter((c) => c.language === "en").length,
      hinglish: GOLDEN_CASES.filter((c) => c.language === "hinglish").length,
      hi: GOLDEN_CASES.filter((c) => c.language === "hi").length,
      mr: GOLDEN_CASES.filter((c) => c.language === "mr").length,
    };

    const scamTypeCounts = new Map<string, number>();
    for (const st of SCAM_TYPES) scamTypeCounts.set(st, 0);
    for (const s of scams) {
      if (s.expected.scamType) {
        scamTypeCounts.set(s.expected.scamType, (scamTypeCounts.get(s.expected.scamType) ?? 0) + 1);
      }
    }

    expect(GOLDEN_CASES.length).toBeGreaterThanOrEqual(130);
    expect(legit.length).toBeGreaterThanOrEqual(70);
    expect(trickyLegit.length).toBeGreaterThanOrEqual(25);
    expect(scams.length).toBeGreaterThanOrEqual(60);
    expect(byLanguage.en).toBeGreaterThanOrEqual(70);
    expect(byLanguage.hinglish).toBeGreaterThanOrEqual(20);
    expect(byLanguage.hi).toBeGreaterThanOrEqual(20);
    expect(byLanguage.mr).toBeGreaterThanOrEqual(10);

    for (const st of SCAM_TYPES) {
      expect(
        scamTypeCounts.get(st) ?? 0,
        `Expected at least 2 golden scam cases with expected.scamType="${st}"`,
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it("evaluates every golden case within expected risk bounds and rule assertions", () => {
    for (const testCase of GOLDEN_CASES) {
      const det = analyzeDeterministic({ kind: testCase.kind, text: testCase.text });
      const finalResult = fuse(det);
      const firedIds = finalResult.findings.map((f) => f.ruleId);

      if (testCase.category === "legit") {
        expect(
          compareRiskLevels(finalResult.level, "likely"),
          `Legit case ${testCase.id} unexpectedly reached "${finalResult.level}" (fired: ${firedIds.join(", ")})`,
        ).toBeLessThan(0);
      }

      if (testCase.expected.minLevel) {
        expect(
          compareRiskLevels(finalResult.level, testCase.expected.minLevel),
          `Case ${testCase.id} got "${finalResult.level}", expected >= "${testCase.expected.minLevel}"`,
        ).toBeGreaterThanOrEqual(0);
      }

      if (testCase.expected.maxLevel) {
        expect(
          compareRiskLevels(finalResult.level, testCase.expected.maxLevel),
          `Case ${testCase.id} got "${finalResult.level}", expected <= "${testCase.expected.maxLevel}" (fired: ${firedIds.join(", ")})`,
        ).toBeLessThanOrEqual(0);
      }

      for (const ruleId of testCase.expected.mustFire ?? []) {
        expect(firedIds, `Case ${testCase.id} missing expected rule ${ruleId}`).toContain(ruleId);
      }

      for (const ruleId of testCase.expected.mustNotFire ?? []) {
        expect(firedIds, `Case ${testCase.id} unexpectedly fired rule ${ruleId}`).not.toContain(
          ruleId,
        );
      }

      if (testCase.expected.scamType) {
        expect(finalResult.scamType, `Case ${testCase.id} scamType mismatch`).toBe(
          testCase.expected.scamType,
        );
      }
    }
  });

  it("evaluates post-tuning held-out regression bounds without false positives", () => {
    let scamTypeMatches = 0;
    let scamTypeTotal = 0;

    for (const testCase of HOLD_OUT_CASES) {
      const det = analyzeDeterministic({ kind: testCase.kind, text: testCase.text });
      const finalResult = fuse(det);
      const firedIds = finalResult.findings.map((f) => f.ruleId);

      if (testCase.expected.maxLevel) {
        expect(
          compareRiskLevels(finalResult.level, testCase.expected.maxLevel),
          `Held-out case ${testCase.id} got "${finalResult.level}", expected <= "${testCase.expected.maxLevel}" (fired: ${firedIds.join(", ")})`,
        ).toBeLessThanOrEqual(0);
      }

      if (testCase.expected.minLevel) {
        expect(
          compareRiskLevels(finalResult.level, testCase.expected.minLevel),
          `Held-out case ${testCase.id} got "${finalResult.level}", expected >= "${testCase.expected.minLevel}" (fired: ${firedIds.join(", ")})`,
        ).toBeGreaterThanOrEqual(0);
      }

      if (testCase.expected.scamType) {
        scamTypeTotal += 1;
        if (finalResult.scamType === testCase.expected.scamType) {
          scamTypeMatches += 1;
        }
      }
    }

    expect(scamTypeMatches).toBeGreaterThanOrEqual(scamTypeTotal - 1);
  });
});
