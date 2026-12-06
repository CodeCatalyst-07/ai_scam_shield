import type { Finding, NormalisedText, Span } from "../types";
import { mapSpanToOriginal } from "../text/normalize";
import type { RuleDefinition } from "./types";

function spansOverlap(a: Span, b: Span): boolean {
  return a.start < b.end && a.end > b.start;
}

function mergeOverlappingSpans(spans: readonly Span[]): Span[] {
  if (spans.length === 0) return [];
  const sorted = [...spans].sort((a, b) => a.start - b.start || a.end - b.end);
  const first = sorted[0];
  if (!first) return [];

  const merged: Span[] = [{ start: first.start, end: first.end }];
  for (let i = 1; i < sorted.length; i += 1) {
    const current = sorted[i];
    const last = merged[merged.length - 1];
    if (!current || !last) continue;

    if (spansOverlap(last, current) || current.start === last.end) {
      merged[merged.length - 1] = {
        start: last.start,
        end: Math.max(last.end, current.end),
      };
    } else {
      merged.push({ start: current.start, end: current.end });
    }
  }
  return merged;
}

const COMPILED_GLOBAL_CACHE = new WeakMap<RegExp, RegExp>();

function getGlobalRegex(pattern: RegExp): RegExp {
  const cached = COMPILED_GLOBAL_CACHE.get(pattern);
  if (cached !== undefined) {
    cached.lastIndex = 0;
    return cached;
  }

  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const compiled = new RegExp(pattern.source, flags);
  COMPILED_GLOBAL_CACHE.set(pattern, compiled);
  return compiled;
}

/**
 * Evaluates compiled heuristic rules against normalised text, mapping matched spans
 * back to `originalText`, deduplicating overlapping spans per rule, and sorting deterministically.
 */
export function runRules(
  normalised: NormalisedText,
  _originalText: string,
  rules: readonly RuleDefinition[],
): Finding[] {
  if (normalised.text.length === 0) {
    return [];
  }

  const findings: Finding[] = [];

  for (const rule of rules) {
    if (rule.guard && !rule.guard(normalised.text)) {
      continue;
    }

    const matchedSpans: Span[] = [];
    for (const pattern of rule.patterns) {
      const globalRegex = getGlobalRegex(pattern);
      let match: RegExpExecArray | null = globalRegex.exec(normalised.text);

      while (match !== null) {
        if (match[0].length === 0) {
          globalRegex.lastIndex += 1;
        } else {
          matchedSpans.push(
            mapSpanToOriginal(normalised, match.index, match.index + match[0].length),
          );
        }
        match = globalRegex.exec(normalised.text);
      }
    }

    if (matchedSpans.length === 0) {
      continue;
    }

    const dedupedSpans = mergeOverlappingSpans(matchedSpans);
    const finding: Finding =
      rule.hardFloor !== undefined
        ? {
            ruleId: rule.id,
            family: rule.family,
            weight: rule.weight,
            label: rule.label,
            why: rule.why,
            spans: dedupedSpans,
            hardFloor: rule.hardFloor,
          }
        : {
            ruleId: rule.id,
            family: rule.family,
            weight: rule.weight,
            label: rule.label,
            why: rule.why,
            spans: dedupedSpans,
          };

    findings.push(finding);
  }

  findings.sort((a, b) => {
    const aStart = a.spans[0]?.start ?? Number.MAX_SAFE_INTEGER;
    const bStart = b.spans[0]?.start ?? Number.MAX_SAFE_INTEGER;
    return aStart - bStart || a.ruleId.localeCompare(b.ruleId);
  });

  return findings;
}
