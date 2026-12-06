import { describe, expect, it } from "vitest";
import {
  analyzeDeterministic,
  buildActionPlan,
  buildReportSummary,
  fuse,
  redact,
  SCAM_TYPES,
  USER_ACTIONS,
} from "@/core";
import { CHANNELS } from "@/core/advice/channels";

describe("India-first advice engine and report summary", () => {
  it("orders paid_money steps starting with bank -> 1930 -> cybercrime portal plus screenshot and recovery scam warning", () => {
    const plan = buildActionPlan({
      level: "critical",
      scamType: "kyc_bank_block",
      action: "paid_money",
      mode: "standard",
    });

    expect(plan.reassurance).toBeDefined();
    expect(plan.steps[0]?.stepId).toBe("CALL_BANK_NOW");
    expect(plan.steps[1]?.stepId).toBe("CALL_1930");
    expect(plan.steps[2]?.stepId).toBe("FILE_CYBERCRIME_COMPLAINT");

    const stepIds = plan.steps.map((s) => s.stepId);
    expect(stepIds).toContain("SCREENSHOT_BEFORE_DELETING");
    expect(stepIds).toContain("BEWARE_RECOVERY_SCAMS");
  });

  it("handles on_call_now, official_impersonation, installed_app, and simple mode", () => {
    const callPlan = buildActionPlan({
      level: "critical",
      scamType: "official_impersonation",
      action: "on_call_now",
      mode: "standard",
    });
    expect(callPlan.reassurance).toBeDefined();
    expect(callPlan.steps[0]?.stepId).toBe("HANG_UP_AND_CALLBACK_OFFICIAL");
    expect(callPlan.steps.some((s) => s.stepId === "NO_AGENCY_ASKS_MONEY_ON_CALL")).toBe(true);

    const appPlan = buildActionPlan({
      level: "likely",
      scamType: "tech_support",
      action: "installed_app",
      mode: "standard",
    });
    const appStepIds = appPlan.steps.map((s) => s.stepId);
    expect(appStepIds).toContain("UNINSTALL_APP_AND_REVOKE_PERMISSIONS");
    expect(appStepIds).toContain("CHANGE_PASSWORDS_NEW_DEVICE");

    const simplePlan = buildActionPlan({
      level: "critical",
      scamType: "upi_collect",
      action: "paid_money",
      mode: "simple",
    });
    expect(simplePlan.steps.length).toBeLessThanOrEqual(3);

    const bankBrandPlan = buildActionPlan({
      level: "caution",
      scamType: "unknown",
      action: "nothing_yet",
      hasBankBrand: true,
    });
    expect(bankBrandPlan.steps.some((s) => s.stepId === "BANK_IN_DOMAIN_ADVISORY")).toBe(true);
  });

  it("exhaustiveness: every (ScamType x UserAction) pair produces a valid, unique, contiguous plan", () => {
    for (const scamType of SCAM_TYPES) {
      for (const action of USER_ACTIONS) {
        for (const mode of ["standard", "simple"] as const) {
          const plan = buildActionPlan({ level: "likely", scamType, action, mode });
          expect(plan.headline.length).toBeGreaterThan(0);
          expect(plan.steps.length).toBeGreaterThan(0);
          if (mode === "simple") {
            expect(plan.steps.length).toBeLessThanOrEqual(3);
          }

          const seen = new Set<string>();
          plan.steps.forEach((step, idx) => {
            expect(step.order).toBe(idx + 1);
            expect(seen.has(step.stepId)).toBe(false);
            seen.add(step.stepId);
            expect(step.text.length).toBeGreaterThan(0);
            if (step.channel) {
              expect(CHANNELS[step.channel.id as keyof typeof CHANNELS]).toBeDefined();
            }
          });
        }
      }
    }
  });

  it("builds a complaint-ready report summary without leaking raw PII and defangs links", () => {
    const raw =
      "Urgent KYC alert: call +91 98765 43210, send Card 4532 0151 1283 0366 or pay scammer@okaxis at https://sbi-kyc.example/login";
    const det = analyzeDeterministic({ kind: "message", text: raw });
    const finalAnalysis = fuse(det);
    const { redactedText } = redact(raw);

    const fixedNow = () => new Date("2026-12-06T05:00:00.000Z");
    const summary = buildReportSummary(finalAnalysis, redactedText, "paid_money", fixedNow);

    expect(summary).toContain("2026-12-06T05:00:00.000Z");
    expect(summary).toContain("hxxps://sbi-kyc[.]example/login");
    expect(summary).toContain("Keep the original screenshots and transaction IDs.");
    expect(summary).not.toContain("98765");
    expect(summary).not.toContain("0366");
    expect(summary).not.toContain("scammer@okaxis");

    const textRuleRaw =
      "482913 is your OTP. Please share the OTP immediately or account will be blocked via upi://pay?pa=scam@okaxis&am=500";
    const textDet = analyzeDeterministic({ kind: "message", text: textRuleRaw });
    const textSummary = buildReportSummary(
      fuse(textDet),
      redact(textRuleRaw).redactedText,
      "nothing_yet",
      fixedNow,
    );
    expect(textSummary).toContain("Key Phrases (Redacted):");
    expect(textSummary).toContain("upi[scheme]:");

    const cleanRaw = "Hello friend, see you tomorrow.";
    const cleanSummary = buildReportSummary(
      fuse(analyzeDeterministic({ kind: "message", text: cleanRaw })),
      cleanRaw,
      "replied",
      fixedNow,
    );
    expect(cleanSummary).toContain("None highlighted");
    expect(cleanSummary).toContain("Links Found (Defanged): None");

    const responseLikeSource = {
      level: finalAnalysis.level,
      scamType: finalAnalysis.scamType,
      findings: finalAnalysis.findings.map((f) => ({
        family: f.family,
        label: f.label,
        spans: f.spans,
      })),
    };
    const fromResponse = buildReportSummary(
      responseLikeSource,
      redactedText,
      "paid_money",
      fixedNow,
    );
    expect(fromResponse).toBe(summary);
  });
});
