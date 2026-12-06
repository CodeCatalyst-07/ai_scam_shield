import { checkEmail } from "./email/checks";
import { parseEmailHeaders } from "./email/headers";
import { scoreToRiskLevel, calculateScore } from "./fusion/score";
import { runRules, ALL_RULES } from "./rules";
import { extractEntities } from "./text/extract";
import { normalizeText } from "./text/normalize";
import type { AnalysisInput, DeterministicAnalysis, Finding, ParsedUrlResult } from "./types";
import { checkParsedUrl } from "./url/checks";
import { parseUrl } from "./url/parse";

export {
  RISK_LEVELS,
  RISK_LEVEL_LABELS,
  SCAM_TYPES,
  SIGNAL_FAMILIES,
  USER_ACTIONS,
  INPUT_KINDS,
  WHAT_WOULD_CHANGE_IDS,
  DETERMINISTIC_MISSING_INFO_IDS,
  AnalysisInputSchema,
  InputKindSchema,
  RiskLevelSchema,
  ScamTypeSchema,
  SignalFamilySchema,
  UserActionSchema,
  compareRiskLevels,
  maxRiskLevel,
  minRiskLevel,
  clampRiskLevel,
  validateInput,
} from "./types";
export type {
  ActionPlan,
  AdviceStep,
  AnalysisInput,
  ConfidenceLevel,
  DeterministicAnalysis,
  DeterministicMissingInfoId,
  ExtractedBrandMention,
  ExtractedEntities,
  ExtractedItem,
  FinalAnalysis,
  Finding,
  InputKind,
  InputLimits,
  InputValidationErrorCode,
  ModelEvidenceItem,
  ModelOpinion,
  NormalisedText,
  ParsedUrlResult,
  ReputationResult,
  RiskLevel,
  ScamType,
  ScamTypeCandidate,
  SignalFamily,
  Span,
  StatedNote,
  TacticLevel,
  TacticMeter,
  TacticScore,
  UserAction,
  ValidateInputResult,
  WhatWouldChangeId,
} from "./types";
export {
  TEXT_RULE_IDS,
  URL_RULE_IDS,
  EMAIL_RULE_IDS,
  ALL_RULE_IDS,
  type TextRuleId,
  type UrlRuleId,
  type EmailRuleId,
  type RuleId,
} from "./ruleIds";
export { STEP_IDS, type StepId } from "./advice/steps";

export type { LlmPort, TranslatePort, UrlReputationPort } from "./ports";
export {
  buildAnalysisPrompt,
  type BuildAnalysisPromptInput,
  type FiredRuleHint,
  type LlmPrompt,
} from "./model/prompt";
export {
  redact,
  type RedactedKind,
  type RedactedToken,
  type RedactionResult,
} from "./redact/redact";
export { fuse, type ExternalFusionInputs } from "./fusion/fuse";
export { sanitizeModelOpinion } from "./model/sanitize";
export { locateEvidenceSpans, type LocatedEvidence } from "./model/locateEvidence";
export { buildActionPlan, type BuildActionPlanInput } from "./advice/plan";
export { buildReportSummary, type SummarySource } from "./advice/summary";
export { buildFamilyShareText, type BuildFamilyShareInput } from "./advice/share";

export interface DeterministicDeps {
  readonly maxUrls?: number;
}

/**
 * Runs the full offline deterministic pipeline (`normalise -> extract -> rules -> URL checks -> email checks -> score`)
 * without network calls or mutations.
 */
export function analyzeDeterministic(
  input: AnalysisInput,
  deps: DeterministicDeps = {},
): DeterministicAnalysis {
  const maxUrls = deps.maxUrls ?? 10;
  const normalised = normalizeText(input.text);
  const entities = extractEntities(normalised, input.text, maxUrls);

  const ruleFindings = runRules(normalised, input.text, ALL_RULES);

  const urlTargets = [...entities.urls, ...entities.upiLinks, ...entities.schemeUris];

  // If the user explicitly pasted a single URL without scheme/path matched by entity extractor, parse raw text directly.
  if (input.kind === "url" && urlTargets.length === 0) {
    urlTargets.push({
      value: input.text.trim(),
      span: { start: 0, end: input.text.length },
    });
  }

  const parsedUrls: ParsedUrlResult[] = [];
  const urlFindings: Finding[] = [];
  for (const target of urlTargets) {
    const parsed = parseUrl(target.value);
    parsedUrls.push(parsed);
    urlFindings.push(...checkParsedUrl(parsed, target.span));
  }

  const parsedHeaders = parseEmailHeaders(input.text);
  const emailFindings =
    input.kind === "email" || parsedHeaders.hasHeaders ? checkEmail(parsedHeaders, input.text) : [];

  const findings = [...ruleFindings, ...urlFindings, ...emailFindings];
  const score = calculateScore(findings);
  const baselineLevel = scoreToRiskLevel(score);

  return {
    input,
    normalised,
    entities,
    parsedUrls,
    findings,
    score,
    baselineLevel,
  };
}
