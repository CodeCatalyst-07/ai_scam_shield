import { describe, expect, it } from "vitest";
import {
  analyzeDeterministic,
  buildActionPlan,
  buildFamilyShareText,
  fuse,
  RISK_LEVEL_LABELS,
  SCAM_TYPES,
  USER_ACTIONS,
} from "@/core";
import { CHANNELS } from "@/core/advice/channels";
import { STEPS } from "@/core/advice/steps";
import { ALL_RULES } from "@/core/rules";

const BANNED_CERTAINTY_PATTERNS: readonly RegExp[] = [
  /\bguaranteed\b/i,
  /\bis\s+safe\b/i,
  /\bare\s+safe\b/i,
  /100%/,
  /\bdefinitely\s+a\s+scam\b/i,
  /\bcertainly\s+legitimate\b/i,
];

function assertNoBannedWording(text: string, source: string): void {
  // Explicitly allow "Safe Browsing" (product name) and "not a guarantee".
  const normalizedForCheck = text
    .replace(/Google Safe Browsing/gi, "PRODUCT_NAME")
    .replace(/Safe Browsing/gi, "PRODUCT_NAME")
    .replace(/not a guarantee/gi, "DISCLAIMER");

  for (const pattern of BANNED_CERTAINTY_PATTERNS) {
    expect(
      pattern.test(normalizedForCheck),
      `Banned wording matched (${pattern.source}) in ${source}: "${text}"`,
    ).toBe(false);
  }
}

describe("user-facing wording safety across src/core", () => {
  it("contains no banned certainty claims in risk labels, rules, channels, advice steps, or fusion explanations", () => {
    for (const [level, label] of Object.entries(RISK_LEVEL_LABELS)) {
      assertNoBannedWording(label, `RISK_LEVEL_LABELS.${level}`);
    }

    for (const rule of ALL_RULES) {
      assertNoBannedWording(rule.label, `rule.${rule.id}.label`);
      assertNoBannedWording(rule.why, `rule.${rule.id}.why`);
    }

    for (const [id, channel] of Object.entries(CHANNELS)) {
      assertNoBannedWording(channel.name, `channel.${id}.name`);
      assertNoBannedWording(channel.whenToUse, `channel.${id}.whenToUse`);
    }

    for (const [id, step] of Object.entries(STEPS)) {
      assertNoBannedWording(step.text, `step.${id}.text`);
      assertNoBannedWording(step.simpleText, `step.${id}.simpleText`);
    }

    for (const scamType of SCAM_TYPES) {
      assertNoBannedWording(
        buildFamilyShareText({ level: "likely", scamType }),
        `share.${scamType}.likely`,
      );
      assertNoBannedWording(
        buildFamilyShareText({ level: "low", scamType }),
        `share.${scamType}.low`,
      );
      for (const action of USER_ACTIONS) {
        const plan = buildActionPlan({ level: "likely", scamType, action, mode: "standard" });
        assertNoBannedWording(plan.headline, `plan.${scamType}.${action}.headline`);
        if (plan.reassurance) {
          assertNoBannedWording(plan.reassurance, `plan.${scamType}.${action}.reassurance`);
        }
      }
    }

    const sampleFinal = fuse(
      analyzeDeterministic({ kind: "url", text: "https://sbi.secure-login.example" }),
    );
    for (const f of sampleFinal.findings) {
      assertNoBannedWording(f.label, `urlFinding.${f.ruleId}.label`);
      assertNoBannedWording(f.why, `urlFinding.${f.ruleId}.why`);
    }
    for (const note of sampleFinal.whatWouldChangeThis) {
      assertNoBannedWording(note.text, "fusion.whatWouldChangeThis");
    }
  });
});
