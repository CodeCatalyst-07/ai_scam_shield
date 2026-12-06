import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const DOC_TARGETS = ["README.md", "docs/EVAL.md"] as const;

const BANNED_CLAIM_PATTERNS: readonly { readonly name: string; readonly regex: RegExp }[] = [
  {
    name: "100% accuracy/precision/recall claim",
    regex: /100(?:\.0+)?%\s*(?:real[- ]world\s+)?(?:accuracy|precision|recall)/i,
  },
  {
    name: "accuracy/precision/recall of 100% claim",
    regex: /(?:accuracy|precision|recall)\s+(?:of|is|=)\s*100(?:\.0+)?%/i,
  },
  {
    name: "unqualified 'perfect' claim",
    regex: /\b(?<!not\s)perfect\b/i,
  },
];

describe("documentation and evaluation wording discipline", () => {
  it("forbids overclaiming 100% accuracy/precision/recall or unqualified perfect claims in README and EVAL", () => {
    for (const relPath of DOC_TARGETS) {
      const text = readFileSync(resolve(process.cwd(), relPath), "utf8");
      for (const rule of BANNED_CLAIM_PATTERNS) {
        expect(text, `${relPath} matched banned pattern (${rule.name})`).not.toMatch(rule.regex);
      }
    }
  });

  it("requires EVAL.md to state that real-world accuracy is unknown and both sets are small fixtures", () => {
    const evalDoc = readFileSync(resolve(process.cwd(), "docs/EVAL.md"), "utf8");
    expect(evalDoc).toMatch(/real-world accuracy is unknown/i);
    expect(evalDoc).toMatch(/small,\s*hand-written\s+(?:synthetic\s+)?fixtures/i);
    expect(evalDoc).toContain("## Development set");
    expect(evalDoc).toContain("## Held-out set (first run, no tuning)");
    expect(evalDoc).toContain("## Held-out set (after tuning; no longer held-out)");
  });
});
