import { BRANDS } from "../url/data/brands";
import type {
  ExtractedBrandMention,
  ExtractedEntities,
  ExtractedItem,
  NormalisedText,
  Span,
} from "../types";
import { mapSpanToOriginal } from "./normalize";

const TRAILING_PUNCTUATION = /[.,;:!?)}\]"']+$/;

const UPI_DEEP_LINK_REGEX = /\bupi:\/\/[^\s<>"{}|\\^`]+/gi;

const RISKY_SCHEME_URI_REGEX = /\b(?:javascript|data):[^\s<>"{}|\\^`]+|\btel:\+?[0-9-]{4,20}/gi;

// Matches standard URLs, defanged hxxp/[.] forms, www. links, and bare domains with a path.
const URL_REGEX =
  /(?:https?|hxxps?):\/\/[^\s<>"{}|\\^`]+|www\.[^\s<>"{}|\\^`]+|\b(?:[a-z0-9-]{1,63}(?:\[\.\]|\(\.\)|\.))+[a-z]{2,15}\/[^\s<>"{}|\\^`]*/gi;

const EMAIL_REGEX = /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,15}\b/gi;

// Indian mobile (+91 / 0 / 6-9 start) and 1800 toll-free numbers.
const PHONE_REGEX =
  /(?:\+91[\s-]?\d{5}[\s-]?\d{5}|\+91[\s-]?\d{10}|(?<![a-z0-9])0?[6-9]\d{4}[\s-]?\d{5}(?!\d)|(?<![a-z0-9])1800[\s-]?\d{3,4}[\s-]?\d{3,4}(?!\d))/gi;

// UPI ID: local@handle where handle has no dot (distinguishes from email addresses).
const UPI_ID_REGEX = /\b[a-z0-9._-]{2,64}@[a-z0-9]{2,30}\b/gi;

// Indian currency amounts (₹, Rs, Rs., INR).
const AMOUNT_REGEX =
  /(?:₹|rs\.?|inr)\s*\d[\d,]*(?:\.\d{1,2})?(?:\s*(?:lakh|lakhs|lac|crore|cr|k))?\b|\b\d[\d,]*(?:\.\d{1,2})?\s*(?:rupees|inr)\b/gi;

interface CompiledBrandPattern {
  readonly brandId: string;
  readonly name: string;
  readonly regex: RegExp;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const BRAND_PATTERNS: readonly CompiledBrandPattern[] = BRANDS.flatMap((brand) =>
  brand.names.map((name) => ({
    brandId: brand.id,
    name,
    regex: new RegExp(`(?<![a-z0-9])${escapeRegExp(name.toLowerCase())}(?![a-z0-9])`, "g"),
  })),
);

function trimTrailingPunctuation(raw: string): string {
  return raw.replace(TRAILING_PUNCTUATION, "");
}

function overlapsAny(span: Span, existing: readonly Span[]): boolean {
  return existing.some((other) => span.start < other.end && span.end > other.start);
}

function collectMatches(
  normalised: NormalisedText,
  regex: RegExp,
  trimPunctuation: boolean,
): ExtractedItem[] {
  regex.lastIndex = 0;
  const items: ExtractedItem[] = [];
  let match: RegExpExecArray | null = regex.exec(normalised.text);

  while (match !== null) {
    const rawValue = match[0];
    const cleanValue = trimPunctuation ? trimTrailingPunctuation(rawValue) : rawValue;
    if (cleanValue.length > 0) {
      const start = match.index;
      const end = start + cleanValue.length;
      items.push({
        value: cleanValue,
        span: mapSpanToOriginal(normalised, start, end),
      });
    }
    match = regex.exec(normalised.text);
  }

  return items;
}

/**
 * Extracts URLs, UPI deep links, risky scheme URIs, emails, phone numbers, UPI IDs,
 * currency amounts, and brand mentions from normalised text, mapping all spans back to the original string.
 */
export function extractEntities(
  normalised: NormalisedText,
  originalText: string,
  maxUrls: number,
): ExtractedEntities {
  const upiLinks = collectMatches(normalised, UPI_DEEP_LINK_REGEX, true);
  const schemeUris = collectMatches(normalised, RISKY_SCHEME_URI_REGEX, true);
  const allUrls = collectMatches(normalised, URL_REGEX, true);
  const totalUrlsFound = allUrls.length;
  const urlsTruncated = totalUrlsFound > maxUrls;
  const urls = allUrls.slice(0, Math.max(0, maxUrls));

  const emails = collectMatches(normalised, EMAIL_REGEX, false);
  const emailSpans = emails.map((e) => e.span);
  const upiLinkSpans = upiLinks.map((u) => u.span);

  // Exclude UPI IDs that overlap an email address or a upi:// deep link.
  const upiIds = collectMatches(normalised, UPI_ID_REGEX, false).filter(
    (item) => !overlapsAny(item.span, [...emailSpans, ...upiLinkSpans]),
  );

  const phones = collectMatches(normalised, PHONE_REGEX, false).map((item) => ({
    value: originalText.slice(item.span.start, item.span.end),
    span: item.span,
  }));

  const amounts = collectMatches(normalised, AMOUNT_REGEX, false).map((item) => ({
    value: originalText.slice(item.span.start, item.span.end),
    span: item.span,
  }));

  const brandMentions: ExtractedBrandMention[] = [];
  for (const bp of BRAND_PATTERNS) {
    bp.regex.lastIndex = 0;
    let match: RegExpExecArray | null = bp.regex.exec(normalised.text);
    while (match !== null) {
      const span = mapSpanToOriginal(normalised, match.index, match.index + match[0].length);
      brandMentions.push({
        brandId: bp.brandId,
        matchedName: bp.name,
        span,
      });
      match = bp.regex.exec(normalised.text);
    }
  }

  brandMentions.sort((a, b) => a.span.start - b.span.start || a.brandId.localeCompare(b.brandId));

  return {
    urls,
    totalUrlsFound,
    urlsTruncated,
    upiLinks,
    schemeUris,
    emails,
    phones,
    upiIds,
    amounts,
    brandMentions,
  };
}
