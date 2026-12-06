import { describe, expect, it } from "vitest";
import { analyzeDeterministic, compareRiskLevels, fuse } from "@/core";
import { GOLDEN_CASES } from "../../fixtures/golden";

describe("golden regression suite", () => {
  it("meets minimum legitimate/scam counts and multi-language/scam-type coverage", () => {
    const legit = GOLDEN_CASES.filter((c) => c.category === "legit");
    const scams = GOLDEN_CASES.filter((c) => c.category === "scam");
    const scamTypes = new Set(
      scams
        .map((c) => c.expected.scamType)
        .filter((s): s is NonNullable<typeof s> => s !== undefined),
    );
    const languages = new Set(GOLDEN_CASES.map((c) => c.language));

    expect(GOLDEN_CASES.length).toBeGreaterThanOrEqual(40);
    expect(legit.length).toBeGreaterThanOrEqual(22);
    expect(scams.length).toBeGreaterThanOrEqual(18);
    expect(scamTypes.size).toBeGreaterThanOrEqual(10);
    expect(languages).toEqual(new Set(["en", "hinglish", "hi", "mr"]));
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
});
