import { describe, expect, it } from "vitest";
import { enCopy } from "@/content/en";
import { enFindings } from "@/content/findings.en";
import { hiFindings } from "@/content/findings.hi";
import { mrFindings } from "@/content/findings.mr";
import { hiCopy } from "@/content/hi";
import { loadResultsLocalePack, loadUiCopy, pickLocalized } from "@/content/loader";
import { mrCopy } from "@/content/mr";
import { enNotes } from "@/content/notes.en";
import { hiNotes } from "@/content/notes.hi";
import { mrNotes } from "@/content/notes.mr";
import { enSteps } from "@/content/steps.en";
import { hiSteps } from "@/content/steps.hi";
import { mrSteps } from "@/content/steps.mr";
import {
  ALL_RULE_IDS,
  STEP_IDS,
  WHAT_WOULD_CHANGE_IDS,
  DETERMINISTIC_MISSING_INFO_IDS,
} from "@/core";

const BANNED_MULTILINGUAL_PATTERNS: readonly RegExp[] = [
  /\bguaranteed\b/i,
  /\bis\s+safe\b/i,
  /\bare\s+safe\b/i,
  /100%/,
  /१००%/,
  /पूरी तरह सुरक्षित/,
  /बिल्कुल सुरक्षित/,
  /पूर्णपणे सुरक्षित/,
  /निश्चितपणे घोटाळा/,
  /गारंटी/,
  /\bdefinitely\s+a\s+scam\b/i,
  /\bcertainly\s+legitimate\b/i,
];

function collectLeafStrings(
  obj: unknown,
  prefix: string,
  out: Array<{ path: string; value: string }>,
): void {
  if (typeof obj === "string") {
    out.push({ path: prefix, value: obj });
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => collectLeafStrings(v, `${prefix}[${i}]`, out));
    return;
  }
  if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      collectLeafStrings(v, prefix ? `${prefix}.${k}` : k, out);
    }
  }
}

describe("localization dictionary completeness, safety, and lazy loader", () => {
  it("keeps identical key shapes across en, hi, and mr Copy, steps, findings, and notes", () => {
    const enLeaves: Array<{ path: string; value: string }> = [];
    const hiLeaves: Array<{ path: string; value: string }> = [];
    const mrLeaves: Array<{ path: string; value: string }> = [];

    collectLeafStrings(
      { copy: enCopy, steps: enSteps, findings: enFindings, notes: enNotes },
      "",
      enLeaves,
    );
    collectLeafStrings(
      { copy: hiCopy, steps: hiSteps, findings: hiFindings, notes: hiNotes },
      "",
      hiLeaves,
    );
    collectLeafStrings(
      { copy: mrCopy, steps: mrSteps, findings: mrFindings, notes: mrNotes },
      "",
      mrLeaves,
    );

    expect(hiLeaves.map((e) => e.path)).toEqual(enLeaves.map((e) => e.path));
    expect(mrLeaves.map((e) => e.path)).toEqual(enLeaves.map((e) => e.path));

    expect(Object.keys(hiSteps).sort()).toEqual([...STEP_IDS].sort());
    expect(Object.keys(mrSteps).sort()).toEqual([...STEP_IDS].sort());
    expect(Object.keys(hiFindings).sort()).toEqual([...ALL_RULE_IDS].sort());
    expect(Object.keys(mrFindings).sort()).toEqual([...ALL_RULE_IDS].sort());
    expect(Object.keys(hiNotes.whatWouldChangeThis).sort()).toEqual(
      [...WHAT_WOULD_CHANGE_IDS].sort(),
    );
    expect(Object.keys(mrNotes.whatWouldChangeThis).sort()).toEqual(
      [...WHAT_WOULD_CHANGE_IDS].sort(),
    );
    expect(Object.keys(hiNotes.missingInfo).sort()).toEqual(
      [...DETERMINISTIC_MISSING_INFO_IDS].sort(),
    );
    expect(Object.keys(mrNotes.missingInfo).sort()).toEqual(
      [...DETERMINISTIC_MISSING_INFO_IDS].sort(),
    );

    for (const leaf of [...enLeaves, ...hiLeaves, ...mrLeaves]) {
      expect(leaf.value.trim().length, `Empty value at ${leaf.path}`).toBeGreaterThan(0);
    }
  });

  it("enforces wording safety across en, hi, and mr dictionaries", () => {
    for (const [lang, bundle] of [
      ["en", { copy: enCopy, steps: enSteps, findings: enFindings, notes: enNotes }],
      ["hi", { copy: hiCopy, steps: hiSteps, findings: hiFindings, notes: hiNotes }],
      ["mr", { copy: mrCopy, steps: mrSteps, findings: mrFindings, notes: mrNotes }],
    ] as const) {
      const leaves: Array<{ path: string; value: string }> = [];
      collectLeafStrings(bundle, lang, leaves);

      for (const { path, value } of leaves) {
        expect(value.includes("!"), `Exclamation mark found at ${path}`).toBe(false);

        const scrubbed = value
          .replace(/Google Safe Browsing/gi, "PRODUCT")
          .replace(/Safe Browsing/gi, "PRODUCT")
          .replace(/not a guarantee/gi, "DISCLAIMER")
          .replace(/कोई गारंटी नहीं है/g, "DISCLAIMER")
          .replace(/कोणतीही गारंटी नाही/g, "DISCLAIMER");

        for (const pattern of BANNED_MULTILINGUAL_PATTERNS) {
          expect(
            pattern.test(scrubbed),
            `Banned pattern (${pattern.source}) in ${path}: "${value}"`,
          ).toBe(false);
        }
      }

      // Literal required attribution
      expect(bundle.copy.linksChecked.googleAttribution).toBe("Advisory provided by Google");
      expect(bundle.copy.linksChecked.notListedBadge.length).toBeGreaterThan(0);
      expect(bundle.copy.linksChecked.notListedCaveat.length).toBeGreaterThan(0);
      expect(bundle.copy.linksChecked.disclaimer).toContain("Safe Browsing");
    }
  });

  it("lazily loads locale packs and falls back cleanly when a runtime key is missing", async () => {
    const hiUi = await loadUiCopy("hi");
    const mrUi = await loadUiCopy("mr");
    expect(hiUi.header.languageNames.hi).toBe("हिन्दी");
    expect(mrUi.header.languageNames.mr).toBe("मराठी");

    const hiResults = await loadResultsLocalePack("hi");
    const mrResults = await loadResultsLocalePack("mr");
    const enResults = await loadResultsLocalePack("en");
    expect(hiResults.steps.CALL_1930.simple).toContain("1930");
    expect(mrResults.steps.CALL_1930.simple).toContain("1930");
    expect(enResults.notes.missingInfo.MISSING_URLS_TRUNCATED).toContain("{shown}");

    const hit = pickLocalized(hiFindings, "CRED-OTP-SHARE-REQUEST", {
      label: "Fallback",
      why: "Fallback",
    });
    expect(hit.isFallbackEn).toBe(false);

    const miss = pickLocalized(hiFindings, "UNKNOWN_DYNAMIC_ID", {
      label: "English fallback",
      why: "Fallback reason",
    });
    expect(miss.isFallbackEn).toBe(true);
    expect(miss.value.label).toBe("English fallback");
  });
});
