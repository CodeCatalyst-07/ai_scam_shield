import fs from "node:fs";
import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../..");
const CORE_DIR = path.join(REPO_ROOT, "src/core");
const PROVIDERS_DIR = path.join(REPO_ROOT, "src/providers");
const SERVICES_DIR = path.join(REPO_ROOT, "src/services");
const CONTRACTS_DIR = path.join(REPO_ROOT, "src/contracts");
const COMPONENTS_DIR = path.join(REPO_ROOT, "src/components");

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

describe("architecture boundaries (core -> nothing, providers -> core, services -> core/providers)", () => {
  it("has zero forbidden imports or console/clock calls in src/core", () => {
    const files = collectTsFiles(CORE_DIR);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/from\s+["'](next|react|react-dom)(\/|["'])/);
      expect(content).not.toMatch(
        /from\s+["'](@\/|\.\.\/).*(providers|app|config|components|services)/,
      );
      expect(content).not.toMatch(/\bconsole\.(log|warn|error|info|debug)\b/);
      expect(content).not.toMatch(/\bDate\.now\s*\(/);
      expect(content).not.toMatch(/\bMath\.random\s*\(/);
    }
  });

  it("has zero forbidden imports in src/providers and src/services", () => {
    for (const file of collectTsFiles(PROVIDERS_DIR)) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/from\s+["'](@\/|\.\.\/).*(services|app|components)/);
    }
    for (const file of collectTsFiles(SERVICES_DIR)) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/from\s+["'](@\/|\.\.\/).*(app|components)/);
    }
  });

  it("enforces no-restricted-imports via ESLint across core, providers, and services", async () => {
    const eslint = new ESLint({ cwd: REPO_ROOT });

    const checks: Array<{ filePath: string; code: string }> = [
      {
        filePath: path.join(CORE_DIR, "boundary-probe.ts"),
        code: 'import { NextResponse } from "next/server";\nexport const x = NextResponse;\n',
      },
      {
        filePath: path.join(CORE_DIR, "boundary-probe.ts"),
        code: 'import { useState } from "react";\nexport const x = useState;\n',
      },
      {
        filePath: path.join(CORE_DIR, "boundary-probe.ts"),
        code: 'import { client } from "@/providers/llm";\nexport const x = client;\n',
      },
      {
        filePath: path.join(CORE_DIR, "boundary-probe.ts"),
        code: 'import { getServerEnv } from "@/config/env";\nexport const x = getServerEnv;\n',
      },
      {
        filePath: path.join(PROVIDERS_DIR, "boundary-probe.ts"),
        code: 'import { createAnalyzeService } from "@/services/analyze";\nexport const x = createAnalyzeService;\n',
      },
      {
        filePath: path.join(PROVIDERS_DIR, "boundary-probe.ts"),
        code: 'import { POST } from "@/app/api/analyze/route";\nexport const x = POST;\n',
      },
      {
        filePath: path.join(SERVICES_DIR, "boundary-probe.ts"),
        code: 'import { POST } from "@/app/api/analyze/route";\nexport const x = POST;\n',
      },
      {
        filePath: path.join(CONTRACTS_DIR, "boundary-probe.ts"),
        code: 'import { createAnalyzeService } from "@/services/analyze";\nexport const x = createAnalyzeService;\n',
      },
      {
        filePath: path.join(COMPONENTS_DIR, "boundary-probe.tsx"),
        code: 'import { createAnalyzeService } from "@/services/analyze";\nexport const x = createAnalyzeService;\n',
      },
      {
        filePath: path.join(COMPONENTS_DIR, "boundary-probe.tsx"),
        code: 'import { getServerEnv } from "@/config/env";\nexport const x = getServerEnv;\n',
      },
    ];

    for (const check of checks) {
      const [result] = await eslint.lintText(check.code, { filePath: check.filePath });
      const ruleIds = (result?.messages ?? []).map((m) => m.ruleId);
      expect(ruleIds).toContain("no-restricted-imports");
    }
  });
});
