import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { evaluateGoldenSuite } from "./eval-core";

function pct(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

function formatMarkdown(): { markdown: string; summary: ReturnType<typeof evaluateGoldenSuite> } {
  const summary = evaluateGoldenSuite();
  const lines: string[] = [
    "# Offline Deterministic Evaluation Report",
    "",
    "> Generated deterministically from `tests/fixtures/golden.ts` via `npm run eval` (rules + scoring + fusion + scamType classification, zero live API calls, no raw user messages logged).",
    "",
    "## Headline Metrics",
    "",
    "| Metric | Value | Count |",
    "| :--- | :---: | :---: |",
    `| Total Golden Cases | ${summary.totalCases} | ${summary.legitCount} legit (${summary.trickyLegitCount} tricky), ${summary.scamCount} scam |`,
    `| Precision (\`>= likely\`) | **${pct(summary.precision)}** | ${summary.truePositives} TP / ${summary.falsePositives} FP |`,
    `| Recall (\`>= likely\`) | **${pct(summary.recall)}** | ${summary.truePositives} TP / ${summary.falseNegatives} FN |`,
    `| F1 Score | **${pct(summary.f1)}** | — |`,
    `| Legit False-Positive Rate (\`>= likely\`) | **${pct(summary.legitFalsePositiveRate)}** | ${summary.falsePositives} / ${summary.legitCount} |`,
    `| Tricky-Legit False-Positive Rate (\`>= likely\`) | **${pct(summary.trickyLegitFalsePositiveRate)}** | ${summary.trickyLegitFalsePositives} / ${summary.trickyLegitCount} |`,
    `| Legit Caution Rate (\`=== caution\`) | ${pct(summary.legitCautionRate)} | ${summary.legitCautionCount} / ${summary.legitCount} |`,
    `| Scam Type Classification Accuracy | **${pct(summary.scamTypeAccuracy)}** | ${summary.scamTypeExactMatches} / ${summary.scamTypeExpectedCount} |`,
    "",
    "## Per-Language Breakdown",
    "",
    "| Language | Total | Legit | Scam | FP | FN | Precision | Recall |",
    "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
  ];

  for (const lang of ["en", "hinglish", "hi", "mr"] as const) {
    const m = summary.byLanguage[lang];
    lines.push(
      `| \`${lang}\` | ${m.total} | ${m.legit} | ${m.scam} | ${m.falsePositives} | ${m.falseNegatives} | ${pct(m.precision)} | ${pct(m.recall)} |`,
    );
  }

  lines.push(
    "",
    "## Per-ScamType Accuracy (Expected `scamType` Cases)",
    "",
    "| Scam Type | Cases | Detected (\`>= likely\`) | Exact \`scamType\` Match | Accuracy |",
    "| :--- | :---: | :---: | :---: | :---: |",
  );

  for (const row of summary.byScamType) {
    lines.push(
      `| \`${row.scamType}\` | ${row.total} | ${row.detectedAsScam} | ${row.scamTypeMatched} | ${pct(row.scamTypeAccuracy)} |`,
    );
  }

  lines.push("", "## Errors and False Positives", "");

  if (summary.errors.length === 0) {
    lines.push(
      "None — 0 false positives, 0 false negatives, and 0 `scamType` mismatches across all cases.",
    );
  } else {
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

  lines.push("");
  return { markdown: `${lines.join("\n")}\n`, summary };
}

function main(): void {
  const { markdown, summary } = formatMarkdown();
  const outPath = resolve(process.cwd(), "docs/EVAL.md");
  writeFileSync(outPath, markdown, "utf8");

  process.stdout.write(
    `${[
      `[eval] cases=${summary.totalCases} (legit=${summary.legitCount}, trickyLegit=${summary.trickyLegitCount}, scam=${summary.scamCount})`,
      `[eval] precision=${pct(summary.precision)} recall=${pct(summary.recall)} f1=${pct(summary.f1)}`,
      `[eval] legitFPR=${pct(summary.legitFalsePositiveRate)} trickyLegitFPR=${pct(summary.trickyLegitFalsePositiveRate)} legitCautionRate=${pct(summary.legitCautionRate)} scamTypeAcc=${pct(summary.scamTypeAccuracy)}`,
      `[eval] errors=${summary.errors.length} -> wrote docs/EVAL.md`,
    ].join("\n")}\n`,
  );
}

main();
