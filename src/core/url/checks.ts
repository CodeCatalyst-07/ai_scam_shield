import type { Finding, ParsedUrlResult, Span } from "../types";
import { BRANDS } from "./data/brands";
import { SHORTENER_DOMAINS } from "./data/shorteners";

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

/**
 * Optimal string alignment (Damerau-Levenshtein) distance between two short strings.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const lenA = a.length;
  const lenB = b.length;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const matrix: number[][] = Array.from({ length: lenA + 1 }, () =>
    Array.from({ length: lenB + 1 }, () => 0),
  );

  for (let i = 0; i <= lenA; i += 1) {
    const row = matrix[i];
    if (row) row[0] = i;
  }
  for (let j = 0; j <= lenB; j += 1) {
    const firstRow = matrix[0];
    if (firstRow) firstRow[j] = j;
  }

  for (let i = 1; i <= lenA; i += 1) {
    const row = matrix[i];
    const prevRow = matrix[i - 1];
    const prev2Row = i > 1 ? matrix[i - 2] : undefined;
    if (!row || !prevRow) continue;

    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const deletion = (prevRow[j] ?? 0) + 1;
      const insertion = (row[j - 1] ?? 0) + 1;
      const substitution = (prevRow[j - 1] ?? 0) + cost;
      let best = Math.min(deletion, insertion, substitution);

      if (i > 1 && j > 1 && prev2Row && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        const transposition = (prev2Row[j - 2] ?? 0) + cost;
        best = Math.min(best, transposition);
      }

      row[j] = best;
    }
  }

  return matrix[lenA]?.[lenB] ?? Math.max(lenA, lenB);
}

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

/**
 * Matches on dot boundaries (`hostname === official || hostname.endsWith("." + official)`)
 * so official `.bank.in` domains and subdomains (e.g. `onlinesbi.sbi.bank.in`) match
 * cleanly regardless of whether `bank.in` is treated as a public suffix.
 */
export function isOfficialBrandHostname(hostname: string): string | null {
  if (hostname.length === 0) return null;
  const lower = hostname.toLowerCase();
  for (const brand of BRANDS) {
    for (const official of brand.officialDomains) {
      if (lower === official || lower.endsWith(`.${official}`)) {
        return brand.id;
      }
    }
  }
  return null;
}

function normalizeVisualAsciiLookalikes(label: string): string {
  return label.replace(/rn/g, "m").replace(/vv/g, "w").replace(/0/g, "o").replace(/1/g, "l");
}

function getBrandTokens(): ReadonlyArray<{ readonly brandId: string; readonly token: string }> {
  const tokens: Array<{ brandId: string; token: string }> = [];
  for (const brand of BRANDS) {
    const seen = new Set<string>();
    for (const domain of brand.officialDomains) {
      const firstLabel = domain.split(".")[0];
      if (firstLabel && firstLabel.length >= 3 && !seen.has(firstLabel)) {
        seen.add(firstLabel);
        tokens.push({ brandId: brand.id, token: firstLabel });
      }
    }
    for (const name of brand.names) {
      const compact = name.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (compact.length >= 3 && !seen.has(compact)) {
        seen.add(compact);
        tokens.push({ brandId: brand.id, token: compact });
      }
    }
  }
  return tokens;
}

const BRAND_TOKENS = getBrandTokens();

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
    // 1. Brand keyword hidden in a subdomain on an unrelated registrable domain.
    const matchedSubBrand = BRAND_TOKENS.find((bt) =>
      subdomainLabels.some((lbl) => lbl === bt.token || lbl.split("-").includes(bt.token)),
    );
    if (matchedSubBrand) {
      findings.push({
        ruleId: "URL-BRAND-SUBDOMAIN",
        family: "URL",
        weight: 28,
        label: "Brand name placed in subdomain of another site",
        why: `The link puts "${matchedSubBrand.token}" before the main domain (${parsed.registrableDomain ?? parsed.hostname}), a classic lookalike trick.`,
        spans,
      });
    }

    // 2. Hyphenated brand impersonation in primary domain label (e.g. sbi-kyc-update.example).
    const domainSegments = primaryLabel.split("-");
    if (domainSegments.length > 1) {
      const matchedHyphenBrand = BRAND_TOKENS.find((bt) => domainSegments.includes(bt.token));
      if (matchedHyphenBrand) {
        findings.push({
          ruleId: "URL-BRAND-HYPHEN",
          family: "URL",
          weight: 25,
          label: "Hyphenated domain impersonating a known brand",
          why: `This domain combines "${matchedHyphenBrand.token}" with extra words using hyphens instead of using the official domain.`,
          spans,
        });
      }
    }

    // 3. Punycode / homoglyph / ASCII visual lookalike (rn->m, 0->o, 1->l).
    const foldedLabel = normalizeVisualAsciiLookalikes(primaryLabel);
    const visualSwapBrand =
      foldedLabel !== primaryLabel
        ? BRAND_TOKENS.find((bt) => foldedLabel === bt.token || foldedLabel.includes(bt.token))
        : undefined;

    if (parsed.isPunycode || visualSwapBrand !== undefined) {
      findings.push({
        ruleId: "URL-HOMOGLYPH-PUNYCODE",
        family: "URL",
        weight: 28,
        label: "Lookalike characters or punycode in domain",
        why: "This domain uses deceptive character substitutions or internationalized encoding (xn--) that can mimic a trusted brand.",
        spans,
      });
    } else if (primaryLabel.length >= 3) {
      // 4. Small edit distance from an official brand label (skipping exact matches).
      const lookalikeBrand = BRAND_TOKENS.find((bt) => {
        if (bt.token === primaryLabel) return false;
        const maxDist = bt.token.length <= 4 ? 1 : 2;
        return damerauLevenshtein(primaryLabel, bt.token) <= maxDist;
      });

      if (lookalikeBrand) {
        findings.push({
          ruleId: "URL-LOOKALIKE-EDIT-DISTANCE",
          family: "URL",
          weight: 24,
          label: "Domain spelling closely mimics a known brand",
          why: `The domain "${primaryLabel}" differs by only one or two characters from "${lookalikeBrand.token}".`,
          spans,
        });
      }
    }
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
