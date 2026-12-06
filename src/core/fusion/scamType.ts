import type {
  ExtractedEntities,
  Finding,
  ModelOpinion,
  ScamType,
  ScamTypeCandidate,
} from "../types";

interface ScamTypeContribution {
  readonly scamType: ScamType;
  readonly weight: number;
}

const RULE_SCAM_TYPE_MAP: Readonly<Record<string, readonly ScamTypeContribution[]>> = {
  "FEAR-ARREST-LEGAL": [{ scamType: "official_impersonation", weight: 40 }],
  "FEAR-SIM-DISCONNECT": [{ scamType: "official_impersonation", weight: 30 }],
  "FEAR-PARCEL-ILLEGAL": [
    { scamType: "official_impersonation", weight: 30 },
    { scamType: "fake_courier", weight: 25 },
  ],
  "AUTH-GOV-AGENCY": [{ scamType: "official_impersonation", weight: 25 }],
  "SECR-STAY-ON-CALL": [
    { scamType: "official_impersonation", weight: 25 },
    { scamType: "voice_impersonation", weight: 15 },
  ],
  "SECR-DONT-TELL": [{ scamType: "official_impersonation", weight: 20 }],
  "AUTH-COURIER-CUSTOMS": [{ scamType: "fake_courier", weight: 35 }],
  "URG-ACCOUNT-BLOCK-THREAT": [{ scamType: "kyc_bank_block", weight: 30 }],
  "ACT-KYC-UPDATE-LINK": [{ scamType: "kyc_bank_block", weight: 35 }],
  "AUTH-BANK-RBI": [{ scamType: "kyc_bank_block", weight: 25 }],
  "FEAR-ACCOUNT-FREEZE": [{ scamType: "kyc_bank_block", weight: 25 }],
  "PAY-UPI-PIN-TO-RECEIVE": [{ scamType: "upi_collect", weight: 45 }],
  "PAY-QR-TO-RECEIVE": [{ scamType: "qr_code", weight: 45 }],
  "CRED-OTP-SHARE-REQUEST": [{ scamType: "otp_theft", weight: 45 }],
  "CRED-PIN-CVV-PASSWORD": [{ scamType: "otp_theft", weight: 35 }],
  "CRED-REMOTE-ACCESS-APP": [{ scamType: "tech_support", weight: 35 }],
  "AUTH-TECH-SUPPORT": [{ scamType: "tech_support", weight: 40 }],
  "RWD-LOTTERY-PRIZE": [{ scamType: "lottery_prize", weight: 45 }],
  "RWD-GUARANTEED-RETURNS": [{ scamType: "investment", weight: 45 }],
  "ACT-JOIN-GROUP": [{ scamType: "investment", weight: 20 }],
  "RWD-EASY-MONEY-JOB": [{ scamType: "fake_job", weight: 45 }],
  "FEAR-LOAN-HARASSMENT": [{ scamType: "loan_app", weight: 45 }],
  "FEAR-INTIMATE-LEAK": [{ scamType: "romance_sextortion", weight: 45 }],
  "FEAR-UTILITY-DISCONNECT": [{ scamType: "utility_challan", weight: 45 }],
  "ACT-CALL-NUMBER": [{ scamType: "fake_customer_care", weight: 20 }],
  "RWD-CASHBACK-REFUND": [
    { scamType: "fake_ecommerce", weight: 22 },
    { scamType: "upi_collect", weight: 15 },
  ],
  "CHAN-NEW-NUMBER-FAMILY": [{ scamType: "voice_impersonation", weight: 35 }],
};

/**
 * Ranks deterministic scam types from fired rules and extracted entities, then applies
 * constrained model override only when supported by findings or verified model quotes.
 */
export function classifyScamType(
  findings: readonly Finding[],
  entities: ExtractedEntities,
  modelOpinion: ModelOpinion | null,
): { readonly scamType: ScamType; readonly candidates: readonly ScamTypeCandidate[] } {
  const scores = new Map<ScamType, number>();

  const addScore = (st: ScamType, amount: number) => {
    if (st === "unknown") return;
    scores.set(st, (scores.get(st) ?? 0) + amount);
  };

  for (const finding of findings) {
    if (finding.family === "NEG") continue;
    const mapped = RULE_SCAM_TYPE_MAP[finding.ruleId];
    if (!mapped) continue;
    for (const entry of mapped) {
      addScore(entry.scamType, entry.weight);
    }
  }

  if (entities.upiLinks.length > 0) {
    addScore("upi_collect", 25);
  }

  const ruleSet = new Set(findings.map((f) => f.ruleId));
  if (
    ruleSet.has("ACT-CALL-NUMBER") &&
    (ruleSet.has("CRED-OTP-SHARE-REQUEST") ||
      ruleSet.has("CRED-PIN-CVV-PASSWORD") ||
      ruleSet.has("RWD-CASHBACK-REFUND"))
  ) {
    addScore("fake_customer_care", 65);
  }

  if (
    ruleSet.has("ACT-KYC-UPDATE-LINK") &&
    (ruleSet.has("URG-ACCOUNT-BLOCK-THREAT") || ruleSet.has("URG-HINGLISH"))
  ) {
    addScore("kyc_bank_block", 20);
  }

  const candidates: ScamTypeCandidate[] = Array.from(scores.entries())
    .map(([scamType, score]) => ({ scamType, score }))
    .sort((a, b) => b.score - a.score || a.scamType.localeCompare(b.scamType));

  const deterministicTop: ScamType = candidates[0]?.scamType ?? "unknown";

  if (modelOpinion !== null && modelOpinion.scamType !== "unknown") {
    const supportedByDeterministic = candidates.some((c) => c.scamType === modelOpinion.scamType);
    const supportedByEvidence =
      modelOpinion.evidence.length > 0 && findings.some((f) => f.family !== "NEG");

    if (supportedByDeterministic || supportedByEvidence) {
      return {
        scamType: modelOpinion.scamType,
        candidates,
      };
    }
  }

  return {
    scamType: deterministicTop,
    candidates,
  };
}
