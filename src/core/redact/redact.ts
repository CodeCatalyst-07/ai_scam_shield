import type { Span } from "../types";
import { isLuhnValid } from "./luhn";

export type RedactedKind =
  | "PHONE"
  | "OTP"
  | "AADHAAR"
  | "PAN"
  | "CARD"
  | "ACCOUNT"
  | "EMAIL_USER"
  | "UPI_USER";

export interface RedactedToken {
  readonly token: string;
  readonly kind: RedactedKind;
}

export interface RedactionResult {
  readonly redactedText: string;
  readonly tokens: readonly RedactedToken[];
}

interface PendingReplacement {
  readonly start: number;
  readonly end: number;
  readonly kind: RedactedKind;
}

const EXISTING_TOKEN_REGEX = /\[(?:PHONE|OTP|AADHAAR|PAN|CARD|ACCOUNT|EMAIL_USER|UPI_USER)_\d+\]/g;
const URL_SPAN_REGEX =
  /(?:https?|hxxps?):\/\/[^\s<>"{}|\\^`]+|www\.[^\s<>"{}|\\^`]+|\b(?:[a-z0-9-]{1,63}(?:\[\.\]|\(\.\)|\.))+[a-z]{2,15}\/[^\s<>"{}|\\^`]*/gi;

const PAN_REGEX = /\b[A-Z]{5}\d{4}[A-Z]\b/gi;
const OTP_AFTER_KEYWORD_REGEX = /\b(?:otp|pin|code|passcode|ओटीपी)[^\d\n]{0,20}?(\d{4,8})\b/gi;
const OTP_BEFORE_KEYWORD_REGEX = /\b(\d{4,8})\b(?=[^\n]{0,25}(?:is your otp|otp for|ओटीपी))/gi;
const CARD_CANDIDATE_REGEX = /\b(?:\d[\s-]?){12,18}\d\b/g;
const AADHAAR_REGEX = /(?<!\+)\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const PHONE_REGEX =
  /(?:\+91[\s-]?\d{5}[\s-]?\d{5}|\+91[\s-]?\d{10}|(?<![a-z0-9])0?[6-9]\d{4}[\s-]?\d{5}(?!\d)|(?<![a-z0-9])1800[\s-]?\d{3,4}[\s-]?\d{3,4}(?!\d))/gi;
const ACCOUNT_DIGITS_REGEX = /\b\d{9,18}\b|\d{10,}/g;
const EMAIL_LOCAL_REGEX = /(?<![[\w.])([a-z0-9._%+-]{1,64})@([a-z0-9.-]+\.[a-z]{2,15})\b/gi;
const UPI_LOCAL_REGEX = /(?<![[\w.])([a-z0-9._-]{2,64})@([a-z0-9]{2,30})\b/gi;

function overlapsAny(span: Span, spans: readonly Span[]): boolean {
  return spans.some((other) => span.start < other.end && span.end > other.start);
}

function collectSpans(text: string, regex: RegExp): Span[] {
  regex.lastIndex = 0;
  const spans: Span[] = [];
  let match: RegExpExecArray | null = regex.exec(text);
  while (match !== null) {
    spans.push({ start: match.index, end: match.index + match[0].length });
    match = regex.exec(text);
  }
  return spans;
}

function tryAdd(
  replacements: PendingReplacement[],
  protectedSpans: readonly Span[],
  start: number,
  end: number,
  kind: RedactedKind,
): void {
  if (start >= end) return;
  const span = { start, end };
  if (overlapsAny(span, protectedSpans)) return;
  if (replacements.some((r) => span.start < r.end && span.end > r.start)) return;
  replacements.push({ start, end, kind });
}

/**
 * Redacts sensitive personal identifiers while preserving URLs and brand words.
 * Never returns raw original values so callers cannot leak PII by mistake.
 */
export function redact(text: string): RedactionResult {
  if (text.length === 0) {
    return { redactedText: "", tokens: [] };
  }

  const existingTokenSpans = collectSpans(text, EXISTING_TOKEN_REGEX);
  const urlSpans = collectSpans(text, URL_SPAN_REGEX);
  const replacements: PendingReplacement[] = [];

  // 1. PAN identifiers.
  PAN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null = PAN_REGEX.exec(text);
  while (match !== null) {
    tryAdd(replacements, existingTokenSpans, match.index, match.index + match[0].length, "PAN");
    match = PAN_REGEX.exec(text);
  }

  // 2. OTP digit runs near OTP/PIN/code keywords.
  for (const otpRegex of [OTP_AFTER_KEYWORD_REGEX, OTP_BEFORE_KEYWORD_REGEX]) {
    otpRegex.lastIndex = 0;
    match = otpRegex.exec(text);
    while (match !== null) {
      const captured = match[1];
      if (captured) {
        const capOffset = match[0].lastIndexOf(captured);
        const start = match.index + capOffset;
        tryAdd(replacements, existingTokenSpans, start, start + captured.length, "OTP");
      }
      match = otpRegex.exec(text);
    }
  }

  // 3. Luhn-valid payment card numbers.
  CARD_CANDIDATE_REGEX.lastIndex = 0;
  match = CARD_CANDIDATE_REGEX.exec(text);
  while (match !== null) {
    const rawCandidate = match[0].trim();
    const trimmedOffset = match[0].indexOf(rawCandidate);
    if (isLuhnValid(rawCandidate)) {
      const start = match.index + trimmedOffset;
      tryAdd(replacements, existingTokenSpans, start, start + rawCandidate.length, "CARD");
    }
    match = CARD_CANDIDATE_REGEX.exec(text);
  }

  // 4. Aadhaar-style 12-digit numbers (excluding URLs so host/path IDs are only caught by account/10+ check if needed).
  AADHAAR_REGEX.lastIndex = 0;
  match = AADHAAR_REGEX.exec(text);
  while (match !== null) {
    tryAdd(
      replacements,
      [...existingTokenSpans, ...urlSpans],
      match.index,
      match.index + match[0].length,
      "AADHAAR",
    );
    match = AADHAAR_REGEX.exec(text);
  }

  // 5. Indian phone numbers (skip inside URLs).
  PHONE_REGEX.lastIndex = 0;
  match = PHONE_REGEX.exec(text);
  while (match !== null) {
    tryAdd(
      replacements,
      [...existingTokenSpans, ...urlSpans],
      match.index,
      match.index + match[0].length,
      "PHONE",
    );
    match = PHONE_REGEX.exec(text);
  }

  // 6. Remaining 9-18 digit account numbers and any 10+ consecutive digit runs.
  ACCOUNT_DIGITS_REGEX.lastIndex = 0;
  match = ACCOUNT_DIGITS_REGEX.exec(text);
  while (match !== null) {
    tryAdd(
      replacements,
      existingTokenSpans,
      match.index,
      match.index + match[0].length,
      "ACCOUNT",
    );
    match = ACCOUNT_DIGITS_REGEX.exec(text);
  }

  // 7. Email local parts (skip inside URLs and existing tokens).
  EMAIL_LOCAL_REGEX.lastIndex = 0;
  match = EMAIL_LOCAL_REGEX.exec(text);
  while (match !== null) {
    const localPart = match[1];
    if (localPart) {
      tryAdd(
        replacements,
        [...existingTokenSpans, ...urlSpans],
        match.index,
        match.index + localPart.length,
        "EMAIL_USER",
      );
    }
    match = EMAIL_LOCAL_REGEX.exec(text);
  }

  // 8. UPI ID local parts (skip inside URLs, emails, and existing tokens).
  UPI_LOCAL_REGEX.lastIndex = 0;
  match = UPI_LOCAL_REGEX.exec(text);
  while (match !== null) {
    const localPart = match[1];
    if (localPart) {
      tryAdd(
        replacements,
        [...existingTokenSpans, ...urlSpans],
        match.index,
        match.index + localPart.length,
        "UPI_USER",
      );
    }
    match = UPI_LOCAL_REGEX.exec(text);
  }

  if (replacements.length === 0) {
    return { redactedText: text, tokens: [] };
  }

  replacements.sort((a, b) => a.start - b.start);

  const counters = new Map<RedactedKind, number>();
  const tokens: RedactedToken[] = [];
  const parts: string[] = [];
  let cursor = 0;

  for (const item of replacements) {
    if (item.start < cursor) continue;
    parts.push(text.slice(cursor, item.start));

    const nextCount = (counters.get(item.kind) ?? 0) + 1;
    counters.set(item.kind, nextCount);
    const token = `[${item.kind}_${nextCount}]`;

    parts.push(token);
    tokens.push({ token, kind: item.kind });
    cursor = item.end;
  }

  parts.push(text.slice(cursor));

  return {
    redactedText: parts.join(""),
    tokens,
  };
}
