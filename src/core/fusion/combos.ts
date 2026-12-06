import type { Finding, ParsedUrlResult, ReputationResult, RiskLevel, SignalFamily } from "../types";
import { maxRiskLevel } from "../types";
import { isOfficialBrandHostname } from "../url/checks";
import { SCORE_BANDS } from "./thresholds";

export interface FloorEvaluation {
  readonly floor: RiskLevel;
  readonly floorReason?: string;
}

export interface CapEvaluation {
  readonly cap: RiskLevel;
  readonly capReason?: string;
}

const OFFICIAL_IMPERSONATION_FAMILIES: readonly SignalFamily[] = ["AUTH", "FEAR", "SECR", "PAY"];
const ADVANCE_FEE_COMPANIONS: ReadonlySet<SignalFamily> = new Set(["ACT", "CHAN", "RWD"]);

function hasNonBrandLink(parsedUrls: readonly ParsedUrlResult[]): boolean {
  return parsedUrls.some((url) => {
    if (!url.ok) return false;
    if (url.protocol === "upi:" || url.protocol === "javascript:" || url.protocol === "data:") {
      return true;
    }
    return isOfficialBrandHostname(url.hostname) === null;
  });
}

/**
 * Evaluates deterministic floor rules that an external model may never override downward.
 */
export function evaluateFloor(
  findings: readonly Finding[],
  parsedUrls: readonly ParsedUrlResult[],
  reputation: readonly ReputationResult[],
): FloorEvaluation {
  let floor: RiskLevel = "low";
  let floorReason: string | undefined;

  const raiseFloor = (candidate: RiskLevel, reason: string) => {
    if (maxRiskLevel(floor, candidate) === candidate && floor !== candidate) {
      floor = candidate;
      floorReason = reason;
    }
  };

  if (reputation.some((r) => r.verdict === "listed")) {
    raiseFloor("critical", "reputation");
  }

  for (const finding of findings) {
    if (finding.hardFloor !== undefined) {
      raiseFloor(finding.hardFloor, finding.ruleId);
    }
  }

  const families = new Set(findings.map((f) => f.family));
  const impCount = OFFICIAL_IMPERSONATION_FAMILIES.filter((f) => families.has(f)).length;
  if (impCount >= 3) {
    raiseFloor("critical", "COMBO-OFFICIAL-IMPERSONATION");
  }

  const hasAdvanceFee = findings.some((f) => f.ruleId === "PAY-ADVANCE-FEE");
  const hasCompanion = findings.some((f) => ADVANCE_FEE_COMPANIONS.has(f.family));
  if (hasAdvanceFee && hasCompanion) {
    raiseFloor("likely", "COMBO-ADVANCE-FEE");
  }

  if (
    families.has("AUTH") &&
    families.has("FEAR") &&
    families.has("ACT") &&
    hasNonBrandLink(parsedUrls)
  ) {
    raiseFloor("likely", "COMBO-AUTH-FEAR-LINK");
  }

  const injFinding = findings.find((f) => f.family === "INJ");
  if (injFinding !== undefined) {
    const hasCompanionRisk = findings.some((f) => f.family !== "INJ" && f.family !== "NEG");
    if (hasCompanionRisk) {
      raiseFloor("likely", "COMBO-INJECTION-WITH-RISK");
    } else {
      raiseFloor("caution", injFinding.ruleId);
    }
  }

  return floorReason !== undefined ? { floor, floorReason } : { floor };
}

/**
 * Evaluates deterministic ceiling caps that prevent an external model from over-escalating clean inputs.
 */
export function evaluateCap(
  findings: readonly Finding[],
  score: number,
  floor: RiskLevel,
  reputation: readonly ReputationResult[],
): CapEvaluation {
  const hasReputationHit = reputation.some((r) => r.verdict === "listed");
  const hasNonNegFinding = findings.some((f) => f.family !== "NEG");
  const hasSuspiciousUrlFinding = findings.some((f) => f.family === "URL");

  if (!hasNonNegFinding && !hasSuspiciousUrlFinding && !hasReputationHit) {
    return {
      cap: "low",
      capReason: "No risk indicators detected",
    };
  }

  if (score < SCORE_BANDS.cautionMin && floor === "low") {
    return {
      cap: "caution",
      capReason: "Score below caution threshold without high-risk floor",
    };
  }

  return { cap: "critical" };
}
