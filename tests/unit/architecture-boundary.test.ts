import fs from "node:fs";
import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../..");
const CORE_DIR = path.join(REPO_ROOT, "src/core");

function collectTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }

  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(fullPath));
    } else if (entry.isFile() && /\.(ts|tsx|mts|cts)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("src/core architecture boundary", () => {
  it("has zero forbidden framework, provider, config, console, or clock calls in src/core", () => {
    const files = collectTsFiles(CORE_DIR);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/from\s+["'](next|react|react-dom)(\/|["'])/);
      expect(content).not.toMatch(/from\s+["'](@\/|\.\.\/).*(providers|app|config|components)/);
      expect(content).not.toMatch(/\bconsole\.(log|warn|error|info|debug)\b/);
      expect(content).not.toMatch(/\bDate\.now\s*\(/);
      expect(content).not.toMatch(/\bMath\.random\s*\(/);
    }
  });

  it("enforces no-restricted-imports via ESLint for src/core files", async () => {
    const eslint = new ESLint({ cwd: REPO_ROOT });
    const virtualCoreFile = path.join(CORE_DIR, "boundary-probe.ts");

    const samples = [
      'import { NextResponse } from "next/server";\nexport const x = NextResponse;\n',
      'import { useState } from "react";\nexport const x = useState;\n',
      'import { client } from "@/providers/llm";\nexport const x = client;\n',
      'import { getServerEnv } from "@/config/env";\nexport const x = getServerEnv;\n',
    ];

    for (const code of samples) {
      const [result] = await eslint.lintText(code, { filePath: virtualCoreFile });
      const ruleIds = (result?.messages ?? []).map((m) => m.ruleId);
      expect(ruleIds).toContain("no-restricted-imports");
    }
  });
});
