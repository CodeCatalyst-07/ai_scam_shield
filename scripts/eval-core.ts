import {
  analyzeDeterministic,
  compareRiskLevels,
  fuse,
  SCAM_TYPES,
  type RiskLevel,
  type ScamType,
} from "../src/core";
import { GOLDEN_CASES, type GoldenCase } from "../tests/fixtures/golden";

export interface EvalErrorRow {
  readonly id: string;
  readonly category: "legit" | "scam";
  readonly language: GoldenCase["language"];
  readonly kind: GoldenCase["kind"];
  readonly tricky: boolean;
  readonly expectedScamType: ScamType | null;
  readonly predictedScamType: ScamType;
  readonly predictedLevel: RiskLevel;
  readonly score: number;
  readonly issue: "false_positive" | "false_negative" | "scam_type_mismatch";
  readonly firedRules: readonly string[];
  readonly notes: string;
}

export interface LanguageEvalMetrics {
  readonly total: number;
  readonly legit: number;
  readonly scam: number;
  readonly falsePositives: number;
  readonly falseNegatives: number;
  readonly precision: number;
  readonly recall: number;
}

export interface ScamTypeEvalMetrics {
  readonly scamType: ScamType;
  readonly total: number;
  readonly detectedAsScam: number;
  readonly scamTypeMatched: number;
  readonly scamTypeAccuracy: number;
}

export interface EvalSummary {
  readonly totalCases: number;
  readonly legitCount: number;
  readonly trickyLegitCount: number;
  readonly scamCount: number;
  readonly truePositives: number;
  readonly falsePositives: number;
  readonly trueNegatives: number;
  readonly falseNegatives: number;
  readonly legitCautionCount: number;
  readonly trickyLegitFalsePositives: number;
  readonly precision: number;
  readonly recall: number;
  readonly f1: number;
  readonly legitFalsePositiveRate: number;
  readonly trickyLegitFalsePositiveRate: number;
  readonly legitCautionRate: number;
  readonly scamTypeExpectedCount: number;
  readonly scamTypeExactMatches: number;
  readonly scamTypeAccuracy: number;
  readonly byLanguage: Readonly<Record<GoldenCase["language"], LanguageEvalMetrics>>;
  readonly byScamType: readonly ScamTypeEvalMetrics[];
  readonly errors: readonly EvalErrorRow[];
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/**
 * Evaluates all golden cases offline across deterministic analysis, risk fusion, and scamType classification.
 */
export function evaluateGoldenSuite(cases: readonly GoldenCase[] = GOLDEN_CASES): EvalSummary {
  let truePositives = 0;
  let falsePositives = 0;
  let trueNegatives = 0;
  let falseNegatives = 0;
  let legitCautionCount = 0;
  let trickyLegitCount = 0;
  let trickyLegitFalsePositives = 0;
  let legitCount = 0;
  let scamCount = 0;
  let scamTypeExpectedCount = 0;
  let scamTypeExactMatches = 0;

  const langAccum: Record<
    GoldenCase["language"],
    { total: number; legit: number; scam: number; tp: number; fp: number; fn: number }
  > = {
    en: { total: 0, legit: 0, scam: 0, tp: 0, fp: 0, fn: 0 },
    hinglish: { total: 0, legit: 0, scam: 0, tp: 0, fp: 0, fn: 0 },
    hi: { total: 0, legit: 0, scam: 0, tp: 0, fp: 0, fn: 0 },
    mr: { total: 0, legit: 0, scam: 0, tp: 0, fp: 0, fn: 0 },
  };

  const scamTypeAccum = new Map<ScamType, { total: number; detected: number; matched: number }>();
  for (const st of SCAM_TYPES) {
    scamTypeAccum.set(st, { total: 0, detected: 0, matched: 0 });
  }

  const errors: EvalErrorRow[] = [];

  for (const testCase of cases) {
    const det = analyzeDeterministic({ kind: testCase.kind, text: testCase.text });
    const finalResult = fuse(det);
    const predictedPositive = compareRiskLevels(finalResult.level, "likely") >= 0;
    const firedRules = finalResult.findings.map((f) => f.ruleId);
    const langStats = langAccum[testCase.language];
    langStats.total += 1;

    if (testCase.category === "legit") {
      legitCount += 1;
      langStats.legit += 1;
      if (testCase.tricky) trickyLegitCount += 1;
      if (finalResult.level === "caution") legitCautionCount += 1;

      if (predictedPositive) {
        falsePositives += 1;
        langStats.fp += 1;
        if (testCase.tricky) trickyLegitFalsePositives += 1;
        errors.push({
          id: testCase.id,
          category: testCase.category,
          language: testCase.language,
          kind: testCase.kind,
          tricky: testCase.tricky,
          expectedScamType: null,
          predictedScamType: finalResult.scamType,
          predictedLevel: finalResult.level,
          score: det.score,
          issue: "false_positive",
          firedRules,
          notes: testCase.notes,
        });
      } else {
        trueNegatives += 1;
      }
      continue;
    }

    scamCount += 1;
    langStats.scam += 1;

    const minExpected: RiskLevel = testCase.expected.minLevel ?? "likely";
    const meetsExpectedMin = compareRiskLevels(finalResult.level, minExpected) >= 0;

    if (predictedPositive && meetsExpectedMin) {
      truePositives += 1;
      langStats.tp += 1;
    } else if (!predictedPositive) {
      falseNegatives += 1;
      langStats.fn += 1;
      errors.push({
        id: testCase.id,
        category: testCase.category,
        language: testCase.language,
        kind: testCase.kind,
        tricky: testCase.tricky,
        expectedScamType: testCase.expected.scamType ?? null,
        predictedScamType: finalResult.scamType,
        predictedLevel: finalResult.level,
        score: det.score,
        issue: "false_negative",
        firedRules,
        notes: testCase.notes,
      });
    } else {
      // Positive (>= likely) but below stricter expected minLevel (e.g. expected critical)
      truePositives += 1;
      langStats.tp += 1;
      errors.push({
        id: testCase.id,
        category: testCase.category,
        language: testCase.language,
        kind: testCase.kind,
        tricky: testCase.tricky,
        expectedScamType: testCase.expected.scamType ?? null,
        predictedScamType: finalResult.scamType,
        predictedLevel: finalResult.level,
        score: det.score,
        issue: "false_negative",
        firedRules,
        notes: `Below minLevel "${minExpected}": ${testCase.notes}`,
      });
    }

    const expectedSt = testCase.expected.scamType;
    if (expectedSt) {
      scamTypeExpectedCount += 1;
      const bucket = scamTypeAccum.get(expectedSt);
      if (bucket) {
        bucket.total += 1;
        if (predictedPositive) bucket.detected += 1;
        if (finalResult.scamType === expectedSt) {
          scamTypeExactMatches += 1;
          bucket.matched += 1;
        } else {
          errors.push({
            id: testCase.id,
            category: testCase.category,
            language: testCase.language,
            kind: testCase.kind,
            tricky: testCase.tricky,
            expectedScamType: expectedSt,
            predictedScamType: finalResult.scamType,
            predictedLevel: finalResult.level,
            score: det.score,
            issue: "scam_type_mismatch",
            firedRules,
            notes: testCase.notes,
          });
        }
      }
    }
  }

  const precision =
    truePositives + falsePositives > 0
      ? round4(truePositives / (truePositives + falsePositives))
      : 1;
  const recall =
    truePositives + falseNegatives > 0
      ? round4(truePositives / (truePositives + falseNegatives))
      : 1;
  const f1 = precision + recall > 0 ? round4((2 * precision * recall) / (precision + recall)) : 0;

  const byLanguage = {
    en: buildLanguageMetrics(langAccum.en),
    hinglish: buildLanguageMetrics(langAccum.hinglish),
    hi: buildLanguageMetrics(langAccum.hi),
    mr: buildLanguageMetrics(langAccum.mr),
  };

  const byScamType: ScamTypeEvalMetrics[] = SCAM_TYPES.map((st) => {
    const entry = scamTypeAccum.get(st) ?? { total: 0, detected: 0, matched: 0 };
    return {
      scamType: st,
      total: entry.total,
      detectedAsScam: entry.detected,
      scamTypeMatched: entry.matched,
      scamTypeAccuracy: entry.total > 0 ? round4(entry.matched / entry.total) : 1,
    };
  });

  return {
    totalCases: cases.length,
    legitCount,
    trickyLegitCount,
    scamCount,
    truePositives,
    falsePositives,
    trueNegatives,
    falseNegatives,
    legitCautionCount,
    trickyLegitFalsePositives,
    precision,
    recall,
    f1,
    legitFalsePositiveRate: legitCount > 0 ? round4(falsePositives / legitCount) : 0,
    trickyLegitFalsePositiveRate:
      trickyLegitCount > 0 ? round4(trickyLegitFalsePositives / trickyLegitCount) : 0,
    legitCautionRate: legitCount > 0 ? round4(legitCautionCount / legitCount) : 0,
    scamTypeExpectedCount,
    scamTypeExactMatches,
    scamTypeAccuracy:
      scamTypeExpectedCount > 0 ? round4(scamTypeExactMatches / scamTypeExpectedCount) : 1,
    byLanguage,
    byScamType,
    errors,
  };
}

function buildLanguageMetrics(stats: {
  total: number;
  legit: number;
  scam: number;
  tp: number;
  fp: number;
  fn: number;
}): LanguageEvalMetrics {
  const precision = stats.tp + stats.fp > 0 ? round4(stats.tp / (stats.tp + stats.fp)) : 1;
  const recall = stats.tp + stats.fn > 0 ? round4(stats.tp / (stats.tp + stats.fn)) : 1;
  return {
    total: stats.total,
    legit: stats.legit,
    scam: stats.scam,
    falsePositives: stats.fp,
    falseNegatives: stats.fn,
    precision,
    recall,
  };
}
