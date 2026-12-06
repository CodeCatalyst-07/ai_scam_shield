import {
  clampRiskLevel,
  RISK_LEVEL_LABELS,
  type ConfidenceLevel,
  type DeterministicAnalysis,
  type FinalAnalysis,
  type ModelOpinion,
  type ReputationResult,
  type RiskLevel,
  type ScamType,
  type StatedNote,
} from "../types";
import { BANK_BRAND_IDS, BANK_IN_ADVISORY_TEXT } from "../url/data/brands";
import { evaluateCap, evaluateFloor } from "./combos";
import { classifyScamType } from "./scamType";
import { calculateScore, scoreToRiskLevel } from "./score";
import { buildTacticMeter } from "./tacticMeter";
import { SHORT_INPUT_CONFIDENCE_CHARS } from "./thresholds";

export interface ExternalFusionInputs {
  readonly reputation?: readonly ReputationResult[];
  readonly modelOpinion?: ModelOpinion | null;
}

function computeConfidence(
  deterministic: DeterministicAnalysis,
  floor: RiskLevel,
  reputation: readonly ReputationResult[],
): ConfidenceLevel {
  const hasListedReputation = reputation.some((r) => r.verdict === "listed");
  if (floor === "likely" || floor === "critical" || hasListedReputation) {
    return "high";
  }

  const nonNegFindings = deterministic.findings.filter((f) => f.family !== "NEG");
  const maxWeight = nonNegFindings.reduce((max, f) => Math.max(max, f.weight), 0);

  if (
    deterministic.normalised.text.length < SHORT_INPUT_CONFIDENCE_CHARS ||
    (nonNegFindings.length <= 1 && maxWeight <= 10)
  ) {
    return "low";
  }

  return "medium";
}

function buildWhatWouldChangeThis(
  deterministic: DeterministicAnalysis,
  reputation: readonly ReputationResult[],
  scamType: ScamType,
): StatedNote[] {
  const notes: StatedNote[] = [];
  const hasUrls = deterministic.entities.urls.length > 0;
  const hasBankBrand = deterministic.entities.brandMentions.some((b) =>
    BANK_BRAND_IDS.has(b.brandId),
  );

  if (scamType === "kyc_bank_block" || hasBankBrand) {
    notes.push({ id: "WWCT_BANK_IN_ADVISORY", text: BANK_IN_ADVISORY_TEXT });
  }

  if (hasUrls && reputation.length === 0) {
    notes.push({
      id: "WWCT_CHECK_LINKS_REPUTATION",
      text: "Checking links with Google Safe Browsing could raise or refine this assessment.",
    });
  } else if (hasUrls && reputation.some((r) => r.verdict === "unknown")) {
    notes.push({
      id: "WWCT_REPUTATION_INCOMPLETE",
      text: "One or more link reputation lookups were unavailable, so link checks remain incomplete.",
    });
  }

  if (deterministic.input.kind === "email") {
    notes.push({
      id: "WWCT_RAW_EMAIL_HEADERS",
      text: "Full raw email headers from the original message could reveal sender spoofing.",
    });
  }

  if (notes.length === 0) {
    notes.push({
      id: "WWCT_MORE_CONTEXT",
      text: "Additional context—such as how the sender contacted you or whether they asked for money or a code—could change this assessment.",
    });
  }

  return notes;
}

/**
 * Fuses deterministic heuristics, external URL reputation, and optional sanitized LLM opinion
 * under explicit floor and cap bounds. Works cleanly with no model opinion.
 */
export function fuse(
  deterministic: DeterministicAnalysis,
  external: ExternalFusionInputs = {},
): FinalAnalysis {
  const reputation = external.reputation ?? [];
  const modelOpinion = external.modelOpinion ?? null;

  const effectiveScore = calculateScore(deterministic.findings, reputation);
  const baselineLevel = scoreToRiskLevel(effectiveScore);

  const { floor, floorReason } = evaluateFloor(
    deterministic.findings,
    deterministic.parsedUrls,
    reputation,
  );
  const { cap, capReason } = evaluateCap(deterministic.findings, effectiveScore, floor, reputation);

  const suggested = modelOpinion !== null ? modelOpinion.suggestedLevel : baselineLevel;
  const level = clampRiskLevel(suggested, floor, cap);

  const sortedFindings = [...deterministic.findings].sort(
    (a, b) => b.weight - a.weight || a.ruleId.localeCompare(b.ruleId),
  );

  const { scamType, candidates } = classifyScamType(
    sortedFindings,
    deterministic.entities,
    modelOpinion,
  );

  const tacticMeter = buildTacticMeter(sortedFindings);
  const confidence = computeConfidence(deterministic, floor, reputation);
  const whatWouldChangeThis = buildWhatWouldChangeThis(deterministic, reputation, scamType);

  const deterministicMissing: StatedNote[] = [];
  if (deterministic.entities.urlsTruncated) {
    deterministicMissing.push({
      id: "MISSING_URLS_TRUNCATED",
      text: `Only the first ${deterministic.entities.urls.length} of ${deterministic.entities.totalUrlsFound} links were checked.`,
    });
  }
  const seenTexts = new Set(deterministicMissing.map((m) => m.text));
  const missingInfo: StatedNote[] = [...deterministicMissing];
  (modelOpinion?.missingInfo ?? []).forEach((text, idx) => {
    if (!seenTexts.has(text)) {
      seenTexts.add(text);
      missingInfo.push({ id: `MODEL_MISSING_${idx + 1}`, text });
    }
  });

  return {
    level,
    levelLabel: RISK_LEVEL_LABELS[level],
    confidence,
    scamType,
    scamTypeCandidates: candidates,
    findings: sortedFindings,
    tacticMeter,
    whatWouldChangeThis,
    missingInfo,
    usedModel: modelOpinion !== null,
    ...(floorReason !== undefined ? { floorReason } : {}),
    ...(capReason !== undefined ? { capReason } : {}),
  };
}
