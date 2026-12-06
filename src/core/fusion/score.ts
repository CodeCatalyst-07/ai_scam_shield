import type { Finding, ReputationResult, RiskLevel, SignalFamily } from "../types";
import {
  NEG_TOTAL_CAP,
  PER_FAMILY_CAP,
  REPUTATION_NOT_LISTED_DELTA,
  SCORE_BANDS,
  URL_NEG_OVERRIDE_WEIGHT,
} from "./thresholds";

/**
 * Maps a numeric risk score to a deterministic baseline risk level.
 */
export function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= SCORE_BANDS.criticalMin) return "critical";
  if (score >= SCORE_BANDS.likelyMin) return "likely";
  if (score >= SCORE_BANDS.cautionMin) return "caution";
  return "low";
}

/**
 * Sums findings with a per-family positive cap (`PER_FAMILY_CAP`) and negative evidence cap (`NEG_TOTAL_CAP`).
 * NEG findings are ignored if a high-weight URL finding, hard-floor rule, or listed reputation hit is present.
 */
export function calculateScore(
  findings: readonly Finding[],
  reputation: readonly ReputationResult[] = [],
): number {
  const familyTotals = new Map<SignalFamily, number>();
  let negTotal = 0;

  const hasHighUrlFinding = findings.some(
    (f) => f.family === "URL" && f.weight >= URL_NEG_OVERRIDE_WEIGHT,
  );
  const hasHardFloor = findings.some((f) => f.hardFloor !== undefined);
  const hasListedReputation = reputation.some((r) => r.verdict === "listed");
  const ignoreNeg = hasHighUrlFinding || hasHardFloor || hasListedReputation;

  for (const finding of findings) {
    if (finding.family === "NEG") {
      if (!ignoreNeg && finding.weight < 0) {
        negTotal += finding.weight;
      }
      continue;
    }

    const prev = familyTotals.get(finding.family) ?? 0;
    const next = Math.min(PER_FAMILY_CAP, prev + Math.max(0, finding.weight));
    familyTotals.set(finding.family, next);
  }

  let total = 0;
  for (const value of familyTotals.values()) {
    total += value;
  }

  if (!ignoreNeg) {
    total += Math.max(NEG_TOTAL_CAP, negTotal);
  }

  // Only apply tiny not-listed reduction if reputation was checked, none are listed, and all are not_listed.
  if (
    !hasListedReputation &&
    reputation.length > 0 &&
    reputation.every((r) => r.verdict === "not_listed")
  ) {
    total += REPUTATION_NOT_LISTED_DELTA;
  }

  return Math.max(0, total);
}
