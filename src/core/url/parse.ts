import { parse as parseDomain } from "tldts";
import type { ParsedUrlResult } from "../types";

const DEFANGED_PROTOCOL_REGEX = /^hxxp(s?):\/\//i;
const SPECIAL_SCHEME_REGEX = /^(javascript|data|tel|upi):/i;

/**
 * Refangs common user-pasted URL obfuscations (`hxxp://`, `[.]`, `(.)`).
 */
export function refangUrlInput(raw: string): string {
  return raw
    .trim()
    .replace(DEFANGED_PROTOCOL_REGEX, "http$1://")
    .replace(/\[\.\]/g, ".")
    .replace(/\(\.\)/g, ".");
}

/**
 * Converts a URL into a non-clickable defanged representation for display and reports.
 */
export function defangUrl(rawUrl: string): string {
  const refanged = refangUrlInput(rawUrl);
  const schemeMatch = SPECIAL_SCHEME_REGEX.exec(refanged);
  if (schemeMatch !== null) {
    const scheme = schemeMatch[1]?.toLowerCase() ?? "uri";
    return `${scheme}[scheme]:${refanged.slice(schemeMatch[0].length)}`;
  }

  const withProto = /^https?:\/\//i.test(refanged) ? refanged : `https://${refanged}`;
  try {
    const url = new URL(withProto);
    const proto = url.protocol === "http:" ? "hxxp://" : "hxxps://";
    const defangedHost = url.hostname.replace(/\./g, "[.]");
    const portPart = url.port ? `:${url.port}` : "";
    const pathPart = `${url.pathname}${url.search}${url.hash}`;
    return `${proto}${defangedHost}${portPart}${pathPart}`;
  } catch {
    return refanged.replace(/^http(s?):\/\//i, "hxxp$1://").replace(/\./g, "[.]");
  }
}

/**
 * Parses a URL using `tldts` (Public Suffix List) without relying on substring domain checks.
 */
export function parseUrl(raw: string): ParsedUrlResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, original: raw, reason: "Empty URL" };
  }

  const refanged = refangUrlInput(trimmed);
  const specialMatch = SPECIAL_SCHEME_REGEX.exec(refanged);

  if (specialMatch !== null) {
    const scheme = `${(specialMatch[1] ?? "").toLowerCase()}:`;
    return {
      ok: true,
      original: raw,
      normalizedUrl: refanged,
      defangedUrl: defangUrl(refanged),
      protocol: scheme,
      hostname: "",
      port: "",
      pathname: refanged.slice(specialMatch[0].length),
      registrableDomain: null,
      subdomain: "",
      publicSuffix: null,
      isIp: false,
      hasUserInfo: false,
      isPunycode: false,
    };
  }

  const candidate = /^https?:\/\//i.test(refanged) ? refanged : `https://${refanged}`;

  let parsedNodeUrl: URL;
  try {
    parsedNodeUrl = new URL(candidate);
  } catch {
    return { ok: false, original: raw, reason: "Malformed URL syntax" };
  }

  if (parsedNodeUrl.hostname.length === 0) {
    return { ok: false, original: raw, reason: "Missing hostname" };
  }

  const tldInfo = parseDomain(parsedNodeUrl.hostname, { allowPrivateDomains: false });
  const hostname = parsedNodeUrl.hostname.toLowerCase();
  const labels = hostname.split(".");
  const isPunycode =
    labels.some((label) => label.startsWith("xn--")) || /[^\x00-\x7f]/.test(hostname);

  return {
    ok: true,
    original: raw,
    normalizedUrl: parsedNodeUrl.toString(),
    defangedUrl: defangUrl(parsedNodeUrl.toString()),
    protocol: parsedNodeUrl.protocol.toLowerCase(),
    hostname,
    port: parsedNodeUrl.port,
    pathname: parsedNodeUrl.pathname,
    registrableDomain: tldInfo.domain ?? null,
    subdomain: tldInfo.subdomain ?? "",
    publicSuffix: tldInfo.publicSuffix ?? null,
    isIp: tldInfo.isIp === true,
    hasUserInfo: parsedNodeUrl.username.length > 0 || parsedNodeUrl.password.length > 0,
    isPunycode,
  };
}
