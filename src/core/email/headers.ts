export type AuthResult =
  "pass" | "fail" | "softfail" | "temperror" | "permerror" | "none" | "unknown";

export interface ParsedEmailAddress {
  readonly displayName: string;
  readonly address: string;
  readonly domain: string;
}

export interface ParsedEmailHeaders {
  readonly hasHeaders: boolean;
  readonly truncated: boolean;
  readonly from: ParsedEmailAddress | null;
  readonly replyTo: ParsedEmailAddress | null;
  readonly returnPath: ParsedEmailAddress | null;
  readonly messageId: string | null;
  readonly authenticationResultsRaw: string | null;
  readonly spf: AuthResult;
  readonly dkim: AuthResult;
  readonly dmarc: AuthResult;
}

const MAX_HEADER_BYTES = 32_768;
const MAX_HEADER_LINES = 500;

const HEADER_LINE_REGEX = /^([A-Za-z][A-Za-z0-9-]{0,60}):\s*(.*)$/;
const ANGLE_ADDR_REGEX = /^(?:"?([^"]*?)"?\s*)?<([^<>\s@]+@[^<>\s@]+\.[^<>\s@]+)>/;
const BARE_ADDR_REGEX = /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,15})\b/;

const AUTH_RESULTS_VALUES: ReadonlySet<AuthResult> = new Set([
  "pass",
  "fail",
  "softfail",
  "temperror",
  "permerror",
  "none",
  "unknown",
]);

function normalizeAuthResult(raw: string | undefined): AuthResult {
  if (!raw) return "unknown";
  const lower = raw.toLowerCase() as AuthResult;
  return AUTH_RESULTS_VALUES.has(lower) ? lower : "unknown";
}

function parseAddressField(raw: string | undefined): ParsedEmailAddress | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;

  const angleMatch = ANGLE_ADDR_REGEX.exec(trimmed);
  if (angleMatch) {
    const address = (angleMatch[2] ?? "").trim().toLowerCase();
    const atIndex = address.lastIndexOf("@");
    if (atIndex <= 0) return null;
    const displayName = (angleMatch[1] ?? "").trim();
    return {
      displayName,
      address,
      domain: address.slice(atIndex + 1),
    };
  }

  const bareMatch = BARE_ADDR_REGEX.exec(trimmed);
  if (bareMatch) {
    const address = (bareMatch[1] ?? "").toLowerCase();
    const atIndex = address.lastIndexOf("@");
    if (atIndex <= 0) return null;
    return {
      displayName: "",
      address,
      domain: address.slice(atIndex + 1),
    };
  }

  return null;
}

const AUTH_MECHANISM_REGEXES = {
  spf: /\bspf=(pass|fail|softfail|temperror|permerror|none)\b/i,
  dkim: /\bdkim=(pass|fail|softfail|temperror|permerror|none)\b/i,
  dmarc: /\bdmarc=(pass|fail|softfail|temperror|permerror|none)\b/i,
} as const;

function extractAuthMechanism(
  authResults: string,
  mechanism: "spf" | "dkim" | "dmarc",
): AuthResult {
  const match = AUTH_MECHANISM_REGEXES[mechanism].exec(authResults);
  return normalizeAuthResult(match?.[1]);
}

/**
 * Unfolds and parses pasted RFC 5322 email header blocks defensively with size caps.
 * Never throws on malformed text; missing fields default to `null` or `"unknown"`.
 */
export function parseEmailHeaders(rawText: string): ParsedEmailHeaders {
  const truncated = rawText.length > MAX_HEADER_BYTES;
  const bounded = truncated ? rawText.slice(0, MAX_HEADER_BYTES) : rawText;

  // Header block ends at first blank line if body is also pasted; otherwise inspect lines up to cap.
  const rawLines = bounded.split(/\r?\n/).slice(0, MAX_HEADER_LINES);
  const unfolded: string[] = [];

  for (const line of rawLines) {
    if (line.trim() === "") {
      if (unfolded.length > 0) {
        break;
      }
      continue;
    }

    if ((line.startsWith(" ") || line.startsWith("\t")) && unfolded.length > 0) {
      const prev = unfolded[unfolded.length - 1] ?? "";
      unfolded[unfolded.length - 1] = `${prev} ${line.trim()}`;
    } else {
      unfolded.push(line);
    }
  }

  const headers = new Map<string, string[]>();
  for (const line of unfolded) {
    const match = HEADER_LINE_REGEX.exec(line);
    if (!match) continue;
    const key = (match[1] ?? "").toLowerCase();
    const value = (match[2] ?? "").trim();
    const list = headers.get(key) ?? [];
    list.push(value);
    headers.set(key, list);
  }

  const from = parseAddressField(headers.get("from")?.[0]);
  const replyTo = parseAddressField(headers.get("reply-to")?.[0]);
  const returnPath = parseAddressField(headers.get("return-path")?.[0]);
  const messageId = headers.get("message-id")?.[0] ?? null;

  const authResultsList = headers.get("authentication-results") ?? [];
  const receivedSpf = headers.get("received-spf")?.join(" ") ?? "";
  const authenticationResultsRaw = authResultsList.length > 0 ? authResultsList.join(" ; ") : null;

  let spf: AuthResult = "unknown";
  let dkim: AuthResult = "unknown";
  let dmarc: AuthResult = "unknown";

  if (authenticationResultsRaw) {
    spf = extractAuthMechanism(authenticationResultsRaw, "spf");
    dkim = extractAuthMechanism(authenticationResultsRaw, "dkim");
    dmarc = extractAuthMechanism(authenticationResultsRaw, "dmarc");
  }

  if (spf === "unknown" && receivedSpf.length > 0) {
    const spfWord = /^\s*(pass|fail|softfail|temperror|permerror|none)\b/i.exec(receivedSpf);
    spf = normalizeAuthResult(spfWord?.[1]);
  }

  const hasHeaders =
    from !== null ||
    replyTo !== null ||
    returnPath !== null ||
    messageId !== null ||
    authenticationResultsRaw !== null;

  return {
    hasHeaders,
    truncated,
    from,
    replyTo,
    returnPath,
    messageId,
    authenticationResultsRaw,
    spf,
    dkim,
    dmarc,
  };
}
