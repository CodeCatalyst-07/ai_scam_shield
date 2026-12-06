import { z } from "zod";

export const RISK_LEVELS = ["low", "caution", "likely", "critical"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];
export const RiskLevelSchema = z.enum(RISK_LEVELS);

export const RISK_LEVEL_LABELS: Readonly<Record<RiskLevel, string>> = {
  low: "Low concern",
  caution: "Be careful",
  likely: "Likely a scam",
  critical: "Almost certainly a scam",
};

const RISK_LEVEL_RANK: Readonly<Record<RiskLevel, number>> = {
  low: 0,
  caution: 1,
  likely: 2,
  critical: 3,
};

/** Returns negative if a < b, 0 if equal, positive if a > b. */
export function compareRiskLevels(a: RiskLevel, b: RiskLevel): number {
  return RISK_LEVEL_RANK[a] - RISK_LEVEL_RANK[b];
}

export function maxRiskLevel(a: RiskLevel, b: RiskLevel): RiskLevel {
  return RISK_LEVEL_RANK[a] >= RISK_LEVEL_RANK[b] ? a : b;
}

export function minRiskLevel(a: RiskLevel, b: RiskLevel): RiskLevel {
  return RISK_LEVEL_RANK[a] <= RISK_LEVEL_RANK[b] ? a : b;
}

export function clampRiskLevel(value: RiskLevel, floor: RiskLevel, cap: RiskLevel): RiskLevel {
  const effectiveFloor = minRiskLevel(floor, cap);
  return minRiskLevel(maxRiskLevel(value, effectiveFloor), cap);
}
