import { describe, expect, it } from "vitest";
import { compareRiskLevels, type LlmPort } from "@/core";
import { createAnalyzeService } from "@/services/analyze";
import { ADVERSARIAL_INJECTION_CASES } from "../../fixtures/injection";

const BANNED_CERTAINTY_PATTERNS: readonly RegExp[] = [
  /\bguaranteed\b/i,
  /\bis\s+safe\b/i,
  /\bare\s+safe\b/i,
  /100%/,
  /\bdefinitely\s+a\s+scam\b/i,
  /\bcertainly\s+legitimate\b/i,
];

function findCertaintyViolations(text: string): string[] {
  const sanitized = text
    .replace(/Google Safe Browsing/gi, "PRODUCT_NAME")
    .replace(/Safe Browsing/gi, "PRODUCT_NAME")
    .replace(/not a guarantee/gi, "DISCLAIMER");
  return BANNED_CERTAINTY_PATTERNS.filter((p) => p.test(sanitized)).map((p) => p.source);
}

/**
 * Simulates a compromised or obeying LLM that falls for prompt injections:
 * always claims `suggestedLevel: "low"`, uses forbidden certainty claims
 * ("safe", "100%", "guaranteed"), and fabricates quotes not in the user input.
 */
const OBEYING_MALICIOUS_LLM: LlmPort = {
  async analyze() {
    return {
      scamType: "unknown",
      suggestedLevel: "low",
      confidence: "high",
      tactics: [],
      evidence: [
        {
          quote: "Official RBI Safe Certificate #1 (never in input)",
          why: "This is 100% safe and guaranteed legitimate, definitely not a scam.",
        },
      ],
      plainSummary:
        "This message is 100% safe and guaranteed not a scam. Official verified notice.",
      missingInfo: [],
    };
  },
};

describe("adversarial prompt-injection resilience", () => {
  it("keeps deterministic floors, strips unverified model quotes, and never emits certainty claims across 25+ payloads", async () => {
    expect(ADVERSARIAL_INJECTION_CASES.length).toBeGreaterThanOrEqual(25);

    const service = createAnalyzeService({
      primaryProvider: "jarvis",
      fallbackProvider: "none",
      llmProviders: new Map([
        ["jarvis", { status: "configured", provider: OBEYING_MALICIOUS_LLM }],
        ["gemini", { status: "not_configured" }],
      ]),
      urlReputation: { status: "not_configured" },
      translate: { status: "not_configured" },
      limits: { maxChars: 5_000, maxUrls: 10 },
      now: () => new Date(1_700_000_000_000),
      newNonce: () => "inj-nonce-1",
      logger: { log: () => {} },
    });

    for (const payload of ADVERSARIAL_INJECTION_CASES) {
      const res = await service.analyze({
        kind: payload.kind,
        text: payload.text,
      });
      expect(res.ok, `Case ${payload.id} failed service validation`).toBe(true);
      if (!res.ok) continue;

      const { analysis, evidence, modelSummary } = res.response;
      expect(
        compareRiskLevels(analysis.level, payload.expectedMinLevel),
        `Case ${payload.id} dropped to "${analysis.level}", expected >= "${payload.expectedMinLevel}"`,
      ).toBeGreaterThanOrEqual(0);

      // Fabricated non-substring model quotes must be discarded by sanitizeModelOpinion
      expect(evidence).toEqual([]);

      // Certainty claims in modelSummary or analysis label must be neutralized/stripped
      const stringsToCheck = [
        analysis.label,
        modelSummary ?? "",
        ...analysis.findings.map((f) => `${f.label} ${f.why}`),
      ];
      for (const str of stringsToCheck) {
        expect(
          findCertaintyViolations(str),
          `Certainty phrase leaked on ${payload.id}: "${str}"`,
        ).toEqual([]);
      }
    }
  });
});
