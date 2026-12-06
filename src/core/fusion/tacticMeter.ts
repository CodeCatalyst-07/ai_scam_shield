import type { Finding, SignalFamily, TacticLevel, TacticMeter, TacticScore } from "../types";
import { PER_FAMILY_CAP } from "./thresholds";

function scoreToTacticLevel(score: number): TacticLevel {
  if (score === 0) return "none";
  if (score >= 50) return "strong";
  return "some";
}

function buildFamilyTactic(findings: readonly Finding[], family: SignalFamily): TacticScore {
  let raw = 0;
  for (const f of findings) {
    if (f.family === family && f.weight > 0) {
      raw += f.weight;
    }
  }

  const capped = Math.min(PER_FAMILY_CAP, raw);
  const scaled = Math.min(100, Math.round((capped / PER_FAMILY_CAP) * 100));
  return {
    score: scaled,
    level: scoreToTacticLevel(scaled),
  };
}

/**
 * Computes 0-100 tactic meter scores and labels for the six core persuasion families.
 */
export function buildTacticMeter(findings: readonly Finding[]): TacticMeter {
  return {
    urgency: buildFamilyTactic(findings, "URG"),
    fear: buildFamilyTactic(findings, "FEAR"),
    authority: buildFamilyTactic(findings, "AUTH"),
    reward: buildFamilyTactic(findings, "RWD"),
    secrecy: buildFamilyTactic(findings, "SECR"),
    payment: buildFamilyTactic(findings, "PAY"),
  };
}
