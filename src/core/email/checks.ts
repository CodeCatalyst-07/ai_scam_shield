import { getDomain } from "tldts";
import type { Finding, Span } from "../types";
import { BRANDS } from "../url/data/brands";
import type { AuthResult, ParsedEmailHeaders } from "./headers";

const FREE_MAIL_DOMAINS: ReadonlySet<string> = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "rediffmail.com",
  "proton.me",
  "protonmail.com",
  "icloud.com",
  "yandex.com",
  "aol.com",
  "zoho.com",
]);

const RISKY_ATTACHMENT_REGEX =
  /\b[\w.-]{1,80}\.(?:apk|exe|bat|cmd|msi|scr|vbs|ps1|iso|img)\b|(?:password[-\s]?protected\s+(?:zip|rar|archive)|attachment\s+password)/gi;

function isAuthFailure(result: AuthResult): boolean {
  return result === "fail" || result === "softfail" || result === "permerror";
}

function findSpanForSubstring(originalText: string, needle: string): readonly Span[] {
  const idx = originalText.toLowerCase().indexOf(needle.toLowerCase());
  if (idx === -1) return [];
  return [{ start: idx, end: idx + needle.length }];
}

function getRegistrableDomain(domain: string): string {
  return getDomain(domain, { allowPrivateDomains: false }) ?? domain.toLowerCase();
}

/**
 * Runs defensive checks on pasted email headers and attachment mentions.
 * Missing headers evaluate to "unknown", never "clean".
 */
export function checkEmail(headers: ParsedEmailHeaders, originalText: string): Finding[] {
  const findings: Finding[] = [];

  if (isAuthFailure(headers.spf)) {
    findings.push({
      ruleId: "EMAIL-SPF-FAIL",
      family: "EMAIL",
      weight: 25,
      label: "SPF sender check failed",
      why: `The headers you pasted show SPF returned "${headers.spf}", meaning the sending server may not be allowed to send for that domain.`,
      spans: findSpanForSubstring(originalText, "spf="),
    });
  }

  if (isAuthFailure(headers.dkim)) {
    findings.push({
      ruleId: "EMAIL-DKIM-FAIL",
      family: "EMAIL",
      weight: 25,
      label: "DKIM email signature failed",
      why: `The headers you pasted show DKIM returned "${headers.dkim}", so the sender's cryptographic signature could not be verified.`,
      spans: findSpanForSubstring(originalText, "dkim="),
    });
  }

  if (isAuthFailure(headers.dmarc)) {
    findings.push({
      ruleId: "EMAIL-DMARC-FAIL",
      family: "EMAIL",
      weight: 28,
      label: "DMARC alignment check failed",
      why: `The headers you pasted show DMARC returned "${headers.dmarc}", indicating the visible From address did not pass domain alignment.`,
      spans: findSpanForSubstring(originalText, "dmarc="),
    });
  }

  if (headers.from !== null && headers.replyTo !== null) {
    const fromDomain = getRegistrableDomain(headers.from.domain);
    const replyDomain = getRegistrableDomain(headers.replyTo.domain);
    if (fromDomain !== replyDomain) {
      findings.push({
        ruleId: "EMAIL-FROM-REPLYTO-MISMATCH",
        family: "EMAIL",
        weight: 20,
        label: "Reply-To domain differs from From domain",
        why: `The headers you pasted show replies go to "${headers.replyTo.domain}" instead of "${headers.from.domain}".`,
        spans: findSpanForSubstring(originalText, headers.replyTo.address),
      });
    }
  }

  if (headers.from !== null && headers.from.displayName.length > 0) {
    const lowerDisplay = headers.from.displayName.toLowerCase();
    const fromDomain = getRegistrableDomain(headers.from.domain);
    const matchedBrand = BRANDS.find((brand) =>
      brand.names.some((name) => lowerDisplay.includes(name.toLowerCase())),
    );

    if (matchedBrand && !matchedBrand.officialDomains.includes(fromDomain)) {
      const isFreeMail = FREE_MAIL_DOMAINS.has(fromDomain);
      findings.push({
        ruleId: "EMAIL-DISPLAYNAME-SPOOF",
        family: "EMAIL",
        weight: isFreeMail ? 28 : 22,
        label: "Sender display name does not match email domain",
        why: `The headers you pasted show the display name "${headers.from.displayName}" paired with "${headers.from.domain}"${isFreeMail ? " (a free webmail provider)" : ""}.`,
        spans: findSpanForSubstring(originalText, headers.from.address),
      });
    }
  }

  RISKY_ATTACHMENT_REGEX.lastIndex = 0;
  const attachMatch = RISKY_ATTACHMENT_REGEX.exec(originalText);
  if (attachMatch !== null) {
    findings.push({
      ruleId: "EMAIL-RISKY-ATTACHMENT-MENTION",
      family: "EMAIL",
      weight: 15,
      label: "Risky attachment or password-protected archive mentioned",
      why: "This email mentions an executable attachment or password-protected archive, which attackers use to bypass security scanners.",
      spans: [{ start: attachMatch.index, end: attachMatch.index + attachMatch[0].length }],
    });
  }

  return findings;
}
