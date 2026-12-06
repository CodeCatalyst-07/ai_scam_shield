import { describe, expect, it } from "vitest";
import {
  ALL_RULE_IDS,
  DETERMINISTIC_MISSING_INFO_IDS,
  RISK_LEVELS,
  RISK_LEVEL_LABELS,
  STEP_IDS,
  TEXT_RULE_IDS,
  WHAT_WOULD_CHANGE_IDS,
  clampRiskLevel,
  compareRiskLevels,
  maxRiskLevel,
  minRiskLevel,
  validateInput,
} from "@/core";
import { STEPS } from "@/core/advice/steps";
import { ALL_RULES } from "@/core/rules";

describe("core types and input validation", () => {
  it("orders risk levels properly and never includes 'safe'", () => {
    expect(RISK_LEVELS).toEqual(["low", "caution", "likely", "critical"]);
    expect(Object.keys(RISK_LEVEL_LABELS)).not.toContain("safe");

    expect(compareRiskLevels("low", "critical")).toBeLessThan(0);
    expect(compareRiskLevels("likely", "likely")).toBe(0);
    expect(compareRiskLevels("critical", "caution")).toBeGreaterThan(0);

    expect(maxRiskLevel("caution", "likely")).toBe("likely");
    expect(minRiskLevel("caution", "likely")).toBe("caution");
    expect(clampRiskLevel("low", "likely", "critical")).toBe("likely");
    expect(clampRiskLevel("critical", "low", "caution")).toBe("caution");
  });

  it("validates inputs without destructively trimming message text", () => {
    const rawText = "  Hello, please verify this message.  ";
    const result = validateInput(
      { kind: "message", text: rawText, senderHint: "  SMS  " },
      { maxChars: 5000, maxUrls: 10 },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.text).toBe(rawText);
      expect(result.value.senderHint).toBe("SMS");
    }
  });

  it("rejects invalid, empty, over-long, and too-many-URL inputs with typed codes", () => {
    const invalid = validateInput(null, { maxChars: 100, maxUrls: 5 });
    expect(invalid).toEqual({
      ok: false,
      error: { code: "invalid", message: expect.any(String) },
    });

    const empty = validateInput(
      { kind: "message", text: "   \n\t  " },
      { maxChars: 100, maxUrls: 5 },
    );
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.error.code).toBe("empty");

    const tooLong = validateInput(
      { kind: "message", text: "a".repeat(21) },
      { maxChars: 20, maxUrls: 5 },
    );
    expect(tooLong.ok).toBe(false);
    if (!tooLong.ok) expect(tooLong.error.code).toBe("too_long");

    const tooManyUrls = validateInput(
      {
        kind: "message",
        text: "https://a.example https://b.example https://c.example",
      },
      { maxChars: 500, maxUrls: 2 },
    );
    expect(tooManyUrls.ok).toBe(false);
    if (!tooManyUrls.ok) expect(tooManyUrls.error.code).toBe("too_many_urls");
  });

  it("keeps typed STEP_IDS, ALL_RULE_IDS, and note IDs in sync with data modules", () => {
    expect([...STEP_IDS].sort()).toEqual(Object.keys(STEPS).sort());
    expect([...TEXT_RULE_IDS].sort()).toEqual(ALL_RULES.map((r) => r.id).sort());
    expect(ALL_RULE_IDS.length).toBe(59);
    expect(WHAT_WOULD_CHANGE_IDS.length).toBe(5);
    expect(DETERMINISTIC_MISSING_INFO_IDS).toEqual(["MISSING_URLS_TRUNCATED"]);
  });
});
