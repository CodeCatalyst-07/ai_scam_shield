import type { Finding, ParsedUrlResult, Span } from "../types";
import { BRANDS } from "./data/brands";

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

/**
 * Checks non-official hostnames for brand impersonation in subdomains, hyphenated domains,
 * punycode / ASCII visual lookalikes, and near-edit-distance lookalikes.
 */
export function checkBrandLookalikes(
  parsed: Extract<ParsedUrlResult, { ok: true }>,
  primaryLabel: string,
  subdomainLabels: readonly string[],
  spans: readonly Span[],
): Finding[] {
  const findings: Finding[] = [];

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

  return findings;
}
