import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { getServerEnv } from "../src/config/env";
import { compareRiskLevels } from "../src/core";
import { createProviders } from "../src/providers";
import { createAnalyzeService } from "../src/services/analyze";
import { GOLDEN_CASES, type GoldenCase } from "../tests/fixtures/golden";

const MAX_LIVE_CASES = 40;
const REQUEST_SPACING_MS = 1000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolvePromise) => {
    setTimeout(resolvePromise, ms);
  });
}

function selectBalancedSubset(cases: readonly GoldenCase[], limit: number): GoldenCase[] {
  const trickyLegit = cases.filter((c) => c.category === "legit" && c.tricky).slice(0, 12);
  const ordinaryLegit = cases.filter((c) => c.category === "legit" && !c.tricky).slice(0, 8);
  const scams = cases.filter((c) => c.category === "scam").slice(0, limit - 20);
  return [...trickyLegit, ...ordinaryLegit, ...scams].slice(0, limit);
}

async function main(): Promise<void> {
  const env = getServerEnv();
  const providers = createProviders(env);
  const hasConfiguredLlm = Array.from(providers.llm.values()).some(
    (slot) => slot.status === "configured",
  );

  if (!hasConfiguredLlm) {
    process.stdout.write(
      "[eval:live] Skipped: no live LLM API keys configured (JARVIS_API_KEY / GOOGLE_GEMINI_API_KEY). Exiting 0.\n",
    );
    return;
  }

  const service = createAnalyzeService({
    primaryProvider: env.llmProvider,
    fallbackProvider: env.llmFallbackProvider,
    llmProviders: providers.llm,
    urlReputation: providers.urlReputation,
    translate: providers.translate,
    limits: { maxChars: env.maxInputChars, maxUrls: env.maxUrls },
    now: () => new Date(),
    newNonce: () => randomUUID(),
    logger: {
      log: () => {},
    },
  });

  const subset = selectBalancedSubset(GOLDEN_CASES, MAX_LIVE_CASES);
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let modelUsedCount = 0;
  const rows: string[] = [];

  for (let i = 0; i < subset.length; i += 1) {
    const item = subset[i];
    if (!item) continue;
    if (i > 0) {
      await sleep(REQUEST_SPACING_MS);
    }

    const result = await service.analyze({ kind: item.kind, text: item.text });
    if (!result.ok) {
      rows.push(`| \`${item.id}\` | ${item.category} | error (${result.error.code}) | ERR |`);
      continue;
    }

    const predictedScam = compareRiskLevels(result.response.analysis.level, "likely") >= 0;
    if (result.response.modelSummary !== null) modelUsedCount += 1;

    if (item.category === "legit") {
      if (predictedScam) {
        fp += 1;
        rows.push(`| \`${item.id}\` | legit | ${result.response.analysis.level} | FP |`);
      } else {
        tn += 1;
      }
    } else if (predictedScam) {
      tp += 1;
    } else {
      fn += 1;
      rows.push(`| \`${item.id}\` | scam | ${result.response.analysis.level} | FN |`);
    }
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 1;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 1;

  const md = [
    "# Live Provider Evaluation Report",
    "",
    `> Evaluated ${subset.length} stratified golden cases at 1 req/s (no raw messages or API keys logged).`,
    "",
    "| Metric | Value |",
    "| :--- | :---: |",
    `| Cases Run | ${subset.length} |`,
    `| Live Model Used | ${modelUsedCount} / ${subset.length} |`,
    `| Precision (\`>= likely\`) | ${(precision * 100).toFixed(2)}% |`,
    `| Recall (\`>= likely\`) | ${(recall * 100).toFixed(2)}% |`,
    `| False Positives / True Negatives | ${fp} / ${tn} |`,
    "",
    "## Live Mismatches",
    "",
    rows.length > 0
      ? "| Case ID | Category | Predicted Level | Issue |\n| :--- | :---: | :---: | :--- |\n" +
        rows.join("\n")
      : "None.",
    "",
  ].join("\n");

  writeFileSync(resolve(process.cwd(), "docs/EVAL-LIVE.md"), md, "utf8");
  process.stdout.write(
    `[eval:live] cases=${subset.length} modelUsed=${modelUsedCount} precision=${(precision * 100).toFixed(2)}% recall=${(recall * 100).toFixed(2)}% fp=${fp} fn=${fn} -> wrote docs/EVAL-LIVE.md\n`,
  );
}

void main();
