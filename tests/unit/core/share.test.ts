import { describe, expect, it } from "vitest";
import { buildFamilyShareText, RISK_LEVELS, SCAM_TYPES } from "@/core";

describe("buildFamilyShareText", () => {
  it("produces calm, non-sensitive guidance for every ScamType and RiskLevel", () => {
    for (const scamType of SCAM_TYPES) {
      for (const level of RISK_LEVELS) {
        const text = buildFamilyShareText({ level, scamType });
        expect(text.length).toBeGreaterThan(40);
        expect(text.toLowerCase()).toContain("otp");
        expect(text).toContain("1930");
        expect(text).toContain("cybercrime.gov.in");
      }
    }
  });
});
