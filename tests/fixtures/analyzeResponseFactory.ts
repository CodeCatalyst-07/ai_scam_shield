import type { AnalyzeResponse } from "@/contracts/analyzeResponse";

export function makeMockAnalyzeResponse(overrides: Partial<AnalyzeResponse> = {}): AnalyzeResponse {
  const base: AnalyzeResponse = {
    schemaVersion: 1,
    analysis: {
      level: "critical",
      label: "Almost certainly a scam",
      confidence: "high",
      scamType: "kyc_bank_block",
      findings: [
        {
          ruleId: "URG-DEADLINE",
          family: "URG",
          weight: 16,
          label: "Urgent account suspension deadline",
          why: "Scammers give a 2-hour deadline so you act before checking with your bank.",
          spans: [{ start: 39, end: 68 }],
        },
        {
          ruleId: "URL-BRAND-HYPHEN",
          family: "URL",
          weight: 22,
          label: "Hyphenated domain impersonating a known brand",
          why: "Official banks use their main domain rather than hyphenated lookalike web addresses.",
          spans: [{ start: 109, end: 144 }],
        },
      ],
      tacticMeter: {
        urgency: { score: 16, level: "strong" },
        fear: { score: 14, level: "some" },
        authority: { score: 12, level: "some" },
        reward: { score: 0, level: "none" },
        secrecy: { score: 0, level: "none" },
        payment: { score: 8, level: "some" },
      },
      whatWouldChangeThis: [
        {
          id: "WWCT_BANK_IN_ADVISORY",
          text: "An official message from your bank branch or verified app inbox.",
        },
      ],
      missingInfo: [
        {
          id: "MODEL_MISSING_1",
          text: "We cannot verify the sender phone number from text alone.",
        },
      ],
    },
    evidence: [
      {
        quote: "suspended within 2 hours",
        spans: [{ start: 39, end: 63 }],
        why: "Threatens sudden suspension to rush your response.",
      },
    ],
    modelSummary:
      "This message combines a short deadline with a lookalike link claiming to be your bank.",
    linksChecked: [
      {
        display: "hxxps://sbi-kyc-update[.]example/verify",
        verdict: "listed",
        threatTypes: ["SOCIAL_ENGINEERING"],
        googleDerived: true,
      },
    ],
    translation: { language: "en", translated: false },
    translated: null,
    meta: {
      usedModel: true,
      modelProvider: "gemini",
      reputationChecked: true,
      degraded: [],
      durationMs: 140,
      requestId: "req-test-1",
    },
  };

  return {
    ...base,
    ...overrides,
    analysis: {
      ...base.analysis,
      ...overrides.analysis,
      tacticMeter: {
        ...base.analysis.tacticMeter,
        ...overrides.analysis?.tacticMeter,
      },
    },
    meta: {
      ...base.meta,
      ...overrides.meta,
    },
  };
}
