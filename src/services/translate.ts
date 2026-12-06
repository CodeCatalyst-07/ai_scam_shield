import {
  TRANSLATION_LANGUAGES,
  type SupportedRequestLanguage,
  type TranslationLanguage,
} from "@/config/env";
import type { TranslatePort } from "@/core";
import { BRANDS } from "@/core/url/data/brands";
import type { ProviderSlot } from "@/providers";

export const MAX_TRANSLATE_CHARS = 1_500;

interface PlaceholderProtection {
  readonly maskedText: string;
  readonly placeholders: ReadonlyMap<string, string>;
}

const URL_OR_DEFANGED_REGEX =
  /(?:https?|hxxps?):\/\/[^\s<>"{}|\\^`]+|\bwww\.[^\s<>"{}|\\^`]+|\b(?:[a-z0-9-]{1,63}(?:\[\.\]|\(\.\)|\.))+[a-z]{2,15}(?:\/[^\s<>"{}|\\^`]*)?/gi;
const PHONE_REGEX =
  /(?:\+91[\s-]?\d{5}[\s-]?\d{5}|\+91[\s-]?\d{10}|\b0?[6-9]\d{4}[\s-]?\d{5}\b|\b1800[\s-]?\d{3,4}[\s-]?\d{3,4}\b)/gi;
const DIGIT_RUN_REGEX = /\b\d[\d,.:/-]*\d\b|\b\d+\b/g;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const BRAND_NAMES_SORTED = Array.from(
  new Set(BRANDS.flatMap((brand) => brand.names)),
).sort((a, b) => b.length - a.length);

const BRAND_REGEX = new RegExp(
  `(?<![a-z0-9])(?:${BRAND_NAMES_SORTED.map(escapeRegExp).join("|")})(?![a-z0-9])`,
  "gi",
);

const EXISTING_PLACEHOLDER_REGEX = /⟦P\d+⟧/g;

export function isAllowedTranslationLanguage(lang: string): lang is TranslationLanguage {
  return (TRANSLATION_LANGUAGES as readonly string[]).includes(lang);
}

/**
 * Replaces URLs, phone numbers, digit runs, and brand names with opaque `⟦Pn⟧` tokens
 * before sending English explanation text to translation.
 */
export function protectPlaceholders(text: string): PlaceholderProtection {
  const placeholders = new Map<string, string>();
  let counter = 0;

  const maskPattern = (input: string, regex: RegExp): string => {
    regex.lastIndex = 0;
    return input.replace(regex, (match, offset: number, full: string) => {
      // Avoid touching inside already-inserted ⟦Pn⟧ tokens.
      const before = full.slice(Math.max(0, offset - 3), offset);
      if (before.includes("⟦P")) {
        return match;
      }
      counter += 1;
      const token = `⟦P${counter}⟧`;
      placeholders.set(token, match);
      return token;
    });
  };

  let masked = maskPattern(text, URL_OR_DEFANGED_REGEX);
  masked = maskPattern(masked, PHONE_REGEX);
  masked = maskPattern(masked, DIGIT_RUN_REGEX);
  masked = maskPattern(masked, BRAND_REGEX);

  return { maskedText: masked, placeholders };
}

/**
 * Verifies every expected placeholder appears exactly once (with no extra placeholders)
 * and restores the original strings. Returns `null` if verification fails.
 */
export function restorePlaceholders(
  translatedMasked: string,
  placeholders: ReadonlyMap<string, string>,
): string | null {
  const seenCounts = new Map<string, number>();
  EXISTING_PLACEHOLDER_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null = EXISTING_PLACEHOLDER_REGEX.exec(translatedMasked);

  while (match !== null) {
    const token = match[0];
    if (!placeholders.has(token)) {
      return null;
    }
    seenCounts.set(token, (seenCounts.get(token) ?? 0) + 1);
    match = EXISTING_PLACEHOLDER_REGEX.exec(translatedMasked);
  }

  for (const token of placeholders.keys()) {
    if (seenCounts.get(token) !== 1) {
      return null;
    }
  }

  let restored = translatedMasked;
  for (const [token, original] of placeholders.entries()) {
    restored = restored.replace(token, () => original);
  }
  return restored;
}

export interface TranslateExplanationInput {
  readonly plainSummary: string;
  readonly evidenceWhys: readonly string[];
  readonly targetLang: SupportedRequestLanguage;
  readonly translateSlot: ProviderSlot<TranslatePort>;
}

export interface TranslateExplanationResult {
  readonly plainSummary: string;
  readonly evidenceWhys: readonly string[];
  readonly translated: boolean;
  readonly degraded: boolean;
}

async function translateSingleText(
  text: string,
  targetLang: TranslationLanguage,
  translator: TranslatePort,
): Promise<string | null> {
  if (text.trim().length === 0) return text;
  if (text.length > MAX_TRANSLATE_CHARS) return null;

  const { maskedText, placeholders } = protectPlaceholders(text);
  if (maskedText.length > MAX_TRANSLATE_CHARS) return null;

  const translatedMasked = await translator.translate(maskedText, targetLang);
  return restorePlaceholders(translatedMasked, placeholders);
}

/**
 * Translates ONLY dynamic English model explanations (never raw user input) with strict
 * placeholder verification and clean fallback to English on any mismatch or error.
 */
export async function translateExplanation(
  input: TranslateExplanationInput,
): Promise<TranslateExplanationResult> {
  const targetLang = input.targetLang;
  if (targetLang === "en" || !isAllowedTranslationLanguage(targetLang)) {
    return {
      plainSummary: input.plainSummary,
      evidenceWhys: input.evidenceWhys,
      translated: false,
      degraded: false,
    };
  }

  if (input.translateSlot.status !== "configured") {
    return {
      plainSummary: input.plainSummary,
      evidenceWhys: input.evidenceWhys,
      translated: false,
      degraded: true,
    };
  }

  try {
    const translator = input.translateSlot.provider;
    const [translatedSummary, ...translatedWhys] = await Promise.all([
      translateSingleText(input.plainSummary, targetLang, translator),
      ...input.evidenceWhys.map((why) => translateSingleText(why, targetLang, translator)),
    ]);

    if (translatedSummary === null || translatedWhys.some((item) => item === null)) {
      return {
        plainSummary: input.plainSummary,
        evidenceWhys: input.evidenceWhys,
        translated: false,
        degraded: true,
      };
    }

    return {
      plainSummary: translatedSummary,
      evidenceWhys: translatedWhys as string[],
      translated: true,
      degraded: false,
    };
  } catch {
    return {
      plainSummary: input.plainSummary,
      evidenceWhys: input.evidenceWhys,
      translated: false,
      degraded: true,
    };
  }
}
