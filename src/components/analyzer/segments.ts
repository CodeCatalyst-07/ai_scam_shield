import type { SignalFamily, Span } from "@/core/types";

export interface HighlightableFinding {
  readonly family: SignalFamily;
  readonly weight: number;
  readonly label: string;
  readonly spans: readonly Span[];
}

export interface TextSegment {
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly highlighted: boolean;
  readonly flagNumbers: readonly number[];
  readonly maxWeight: number;
}

export function getHighlightableFindings<T extends HighlightableFinding>(
  findings: readonly T[],
): readonly T[] {
  return findings.filter(
    (finding) => finding.family !== "NEG" && finding.weight > 0 && finding.spans.length > 0,
  );
}

export function buildSegments(
  text: string,
  positiveFindings: readonly HighlightableFinding[],
): readonly TextSegment[] {
  if (text.length === 0) {
    return [];
  }

  const indexedSpans: Array<{
    start: number;
    end: number;
    flagNumber: number;
    weight: number;
  }> = [];

  const points = new Set<number>([0, text.length]);

  positiveFindings.forEach((finding, index) => {
    if (finding.family === "NEG" || finding.weight <= 0) {
      return;
    }
    const flagNumber = index + 1;
    for (const span of finding.spans) {
      const start = Math.max(0, Math.min(text.length, Math.trunc(span.start)));
      const end = Math.max(0, Math.min(text.length, Math.trunc(span.end)));
      if (end <= start) continue;
      indexedSpans.push({ start, end, flagNumber, weight: finding.weight });
      points.add(start);
      points.add(end);
    }
  });

  if (indexedSpans.length === 0) {
    return [
      {
        start: 0,
        end: text.length,
        text,
        highlighted: false,
        flagNumbers: [],
        maxWeight: 0,
      },
    ];
  }

  const sortedPoints = Array.from(points).sort((a, b) => a - b);
  const rawSegments: TextSegment[] = [];

  for (let i = 0; i < sortedPoints.length - 1; i += 1) {
    const start = sortedPoints[i]!;
    const end = sortedPoints[i + 1]!;
    if (end <= start) continue;

    const covering = indexedSpans.filter((span) => span.start <= start && span.end >= end);
    const flagNumbers = Array.from(new Set(covering.map((c) => c.flagNumber))).sort(
      (a, b) => a - b,
    );
    const maxWeight = covering.reduce((max, c) => Math.max(max, c.weight), 0);

    rawSegments.push({
      start,
      end,
      text: text.slice(start, end),
      highlighted: flagNumbers.length > 0,
      flagNumbers,
      maxWeight,
    });
  }

  // Merge adjacent segments with identical highlight flags so markup stays clean.
  const merged: TextSegment[] = [];
  for (const seg of rawSegments) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.highlighted === seg.highlighted &&
      prev.maxWeight === seg.maxWeight &&
      prev.flagNumbers.length === seg.flagNumbers.length &&
      prev.flagNumbers.every((n, idx) => n === seg.flagNumbers[idx])
    ) {
      merged[merged.length - 1] = {
        start: prev.start,
        end: seg.end,
        text: text.slice(prev.start, seg.end),
        highlighted: prev.highlighted,
        flagNumbers: prev.flagNumbers,
        maxWeight: prev.maxWeight,
      };
    } else {
      merged.push(seg);
    }
  }

  return merged;
}
