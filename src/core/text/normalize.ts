import type { NormalisedText, Span } from "../types";

// Zero-width, directional formatting, and soft-hyphen characters commonly used to break keyword matching.
const ZERO_WIDTH_CODE_POINTS = new Set([
  0x00ad, // soft hyphen
  0x034f, // combining grapheme joiner
  0x061c, // arabic letter mark
  0x180e, // mongolian vowel separator
  0x200b, // zero-width space
  0x200c, // zero-width non-joiner
  0x200d, // zero-width joiner
  0x200e, // left-to-right mark
  0x200f, // right-to-left mark
  0x202a, // LRE
  0x202b, // RLE
  0x202c, // PDF
  0x202d, // LRO
  0x202e, // RLO
  0x2060, // word joiner
  0x2066, // LRI
  0x2067, // RLI
  0x2068, // FSI
  0x2069, // PDI
  0xfeff, // BOM / ZWNBSP
]);

// Curated Cyrillic and Greek confusable characters folded to ASCII Latin equivalents.
const CONFUSABLE_MAP: Readonly<Record<string, string>> = {
  "\u0430": "a", // Cyrillic small a
  "\u0410": "a", // Cyrillic capital A
  "\u0432": "b", // Cyrillic small ve (visual look-alike of B)
  "\u0412": "b", // Cyrillic capital Ve
  "\u0441": "c", // Cyrillic small es
  "\u0421": "c", // Cyrillic capital Es
  "\u0435": "e", // Cyrillic small ie
  "\u0415": "e", // Cyrillic capital Ie
  "\u0456": "i", // Cyrillic small dotted i
  "\u0406": "i", // Cyrillic capital dotted I
  "\u0458": "j", // Cyrillic small je
  "\u0408": "j", // Cyrillic capital Je
  "\u043a": "k", // Cyrillic small ka
  "\u041a": "k", // Cyrillic capital Ka
  "\u043c": "m", // Cyrillic small em
  "\u041c": "m", // Cyrillic capital Em
  "\u043d": "h", // Cyrillic small en (look-alike of H)
  "\u041d": "h", // Cyrillic capital En
  "\u043e": "o", // Cyrillic small o
  "\u041e": "o", // Cyrillic capital O
  "\u0440": "p", // Cyrillic small er
  "\u0420": "p", // Cyrillic capital Er
  "\u0455": "s", // Cyrillic small dze
  "\u0405": "s", // Cyrillic capital Dze
  "\u0442": "t", // Cyrillic small te
  "\u0422": "t", // Cyrillic capital Te
  "\u0443": "y", // Cyrillic small u
  "\u0423": "y", // Cyrillic capital U
  "\u0445": "x", // Cyrillic small ha
  "\u0425": "x", // Cyrillic capital Ha
  "\u03b1": "a", // Greek small alpha
  "\u0391": "a", // Greek capital Alpha
  "\u03b2": "b", // Greek small beta
  "\u0392": "b", // Greek capital Beta
  "\u03b5": "e", // Greek small epsilon
  "\u0395": "e", // Greek capital Epsilon
  "\u03b9": "i", // Greek small iota
  "\u0399": "i", // Greek capital Iota
  "\u03ba": "k", // Greek small kappa
  "\u039a": "k", // Greek capital Kappa
  "\u03bc": "m", // Greek small mu
  "\u039c": "m", // Greek capital Mu
  "\u03bd": "v", // Greek small nu
  "\u039d": "n", // Greek capital Nu
  "\u03bf": "o", // Greek small omicron
  "\u039f": "o", // Greek capital Omicron
  "\u03c1": "p", // Greek small rho
  "\u03a1": "p", // Greek capital Rho
  "\u03c4": "t", // Greek small tau
  "\u03a4": "t", // Greek capital Tau
  "\u03c5": "u", // Greek small upsilon
  "\u03a7": "x", // Greek capital Chi
  "\u03c7": "x", // Greek small chi
};

function isWhitespace(ch: string): boolean {
  return ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f" || ch === "\v";
}

function isControlChar(codePoint: number): boolean {
  return (
    (codePoint >= 0x0000 && codePoint <= 0x001f) || (codePoint >= 0x007f && codePoint <= 0x009f)
  );
}

/**
 * Normalises input text using NFKC, zero-width/control removal, homoglyph folding,
 * lowercasing, and whitespace collapsing while tracking original UTF-16 character offsets.
 */
export function normalizeText(input: string): NormalisedText {
  const chars: string[] = [];
  const toOriginalIndex: number[] = [];
  let prevWasSpace = true; // Trim leading whitespace automatically.

  let index = 0;
  while (index < input.length) {
    const codePoint = input.codePointAt(index);
    if (codePoint === undefined) {
      break;
    }

    const codeUnitStep = codePoint > 0xffff ? 2 : 1;

    if (ZERO_WIDTH_CODE_POINTS.has(codePoint)) {
      index += codeUnitStep;
      continue;
    }

    const rawSlice = input.slice(index, index + codeUnitStep);

    if (isWhitespace(rawSlice) || /\s/.test(rawSlice)) {
      if (!prevWasSpace) {
        chars.push(" ");
        toOriginalIndex.push(index);
        prevWasSpace = true;
      }
      index += codeUnitStep;
      continue;
    }

    if (isControlChar(codePoint)) {
      index += codeUnitStep;
      continue;
    }

    const folded = CONFUSABLE_MAP[rawSlice] ?? rawSlice;
    const nfkcLower = folded.normalize("NFKC").toLowerCase();

    for (let j = 0; j < nfkcLower.length; j += 1) {
      const ch = nfkcLower[j];
      if (ch === undefined) {
        continue;
      }

      if (/\s/.test(ch)) {
        if (!prevWasSpace) {
          chars.push(" ");
          toOriginalIndex.push(index);
          prevWasSpace = true;
        }
      } else {
        chars.push(ch);
        const mappedIndex = codeUnitStep === 2 && nfkcLower.length === 2 ? index + j : index;
        toOriginalIndex.push(mappedIndex);
        prevWasSpace = false;
      }
    }

    index += codeUnitStep;
  }

  // Trim trailing collapsed whitespace if present.
  if (chars.length > 0 && chars[chars.length - 1] === " ") {
    chars.pop();
    toOriginalIndex.pop();
  }

  return {
    text: chars.join(""),
    toOriginalIndex,
    originalLength: input.length,
  };
}

/**
 * Maps a `[start, end)` span in normalised text back to a safe `[start, end)` span
 * inside the original input string.
 */
export function mapSpanToOriginal(map: NormalisedText, start: number, end: number): Span {
  if (map.toOriginalIndex.length === 0 || map.originalLength === 0 || start >= end) {
    return { start: 0, end: 0 };
  }

  const maxIndex = map.toOriginalIndex.length - 1;
  const clampedStart = Math.max(0, Math.min(start, maxIndex));
  const clampedEndChar = Math.max(clampedStart, Math.min(end - 1, maxIndex));

  const origStart = Math.max(
    0,
    Math.min(map.toOriginalIndex[clampedStart] ?? 0, map.originalLength),
  );
  const lastOrigIdx = map.toOriginalIndex[clampedEndChar] ?? origStart;

  // Include full surrogate pair if the mapped ending index points to a high surrogate.
  const endOffset = Math.min(map.originalLength, lastOrigIdx + 1);
  return {
    start: origStart,
    end: Math.max(origStart, endOffset),
  };
}
