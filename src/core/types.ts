import { z } from "zod";
import type { RiskLevel } from "./riskLevel";

export {
  RISK_LEVELS,
  RISK_LEVEL_LABELS,
  RiskLevelSchema,
  compareRiskLevels,
  maxRiskLevel,
  minRiskLevel,
  clampRiskLevel,
  type RiskLevel,
} from "./riskLevel";

export const SIGNAL_FAMILIES = [
  "URG",
  "FEAR",
  "AUTH",
  "RWD",
  "SECR",
  "PAY",
  "CRED",
  "ACT",
  "CHAN",
  "INJ",
  "NEG",
  "URL",
  "EMAIL",
] as const;
export type SignalFamily = (typeof SIGNAL_FAMILIES)[number];
export const SignalFamilySchema = z.enum(SIGNAL_FAMILIES);

export const SCAM_TYPES = [
  "upi_collect",
  "kyc_bank_block",
  "fake_courier",
  "fake_job",
  "investment",
  "loan_app",
  "lottery_prize",
  "fake_customer_care",
  "qr_code",
  "official_impersonation",
  "tech_support",
  "romance_sextortion",
  "fake_ecommerce",
  "otp_theft",
  "voice_impersonation",
  "utility_challan",
  "unknown",
] as const;
export type ScamType = (typeof SCAM_TYPES)[number];
export const ScamTypeSchema = z.enum(SCAM_TYPES);

export const USER_ACTIONS = [
  "nothing_yet",
  "clicked_link",
  "replied",
  "shared_otp",
  "shared_card_or_pin",
  "paid_money",
  "installed_app",
  "on_call_now",
] as const;
export type UserAction = (typeof USER_ACTIONS)[number];

const INPUT_KINDS = ["message", "url", "email"] as const;
export type InputKind = (typeof INPUT_KINDS)[number];
export const InputKindSchema = z.enum(INPUT_KINDS);

export interface Span {
  readonly start: number;
  readonly end: number;
}

export interface Finding {
  readonly ruleId: string;
  readonly family: SignalFamily;
  readonly weight: number;
  readonly label: string;
  readonly why: string;
  readonly spans: readonly Span[];
  readonly hardFloor?: "likely" | "critical";
}

export interface AnalysisInput {
  readonly kind: InputKind;
  readonly text: string;
  readonly senderHint?: string;
}

export interface NormalisedText {
  readonly text: string;
  readonly toOriginalIndex: readonly number[];
  readonly originalLength: number;
}

export interface ExtractedItem {
  readonly value: string;
  readonly span: Span;
}

export interface ExtractedBrandMention {
  readonly brandId: string;
  readonly matchedName: string;
  readonly span: Span;
}

export interface ExtractedEntities {
  readonly urls: readonly ExtractedItem[];
  readonly totalUrlsFound: number;
  readonly urlsTruncated: boolean;
  readonly upiLinks: readonly ExtractedItem[];
  readonly schemeUris: readonly ExtractedItem[];
  readonly emails: readonly ExtractedItem[];
  readonly phones: readonly ExtractedItem[];
  readonly upiIds: readonly ExtractedItem[];
  readonly amounts: readonly ExtractedItem[];
  readonly brandMentions: readonly ExtractedBrandMention[];
}

export type ParsedUrlResult =
  | {
      readonly ok: true;
      readonly original: string;
      readonly normalizedUrl: string;
      readonly defangedUrl: string;
      readonly protocol: string;
      readonly hostname: string;
      readonly port: string;
      readonly pathname: string;
      readonly registrableDomain: string | null;
      readonly subdomain: string;
      readonly publicSuffix: string | null;
      readonly isIp: boolean;
      readonly hasUserInfo: boolean;
      readonly isPunycode: boolean;
    }
  | {
      readonly ok: false;
      readonly original: string;
      readonly reason: string;
    };

export type ConfidenceLevel = "low" | "medium" | "high";

export type TacticLevel = "none" | "some" | "strong";

export interface TacticScore {
  readonly score: number;
  readonly level: TacticLevel;
}

export interface TacticMeter {
  readonly urgency: TacticScore;
  readonly fear: TacticScore;
  readonly authority: TacticScore;
  readonly reward: TacticScore;
  readonly secrecy: TacticScore;
  readonly payment: TacticScore;
}

export interface DeterministicAnalysis {
  readonly input: AnalysisInput;
  readonly normalised: NormalisedText;
  readonly entities: ExtractedEntities;
  readonly parsedUrls: readonly ParsedUrlResult[];
  readonly findings: readonly Finding[];
  readonly score: number;
  readonly baselineLevel: RiskLevel;
}

export interface ReputationResult {
  readonly url: string;
  readonly verdict: "listed" | "not_listed" | "unknown";
  readonly threatTypes?: readonly string[];
}

export interface ModelEvidenceItem {
  readonly quote: string;
  readonly why: string;
}

export interface ModelOpinion {
  readonly scamType: ScamType;
  readonly suggestedLevel: RiskLevel;
  readonly confidence: ConfidenceLevel;
  readonly tactics: readonly SignalFamily[];
  readonly evidence: readonly ModelEvidenceItem[];
  readonly plainSummary: string;
  readonly missingInfo: readonly string[];
}

export interface ScamTypeCandidate {
  readonly scamType: ScamType;
  readonly score: number;
}

export const WHAT_WOULD_CHANGE_IDS = [
  "WWCT_BANK_IN_ADVISORY",
  "WWCT_CHECK_LINKS_REPUTATION",
  "WWCT_REPUTATION_INCOMPLETE",
  "WWCT_RAW_EMAIL_HEADERS",
  "WWCT_MORE_CONTEXT",
] as const;

export type WhatWouldChangeId = (typeof WHAT_WOULD_CHANGE_IDS)[number];

export const DETERMINISTIC_MISSING_INFO_IDS = ["MISSING_URLS_TRUNCATED"] as const;

export type DeterministicMissingInfoId = (typeof DETERMINISTIC_MISSING_INFO_IDS)[number];

export interface StatedNote {
  readonly id: string;
  readonly text: string;
}

export interface FinalAnalysis {
  readonly level: RiskLevel;
  readonly levelLabel: string;
  readonly confidence: ConfidenceLevel;
  readonly scamType: ScamType;
  readonly scamTypeCandidates: readonly ScamTypeCandidate[];
  readonly findings: readonly Finding[];
  readonly tacticMeter: TacticMeter;
  readonly whatWouldChangeThis: readonly StatedNote[];
  readonly missingInfo: readonly StatedNote[];
  readonly usedModel: boolean;
  readonly floorReason?: string;
  readonly capReason?: string;
}

export interface AdviceStep {
  readonly order: number;
  readonly stepId: string;
  readonly text: string;
  readonly channel?: {
    readonly id: string;
    readonly name: string;
    readonly url?: string;
    readonly phone?: string;
    readonly whenToUse: string;
  };
}

export interface ActionPlan {
  readonly headline: string;
  readonly reassurance?: string;
  readonly steps: readonly AdviceStep[];
}
