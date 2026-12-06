import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import holdoutBaseline from "../../fixtures/holdout-baseline.json";

const EXPECTED_FROZEN_DIGEST = createHash("sha256")
  .update(
    JSON.stringify({
      totalCases: 34,
      legitCount: 16,
      scamCount: 18,
      truePositives: 7,
      falsePositives: 1,
      trueNegatives: 15,
      falseNegatives: 11,
      precision: 0.875,
      recall: 0.3889,
      f1: 0.5385,
      legitFalsePositiveRate: 0.0625,
      scamTypeAccuracy: 0.3889,
      failureCount: 16,
    }),
  )
  .digest("hex");

describe("held-out first-run baseline integrity", () => {
  it("preserves the immutable untuned first-run held-out metrics and failure records", () => {
    expect(holdoutBaseline.frozenAt).toBe("2026-12-06");
    expect(holdoutBaseline.failures).toHaveLength(16);

    const actualDigest = createHash("sha256")
      .update(
        JSON.stringify({
          totalCases: holdoutBaseline.totalCases,
          legitCount: holdoutBaseline.legitCount,
          scamCount: holdoutBaseline.scamCount,
          truePositives: holdoutBaseline.truePositives,
          falsePositives: holdoutBaseline.falsePositives,
          trueNegatives: holdoutBaseline.trueNegatives,
          falseNegatives: holdoutBaseline.falseNegatives,
          precision: holdoutBaseline.precision,
          recall: holdoutBaseline.recall,
          f1: holdoutBaseline.f1,
          legitFalsePositiveRate: holdoutBaseline.legitFalsePositiveRate,
          scamTypeAccuracy: holdoutBaseline.scamTypeAccuracy,
          failureCount: holdoutBaseline.failures.length,
        }),
      )
      .digest("hex");

    expect(actualDigest).toBe(EXPECTED_FROZEN_DIGEST);

    const failureIds = holdoutBaseline.failures.map((f) => f.id);
    expect(failureIds).toContain("H-L02");
    expect(failureIds).toContain("H-S03");
    expect(failureIds).toContain("H-S18");
  });
});
