import { normalizeText } from "../text/normalize";
import type { ModelEvidenceItem, ModelOpinion, NormalisedText } from "../types";
import { ModelOpinionSchema } from "./opinionSchema";

const CONTROL_AND_HTML_REGEX = /[\u0000-\u001f\u007f]|<[^>]*>/g;
const MARKDOWN_FORMAT_REGEX = /[`*_~#>]+/g;

const MODEL_URL_REGEX =
  /(?:https?|hxxps?|ftp):\/\/[^\s<>"{}|\\^`]+|\bwww\.[^\s<>"{}|\\^`]+|\b[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})+\/[^\s<>"{}|\\^`]*/gi;

const MODEL_PHONE_REGEX = /(?:\+?\d[\d\s-]{7,16}\d)/g;

function cleanControlAndMarkup(raw: string): string {
  return raw
    .replace(CONTROL_AND_HTML_REGEX, " ")
    .replace(MARKDOWN_FORMAT_REGEX, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripUnseenUrlsAndPhones(text: string, normalisedInputText: string): string {
  let cleaned = text.replace(MODEL_URL_REGEX, (match) => {
    const normMatch = normalizeText(match).text;
    if (normMatch.length > 0 && normalisedInputText.includes(normMatch)) {
      return match;
    }
    return "[link removed]";
  });

  cleaned = cleaned.replace(MODEL_PHONE_REGEX, (match) => {
    const digitsOnly = match.replace(/\D/g, "");
    if (digitsOnly.length < 7) {
      return match;
    }
    const normMatch = normalizeText(match).text;
    const normDigits = normalizeText(digitsOnly).text;
    if (
      (normMatch.length > 0 && normalisedInputText.includes(normMatch)) ||
      (normDigits.length > 0 && normalisedInputText.includes(normDigits))
    ) {
      return match;
    }
    return "[number removed]";
  });

  return cleaned.replace(/\s+/g, " ").trim();
}

const FORBIDDEN_CERTAINTY_REGEX =
  /(?:\b(?:is|are)\s+safe\b|\bguaranteed\b|100%|\bdefinitely\s+a\s+scam\b|\bcertainly\s+legitimate\b)/i;

function hasForbiddenCertaintyClaim(text: string): boolean {
  const masked = text
    .replace(/Google Safe Browsing/gi, "__PRODUCT_GSB__")
    .replace(/Safe Browsing/gi, "__PRODUCT_SB__")
    .replace(/not a guarantee/gi, "__DISCLAIMER_NAG__");
  return FORBIDDEN_CERTAINTY_REGEX.test(masked);
}

function sanitizeModelText(raw: string, normalisedInputText: string, maxLength: number): string {
  const stripped = cleanControlAndMarkup(raw);
  if (hasForbiddenCertaintyClaim(stripped)) {
    return "";
  }
  const filtered = stripUnseenUrlsAndPhones(stripped, normalisedInputText);
  return filtered.slice(0, maxLength).trim();
}

/**
 * Validates and sanitises untrusted LLM JSON output against the original normalised input.
 * Returns `null` if the payload is malformed, contains extra fields, or becomes empty after sanitization.
 */
export function sanitizeModelOpinion(
  raw: unknown,
  normalisedInput: NormalisedText,
): ModelOpinion | null {
  const parsed = ModelOpinionSchema.safeParse(raw);
  if (!parsed.success) {
    return null;
  }

  const data = parsed.data;
  const plainSummary = sanitizeModelText(data.plainSummary, normalisedInput.text, 600);
  if (plainSummary.length === 0) {
    return null;
  }

  const evidence: ModelEvidenceItem[] = [];
  for (const item of data.evidence) {
    const cleanQuote = cleanControlAndMarkup(item.quote).slice(0, 200);
    const normQuote = normalizeText(cleanQuote).text;
    // Drop hallucinated quotes that do not actually occur in the normalised input.
    if (normQuote.length === 0 || !normalisedInput.text.includes(normQuote)) {
      continue;
    }

    const cleanWhy = sanitizeModelText(item.why, normalisedInput.text, 300);
    if (cleanWhy.length === 0) {
      continue;
    }

    evidence.push({ quote: cleanQuote, why: cleanWhy });
  }

  const missingInfo: string[] = [];
  for (const info of data.missingInfo) {
    const cleanInfo = sanitizeModelText(info, normalisedInput.text, 150);
    if (cleanInfo.length > 0) {
      missingInfo.push(cleanInfo);
    }
  }

  return {
    scamType: data.scamType,
    suggestedLevel: data.suggestedLevel,
    confidence: data.confidence,
    tactics: [...new Set(data.tactics)],
    evidence,
    plainSummary,
    missingInfo,
  };
}
