import type { Finding, ParsedUrlResult, Span } from "../types";
import { checkBrandLookalikes, damerauLevenshtein, isOfficialBrandHostname } from "./brandChecks";
import { SHORTENER_DOMAINS } from "./data/shorteners";

export { damerauLevenshtein, isOfficialBrandHostname };

const SUSPICIOUS_TLDS: ReadonlySet<string> = new Set([
  "xyz",
  "top",
  "click",
  "gq",
  "tk",
  "ml",
  "cf",
  "ga",
  "zip",
  "mov",
  "loan",
  "work",
  "cam",
  "cfd",
  "sbs",
]);

const RISKY_EXTENSION_REGEX = /\.(?:apk|exe|bat|cmd|msi|scr|vbs|ps1)(?:$|[?#])/i;
const DOUBLE_EXTENSION_REGEX = /\.(?:pdf|doc|docx|xls|xlsx|jpg|png|txt)\.[a-z0-9]{2,5}(?:$|[?#])/i;

function getDomainPrimaryLabel(
  registrableDomain: string | null,
  publicSuffix: string | null,
): string {
  if (!registrableDomain) return "";
  if (publicSuffix && registrableDomain.endsWith(`.${publicSuffix}`)) {
    return registrableDomain.slice(0, -(publicSuffix.length + 1));
  }
  return registrableDomain.split(".")[0] ?? "";
}

function checkRiskyScheme(
  parsed: Extract<ParsedUrlResult, { ok: true }>,
  spans: readonly Span[],
): Finding[] {
  const { protocol, pathname } = parsed;
  if (protocol === "javascript:" || protocol === "data:") {
    return [
      {
        ruleId: "URL-RISKY-SCHEME",
        family: "URL",
        weight: 30,
        label: "Executable or embedded data link",
        why: `This link uses a ${protocol} scheme that can run scripts or hide content instead of opening a standard web page.`,
        spans,
      },
    ];
  }

  if (protocol === "upi:") {
    const lowerPath = pathname.toLowerCase();
    const hasPayParams =
      lowerPath.startsWith("//pay") || lowerPath.includes("pa=") || lowerPath.includes("am=");
    if (hasPayParams) {
      return [
        {
          ruleId: "URL-RISKY-SCHEME",
          family: "URL",
          weight: 20,
          label: "Direct UPI payment deep link",
          why: "This link opens a UPI payment request directly. Approving a UPI prompt sends money out of your account.",
          spans,
        },
      ];
    }
  }

  if (protocol === "tel:") {
    return [
      {
        ruleId: "URL-RISKY-SCHEME",
        family: "URL",
        weight: 10,
        label: "Click-to-call phone link",
        why: "This link triggers a phone call directly. Check the number against an official website before calling.",
        spans,
      },
    ];
  }

  return [];
}

/**
 * Evaluates structural, brand-impersonation, and payload heuristics for a parsed URL.
 */
export function checkParsedUrl(parsed: ParsedUrlResult, span: Span): Finding[] {
  if (!parsed.ok) {
    return [];
  }

  const spans = [span];

  if (
    parsed.protocol === "javascript:" ||
    parsed.protocol === "data:" ||
    parsed.protocol === "upi:" ||
    parsed.protocol === "tel:"
  ) {
    return checkRiskyScheme(parsed, spans);
  }

  const findings: Finding[] = [];
  const officialBrandId = isOfficialBrandHostname(parsed.hostname);
  const primaryLabel = getDomainPrimaryLabel(parsed.registrableDomain, parsed.publicSuffix);
  const subdomainLabels = parsed.subdomain
    ? parsed.subdomain.toLowerCase().split(".").filter(Boolean)
    : [];

  if (parsed.hasUserInfo) {
    findings.push({
      ruleId: "URL-USERINFO-TRICK",
      family: "URL",
      weight: 30,
      label: "Misleading username before '@' in link",
      why: "This link puts another name before an '@' sign to make the destination look familiar, while actually taking you to the domain after '@'.",
      spans,
    });
  }

  if (parsed.isIp) {
    findings.push({
      ruleId: "URL-IP-HOST",
      family: "URL",
      weight: 25,
      label: "Raw IP address used instead of a domain",
      why: "Legitimate banks and services rarely ask users to log in through a bare numeric IP address.",
      spans,
    });
  }

  if (parsed.port !== "" && parsed.port !== "80" && parsed.port !== "443") {
    findings.push({
      ruleId: "URL-NONSTANDARD-PORT",
      family: "URL",
      weight: 15,
      label: "Unusual port number in link",
      why: `This link connects to non-standard port ${parsed.port}, which is uncommon for official public portals.`,
      spans,
    });
  }

  if (parsed.hostname.split(".").length >= 5) {
    findings.push({
      ruleId: "URL-TOO-MANY-LABELS",
      family: "URL",
      weight: 10,
      label: "Deeply nested subdomain structure",
      why: "The web address has many dot-separated levels, a common technique to hide the true domain name.",
      spans,
    });
  }

  if (parsed.hostname.length > 50) {
    findings.push({
      ruleId: "URL-LONG-HOST",
      family: "URL",
      weight: 10,
      label: "Unusually long website hostname",
      why: "The domain part of this link is unusually long, which can obscure the real website owner.",
      spans,
    });
  }

  if (parsed.registrableDomain && SHORTENER_DOMAINS.has(parsed.registrableDomain)) {
    findings.push({
      ruleId: "URL-SHORTENER",
      family: "URL",
      weight: 8,
      label: "Shortened link with hidden destination",
      why: "This shortened link hides the real destination website until you open it.",
      spans,
    });
  }

  if (parsed.publicSuffix && SUSPICIOUS_TLDS.has(parsed.publicSuffix.toLowerCase())) {
    findings.push({
      ruleId: "URL-SUSPICIOUS-TLD",
      family: "URL",
      weight: 6,
      label: "Low-cost top-level domain",
      why: `This link ends in .${parsed.publicSuffix}, which is frequently used in throwaway phishing campaigns, though legitimate sites can also use it.`,
      spans,
    });
  }

  if (RISKY_EXTENSION_REGEX.test(parsed.pathname) || DOUBLE_EXTENSION_REGEX.test(parsed.pathname)) {
    findings.push({
      ruleId: "URL-RISKY-PAYLOAD",
      family: "URL",
      weight: 30,
      label: "Link points to an installable or executable file",
      why: "Downloading and opening app packages (.apk) or executables from a link can let attackers control your device.",
      spans,
    });
  }

  if (!officialBrandId) {
    findings.push(...checkBrandLookalikes(parsed, primaryLabel, subdomainLabels, spans));
  } else if (findings.length === 0) {
    findings.push({
      ruleId: "URL-OFFICIAL-BRAND-DOMAIN",
      family: "NEG",
      weight: -5,
      label: "Domain matches reference brand domain",
      why: "This link uses a domain on our reference list, though links alone do not confirm legitimacy.",
      spans,
    });
  }

  return findings;
}
