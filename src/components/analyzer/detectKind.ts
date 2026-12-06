import type { InputKind } from "@/core/types";

const EMAIL_HEADER_LINE =
  /^(from|return-path|authentication-results|reply-to|received-spf|dkim-signature|subject|to|delivered-to):/im;

const EXPLICIT_SCHEME_ONLY = /^(https?:\/\/|upi:\/\/)\S+$/i;
const BARE_URL_ONLY =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9-]{2,})+(?::\d{2,5})?(?:[/?#]\S*)?$/i;

export function detectKind(rawText: string): InputKind {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return "message";
  }

  if (EMAIL_HEADER_LINE.test(trimmed)) {
    const headerCount = trimmed
      .split(/\r?\n/)
      .slice(0, 12)
      .filter((line) => EMAIL_HEADER_LINE.test(line)).length;
    if (headerCount >= 2 || /^(from|authentication-results|return-path):/im.test(trimmed)) {
      return "email";
    }
  }

  const unwrapped = trimmed.replace(/^<|>$/g, "");
  if (!/\s/.test(unwrapped)) {
    if (EXPLICIT_SCHEME_ONLY.test(unwrapped) || BARE_URL_ONLY.test(unwrapped)) {
      return "url";
    }
  }

  return "message";
}
