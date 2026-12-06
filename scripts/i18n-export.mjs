import fs from "node:fs";
import path from "node:path";

function flatten(value, prefix = "", out = new Map()) {
  if (typeof value === "string") {
    out.set(prefix, value);
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => flatten(item, `${prefix}[${idx}]`, out));
    return out;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      flatten(v, nextKey, out);
    }
  }
  return out;
}

function escapeCell(text) {
  return String(text).replaceAll("|", "\\|").replaceAll("\r?\n", " / ").replace(/\n/g, " / ");
}

async function main() {
  const [
    { enCopy },
    { hiCopy },
    { mrCopy },
    { enSteps },
    { hiSteps },
    { mrSteps },
    { enFindings },
    { hiFindings },
    { mrFindings },
    { enNotes },
    { hiNotes },
    { mrNotes },
  ] = await Promise.all([
    import("../src/content/en.ts"),
    import("../src/content/hi.ts"),
    import("../src/content/mr.ts"),
    import("../src/content/steps.en.ts"),
    import("../src/content/steps.hi.ts"),
    import("../src/content/steps.mr.ts"),
    import("../src/content/findings.en.ts"),
    import("../src/content/findings.hi.ts"),
    import("../src/content/findings.mr.ts"),
    import("../src/content/notes.en.ts"),
    import("../src/content/notes.hi.ts"),
    import("../src/content/notes.mr.ts"),
  ]);

  const enAll = flatten({ copy: enCopy, steps: enSteps, findings: enFindings, notes: enNotes });
  const hiAll = flatten({ copy: hiCopy, steps: hiSteps, findings: hiFindings, notes: hiNotes });
  const mrAll = flatten({ copy: mrCopy, steps: mrSteps, findings: mrFindings, notes: mrNotes });

  const lines = [
    "# Localization Review Sheet",
    "",
    "> **Status:** Hindi (`hi`) and Marathi (`mr`) UI dictionaries are machine-drafted and awaiting native speaker review.",
    ">",
    "> Regenerate anytime via `npm run i18n:export`.",
    "",
    "| Key | English (`en`) | Hindi (`hi`) | Marathi (`mr`) |",
    "| --- | --- | --- | --- |",
  ];

  for (const [key, enVal] of enAll.entries()) {
    const hiVal = hiAll.get(key) ?? "";
    const mrVal = mrAll.get(key) ?? "";
    lines.push(
      `| \`${escapeCell(key)}\` | ${escapeCell(enVal)} | ${escapeCell(hiVal)} | ${escapeCell(mrVal)} |`,
    );
  }

  const outPath = path.join(process.cwd(), "docs", "i18n-review.md");
  fs.writeFileSync(outPath, `${lines.join("\n")}\n`, "utf8");
  process.stdout.write(`Wrote ${enAll.size} localized entries to ${outPath}\n`);
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
  process.exit(1);
});
