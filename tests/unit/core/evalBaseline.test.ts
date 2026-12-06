import { describe, expect, it } from "vitest";
import { evaluateGoldenSuite } from "../../../scripts/eval-core";
import baseline from "../../fixtures/eval-baseline.json";

const TOLERANCE = 0.001;

describe("golden evaluation regression baseline guard", () => {
  it("prevents regression against locked deterministic evaluation metrics", () => {
    const current = evaluateGoldenSuite();

    expect(current.totalCases).toBeGreaterThanOrEqual(baseline.totalCases);
    expect(current.legitCount).toBeGreaterThanOrEqual(baseline.legitCount);
    expect(current.trickyLegitCount).toBeGreaterThanOrEqual(baseline.trickyLegitCount);
    expect(current.scamCount).toBeGreaterThanOrEqual(baseline.scamCount);

    expect(current.precision).toBeGreaterThanOrEqual(baseline.precision - TOLERANCE);
    expect(current.recall).toBeGreaterThanOrEqual(baseline.recall - TOLERANCE);
    expect(current.f1).toBeGreaterThanOrEqual(baseline.f1 - TOLERANCE);
    expect(current.scamTypeAccuracy).toBeGreaterThanOrEqual(baseline.scamTypeAccuracy - TOLERANCE);

    expect(current.legitFalsePositiveRate).toBeLessThanOrEqual(
      baseline.legitFalsePositiveRate + TOLERANCE,
    );
    expect(current.trickyLegitFalsePositiveRate).toBeLessThanOrEqual(
      baseline.trickyLegitFalsePositiveRate + TOLERANCE,
    );

    for (const lang of ["en", "hinglish", "hi", "mr"] as const) {
      expect(
        current.byLanguage[lang].recall,
        `Language "${lang}" recall regressed below baseline`,
      ).toBeGreaterThanOrEqual(baseline.perLanguageMinRecall[lang] - TOLERANCE);
    }
  });
});
