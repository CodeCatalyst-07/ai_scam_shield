import { z } from "zod";
import { InputKindSchema, type AnalysisInput } from "./types";

export interface InputLimits {
  readonly maxChars: number;
  readonly maxUrls: number;
}

export type InputValidationErrorCode = "empty" | "too_long" | "too_many_urls" | "invalid";

export type ValidateInputResult =
  | { readonly ok: true; readonly value: AnalysisInput }
  | {
      readonly ok: false;
      readonly error: { readonly code: InputValidationErrorCode; readonly message: string };
    };

const AnalysisInputSchema = z.object({
  kind: InputKindSchema,
  text: z.string(),
  senderHint: z.string().optional(),
});

// Linear non-backtracking matcher for URL counting during input validation.
const VALIDATE_URL_PATTERN =
  /(?:https?|hxxps?):\/\/[^\s<>"{}|\\^`]+|www\.[^\s<>"{}|\\^`]+|\b(?:[a-z0-9-]{1,63}(?:\[\.\]|\(\.\)|\.))+[a-z]{2,15}\/[^\s<>"{}|\\^`]*/gi;

/**
 * Validates raw analysis input without destructively trimming `text`.
 */
export function validateInput(raw: unknown, limits: InputLimits): ValidateInputResult {
  const parsed = AnalysisInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "invalid", message: "Please provide a valid input type and text." },
    };
  }

  const { kind, text, senderHint } = parsed.data;
  if (text.trim().length === 0) {
    return {
      ok: false,
      error: { code: "empty", message: "Please paste a message, link, or email to inspect." },
    };
  }

  if (text.length > limits.maxChars) {
    return {
      ok: false,
      error: {
        code: "too_long",
        message: `Input exceeds the maximum length of ${limits.maxChars} characters.`,
      },
    };
  }

  const urlMatches = text.match(VALIDATE_URL_PATTERN) ?? [];
  if (urlMatches.length > limits.maxUrls) {
    return {
      ok: false,
      error: {
        code: "too_many_urls",
        message: `Input contains ${urlMatches.length} links, exceeding the limit of ${limits.maxUrls}.`,
      },
    };
  }

  const value: AnalysisInput =
    senderHint !== undefined && senderHint.trim().length > 0
      ? { kind, text, senderHint: senderHint.trim() }
      : { kind, text };

  return { ok: true, value };
}
