import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { GOLDEN_CASES } from "../tests/fixtures/golden";
import { HOLD_OUT_CASES } from "../tests/fixtures/holdout";
import { evaluateGoldenSuite, type EvalSummary } from "./eval-core";

interface HoldoutFailureRecord {
  readonly id: string;
  readonly issue: string;
  readonly expected: string;
  readonly got: string;
  readonly firedRules: readonly string[];
}

interface FrozenHoldoutBaseline {
  readonly frozenAt: string;
  readonly note: string;
  readonly totalCases: number;
  readonly legitCount: number;
  readonly trickyLegitCount: number;
  readonly scamCount: number;
  readonly truePositives: number;
  readonly falsePositives: number;
  readonly trueNegatives: number;
  readonly falseNegatives: number;
  readonly legitCautionCount: number;
  readonly trickyLegitFalsePositives: number;
  readonly precision: number;
  readonly recall: number;
  readonly f1: number;
  readonly legitFalsePositiveRate: number;
  readonly trickyLegitFalsePositiveRate: number;
  readonly legitCautionRate: number;
  readonly scamTypeExpectedCount: number;
  readonly scamTypeExactMatches: number;
  readonly scamTypeAccuracy: number;
  readonly byLanguage: EvalSummary["byLanguage"];
  readonly failures: readonly HoldoutFailureRecord[];
}

export interface RuleChangeNote {
  readonly ruleId: string;
  readonly reason: string;
}

const RULE_REFINEMENT_NOTES: readonly RuleChangeNote[] = [
  {
    ruleId: "isDoorstepDeliveryOtp",
    reason:
      "Recognize trailing 'with the delivery partner only' wording and genuine order tracking links when no fee, customs, refund, or block lure appears.",
  },
  {
    ruleId: "PAY-ADVANCE-FEE",
    reason:
      "Cover 'pay a Rs X fee', 'training/onboarding deposit', redelivery fees, and Devanagari fee phrasing (प्रोसेसिंग शुल्क / शुल्क जमा करें).",
  },
  {
    ruleId: "PAY-GIFTCARD-CRYPTO / PAY-PERSONAL-ACCOUNT",
    reason:
      "Detect direct crypto-amount demands (e.g. BTC/ETH/USDT quantities) and Rs amounts transferred 'for verification'.",
  },
  {
    ruleId: "CRED-OTP-SHARE-REQUEST / CHAN-NEW-NUMBER-FAMILY",
    reason:
      "Match Hinglish '6-digit code jaldi bata do' phrasings and direct family-impersonation openings ('Mom this is my new number').",
  },
  {
    ruleId: "AUTH-GOV-AGENCY / AUTH-COURIER-CUSTOMS / FEAR-PARCEL-ILLEGAL",
    reason:
      "Add Cyber Cell phrasing, undelivered-package address-update fee phishing, and 'parcel in your name contains illegal' claims.",
  },
  {
    ruleId: "RWD-GUARANTEED-RETURNS / RWD-CASHBACK-REFUND / SECR-DONT-TELL",
    reason:
      "Catch post-metric return claims ('40% returns ... guaranteed') with negation guard, 'refund of Rs X is pending', and secrecy from parents/family.",
  },
  {
    ruleId: "URG-ACCOUNT-BLOCK-THREAT / URG-HINGLISH / ACT-KYC-UPDATE-LINK",
    reason:
      "Support present-state 'account is suspended', Marathi 'खाते आज बंद होईल', and bilingual 'KYC अपडेट करा' patterns.",
  },
  {
    ruleId: "FEAR-INTIMATE-LEAK / FEAR-UTILITY-DISCONNECT / FEAR-LOAN-HARASSMENT",
    reason:
      "Cover webcam recording blackmail, Hinglish 'bijli connection kat jayega' threats, and loan-app contacts/gallery permission coercion.",
  },
  {
    ruleId: "ACT-CALL-NUMBER / ACT-JOIN-GROUP / CHAN-MOVE-TO-MESSENGER / scamType.ts",
    reason:
      "Handle spaced Indian mobile numbers (90000 00000), 'added to the VIP group', 'contact us on WhatsApp' (weight 15 -> caution), and bilingual KYC classification priority.",
  },
];

function pct(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

function appendHeadlineSection(lines: string[], summary: EvalSummary): void {
  lines.push(
    "| Metric | Value | Count |",
    "| :--- | :---: | :---: |",
    `| Total Cases | ${summary.totalCases} | ${summary.legitCount} legit (${summary.trickyLegitCount} tricky), ${summary.scamCount} scam |`,
    `| Precision (\`>= likely\`) | **${pct(summary.precision)}** | ${summary.truePositives} TP / ${summary.falsePositives} FP |`,
    `| Recall (\`>= likely\`) | **${pct(summary.recall)}** | ${summary.truePositives} TP / ${summary.falseNegatives} FN |`,
    `| F1 Score | **${pct(summary.f1)}** | — |`,
    `| Legit False-Positive Rate (\`>= likely\`) | **${pct(summary.legitFalsePositiveRate)}** | ${summary.falsePositives} / ${summary.legitCount} |`,
    `| Tricky-Legit False-Positive Rate (\`>= likely\`) | **${pct(summary.trickyLegitFalsePositiveRate)}** | ${summary.trickyLegitFalsePositives} / ${summary.trickyLegitCount} |`,
    `| Legit Caution Rate (\`=== caution\`) | ${pct(summary.legitCautionRate)} | ${summary.legitCautionCount} / ${summary.legitCount} |`,
    `| Scam Type Classification Accuracy (secondary) | **${pct(summary.scamTypeAccuracy)}** | ${summary.scamTypeExactMatches} / ${summary.scamTypeExpectedCount} |`,
    "",
    "| Language | Total | Legit | Scam | FP | FN | Precision | Recall |",
    "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
  );

  for (const lang of ["en", "hinglish", "hi", "mr"] as const) {
    const m = summary.byLanguage[lang];
    lines.push(
      `| \`${lang}\` | ${m.total} | ${m.legit} | ${m.scam} | ${m.falsePositives} | ${m.falseNegatives} | ${pct(m.precision)} | ${pct(m.recall)} |`,
    );
  }
}

function appendErrorsSection(lines: string[], summary: EvalSummary): void {
  if (summary.errors.length === 0) {
    lines.push(
      "None — 0 false positives, 0 false negatives, and 0 `scamType` mismatches on this set.",
    );
    return;
  }

  lines.push(
    "| Case ID | Category | Lang | Tricky | Issue | Predicted Level (Score) | Scam Type (Pred / Exp) | Fired Rules | Notes |",
    "| :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- | :--- |",
  );
  for (const err of summary.errors) {
    const rules = err.firedRules.length > 0 ? err.firedRules.join(", ") : "none";
    lines.push(
      `| \`${err.id}\` | ${err.category} | ${err.language} | ${err.tricky ? "yes" : "no"} | \`${err.issue}\` | ${err.predictedLevel} (${err.score}) | \`${err.predictedScamType}\` / \`${err.expectedScamType ?? "—"}\` | ${rules} | ${err.notes} |`,
    );
  }
}

function formatMarkdown(): {
  markdown: string;
  devSummary: EvalSummary;
  holdoutSummary: EvalSummary;
} {
  const devSummary = evaluateGoldenSuite(GOLDEN_CASES);
  const holdoutSummary = evaluateGoldenSuite(HOLD_OUT_CASES);

  const baselinePath = resolve(process.cwd(), "tests/fixtures/holdout-baseline.json");
  const frozenBaseline = JSON.parse(readFileSync(baselinePath, "utf8")) as FrozenHoldoutBaseline;

  const lines: string[] = [
    "# Offline Deterministic Evaluation Report",
    "",
    '> **Methodology Note:** Real-world accuracy is unknown. Both evaluation sets below are small, hand-written synthetic fixtures evaluated deterministically offline (rules + scoring + fusion + `scamType`, zero live API calls, zero raw user messages logged). Note that `H-S18` is intentionally subtle (`minLevel: "caution"`), while `Precision`/`Recall`/`F1` report binary classification at `>= likely`.',
    "",
    "---",
    "",
    "## Development set (rules were tuned on this; a regression suite, not an accuracy claim)",
    "",
  ];

  appendHeadlineSection(lines, devSummary);

  lines.push(
    "",
    "### Per-ScamType Classification (Development Set)",
    "",
    "| Scam Type | Cases | Detected (`>= likely`) | Exact `scamType` Match | Rate |",
    "| :--- | :---: | :---: | :---: | :---: |",
  );
  for (const row of devSummary.byScamType) {
    lines.push(
      `| \`${row.scamType}\` | ${row.total} | ${row.detectedAsScam} | ${row.scamTypeMatched} | ${pct(row.scamTypeAccuracy)} |`,
    );
  }

  lines.push("", "### Development Set Mismatches", "");
  appendErrorsSection(lines, devSummary);

  lines.push(
    "",
    "---",
    "",
    "## Held-out set (first run, no tuning)",
    "",
    `> Frozen on **${frozenBaseline.frozenAt}** from untouched Phase 2.5 rules on 34 unseen cases (\`tests/fixtures/holdout.ts\`). Stored permanently in [\`tests/fixtures/holdout-baseline.json\`](../tests/fixtures/holdout-baseline.json).`,
    "",
    "| Metric | Value | Count |",
    "| :--- | :---: | :---: |",
    `| Total Held-Out Cases | ${frozenBaseline.totalCases} | ${frozenBaseline.legitCount} legit (${frozenBaseline.trickyLegitCount} tricky), ${frozenBaseline.scamCount} scam |`,
    `| Precision (\`>= likely\`) | **${pct(frozenBaseline.precision)}** | ${frozenBaseline.truePositives} TP / ${frozenBaseline.falsePositives} FP |`,
    `| Recall (\`>= likely\`) | **${pct(frozenBaseline.recall)}** | ${frozenBaseline.truePositives} TP / ${frozenBaseline.falseNegatives} FN |`,
    `| F1 Score | **${pct(frozenBaseline.f1)}** | — |`,
    `| Legit False-Positive Rate (\`>= likely\`) | **${pct(frozenBaseline.legitFalsePositiveRate)}** | ${frozenBaseline.falsePositives} / ${frozenBaseline.legitCount} |`,
    `| Tricky-Legit False-Positive Rate (\`>= likely\`) | **${pct(frozenBaseline.trickyLegitFalsePositiveRate)}** | ${frozenBaseline.trickyLegitFalsePositives} / ${frozenBaseline.trickyLegitCount} |`,
    `| Legit Caution Rate (\`=== caution\`) | ${pct(frozenBaseline.legitCautionRate)} | ${frozenBaseline.legitCautionCount} / ${frozenBaseline.legitCount} |`,
    `| Scam Type Classification Rate (secondary) | **${pct(frozenBaseline.scamTypeAccuracy)}** | ${frozenBaseline.scamTypeExactMatches} / ${frozenBaseline.scamTypeExpectedCount} |`,
    "",
    "| Language | Total | Legit | Scam | FP | FN | Precision | Recall |",
    "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
  );

  for (const lang of ["en", "hinglish", "hi", "mr"] as const) {
    const m = frozenBaseline.byLanguage[lang];
    lines.push(
      `| \`${lang}\` | ${m.total} | ${m.legit} | ${m.scam} | ${m.falsePositives} | ${m.falseNegatives} | ${pct(m.precision)} | ${pct(m.recall)} |`,
    );
  }

  lines.push(
    "",
    "### First-Run Held-Out Failures (Untuned Rules)",
    "",
    "| Case ID | Issue | Expected | Got | Fired Rules |",
    "| :--- | :--- | :--- | :--- | :--- |",
  );
  for (const fail of frozenBaseline.failures) {
    const rules = fail.firedRules.length > 0 ? fail.firedRules.join(", ") : "none";
    lines.push(
      `| \`${fail.id}\` | \`${fail.issue}\` | ${fail.expected} | ${fail.got} | ${rules} |`,
    );
  }

  lines.push(
    "",
    "---",
    "",
    "## Held-out set (after tuning; no longer held-out)",
    "",
    "> Measured live by re-running the current ruleset over `tests/fixtures/holdout.ts`. Because Phase 2.6 rule generalizations used insights from the first-run failures above, this section is no longer an unseen held-out measurement.",
    "",
  );
  appendHeadlineSection(lines, holdoutSummary);

  if (RULE_REFINEMENT_NOTES.length > 0) {
    lines.push("", "### Rule Generalizations Applied After First Run", "");
    for (const note of RULE_REFINEMENT_NOTES) {
      lines.push(`- \`${note.ruleId}\`: ${note.reason}`);
    }
  }

  lines.push("", "### Post-Tuning Held-Out Remaining Mismatches", "");
  appendErrorsSection(lines, holdoutSummary);
  lines.push("");

  return { markdown: `${lines.join("\n")}\n`, devSummary, holdoutSummary };
}

function main(): void {
  const { markdown, devSummary, holdoutSummary } = formatMarkdown();
  const outPath = resolve(process.cwd(), "docs/EVAL.md");
  writeFileSync(outPath, markdown, "utf8");

  process.stdout.write(
    `${[
      `[eval:dev] cases=${devSummary.totalCases} precision=${pct(devSummary.precision)} recall=${pct(devSummary.recall)} f1=${pct(devSummary.f1)} legitFPR=${pct(devSummary.legitFalsePositiveRate)} scamType=${pct(devSummary.scamTypeAccuracy)} errors=${devSummary.errors.length}`,
      `[eval:holdout-current] cases=${holdoutSummary.totalCases} precision=${pct(holdoutSummary.precision)} recall=${pct(holdoutSummary.recall)} f1=${pct(holdoutSummary.f1)} legitFPR=${pct(holdoutSummary.legitFalsePositiveRate)} scamType=${pct(holdoutSummary.scamTypeAccuracy)} errors=${holdoutSummary.errors.length}`,
      "[eval] wrote docs/EVAL.md",
    ].join("\n")}\n`,
  );
}

main();
