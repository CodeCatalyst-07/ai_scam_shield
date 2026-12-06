import { describe, expect, it } from "vitest";
import { enCopy, getCopy } from "@/content/en";

const BANNED_CERTAINTY_PATTERNS: readonly RegExp[] = [
  /\bguaranteed\b/i,
  /\bis\s+safe\b/i,
  /\bare\s+safe\b/i,
  /100%/,
  /\bdefinitely\s+a\s+scam\b/i,
  /\bcertainly\s+legitimate\b/i,
];

function collectStrings(
  value: unknown,
  path: string,
  out: Array<{ path: string; text: string }>,
): void {
  if (typeof value === "string") {
    out.push({ path, text: value });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => collectStrings(item, `${path}[${idx}]`, out));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      collectStrings(entry, `${path}.${key}`, out);
    }
  }
}

describe("English copy dictionary wording safety", () => {
  it("has no banned certainty claims or exclamation hype across all UI strings", () => {
    const entries: Array<{ path: string; text: string }> = [];
    collectStrings(getCopy(), "enCopy", entries);

    expect(entries.length).toBeGreaterThan(50);

    for (const { path, text } of entries) {
      const normalized = text
        .replace(/Google Safe Browsing/gi, "PRODUCT_NAME")
        .replace(/Safe Browsing/gi, "PRODUCT_NAME")
        .replace(/not a guarantee/gi, "DISCLAIMER");

      for (const pattern of BANNED_CERTAINTY_PATTERNS) {
        expect(
          pattern.test(normalized),
          `Banned certainty phrase matched (${pattern.source}) at ${path}: "${text}"`,
        ).toBe(false);
      }

      expect(text.includes("!"), `Unexpected exclamation mark at ${path}: "${text}"`).toBe(false);
    }

    expect(enCopy.examples.items).toHaveLength(4);
  });
});
