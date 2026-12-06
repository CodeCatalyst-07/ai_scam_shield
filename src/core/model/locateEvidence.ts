import { mapSpanToOriginal, normalizeText } from "../text/normalize";
import type { NormalisedText, Span } from "../types";

export interface LocatedEvidence {
  readonly quote: string;
  readonly spans: readonly Span[];
}

/**
 * Maps each sanitised evidence quote back to span(s) in the original input text using
 * the normalisation offset map. Quotes that do not appear in `normalised` are dropped.
 */
export function locateEvidenceSpans(
  normalised: NormalisedText,
  quotes: readonly string[],
): LocatedEvidence[] {
  if (normalised.text.length === 0 || quotes.length === 0) {
    return [];
  }

  const located: LocatedEvidence[] = [];

  for (const quote of quotes) {
    const normQuote = normalizeText(quote).text;
    if (normQuote.length === 0) {
      continue;
    }

    const spans: Span[] = [];
    let searchFrom = 0;
    while (searchFrom <= normalised.text.length - normQuote.length) {
      const idx = normalised.text.indexOf(normQuote, searchFrom);
      if (idx === -1) {
        break;
      }
      spans.push(mapSpanToOriginal(normalised, idx, idx + normQuote.length));
      searchFrom = idx + normQuote.length;
    }

    if (spans.length > 0) {
      located.push({ quote, spans });
    }
  }

  return located;
}
