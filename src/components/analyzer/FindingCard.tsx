"use client";

import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import { pickLocalized } from "@/content/loader";
import type { Copy, LocalizedFindings } from "@/content/types";
import { Badge } from "@/components/ui/Badge";

export type FindingDto = AnalyzeResponse["analysis"]["findings"][number];

function getQuoteForFinding(checkedText: string, finding: FindingDto): string | null {
  const firstSpan = finding.spans[0];
  if (!firstSpan) return null;
  const start = Math.max(0, Math.min(checkedText.length, firstSpan.start));
  const end = Math.max(start, Math.min(checkedText.length, firstSpan.end));
  if (end <= start) return null;
  const raw = checkedText.slice(start, end).trim();
  if (!raw) return null;
  return raw.length > 120 ? `${raw.slice(0, 117)}...` : raw;
}

export interface FindingCardProps {
  copy: Copy;
  finding: FindingDto;
  flagNumber: number;
  checkedText: string;
  localizedFindings?: LocalizedFindings | undefined;
  collapseQuote: boolean;
}

export function FindingCard({
  copy,
  finding,
  flagNumber,
  checkedText,
  localizedFindings,
  collapseQuote,
}: FindingCardProps) {
  const quote = getQuoteForFinding(checkedText, finding);
  const badgeTone = finding.weight >= 18 ? "likely" : "caution";
  const resolved = pickLocalized(localizedFindings, finding.ruleId, {
    label: finding.label,
    why: finding.why,
  });

  return (
    <article
      id={`flag-${flagNumber}`}
      lang={resolved.isFallbackEn ? "en" : undefined}
      className="rounded-[var(--radius-control)] border border-border bg-bg p-4 space-y-2 scroll-mt-20"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={badgeTone}>#{flagNumber}</Badge>
        <Badge tone="neutral">{copy.verdict.familyNames[finding.family]}</Badge>
        <h3 className="text-[1rem] font-bold text-text">{resolved.value.label}</h3>
      </div>
      <p className="text-[0.95rem] text-text leading-[1.55]">{resolved.value.why}</p>
      {quote &&
        (collapseQuote ? (
          <details className="text-[0.88rem] text-text-secondary">
            <summary className="cursor-pointer font-semibold text-primary min-h-[44px] inline-flex items-center">
              {copy.why.showQuotesLabel}
            </summary>
            <p className="mt-1">
              <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-text border border-border">
                {quote}
              </code>
            </p>
          </details>
        ) : (
          <p className="text-[0.88rem] text-text-secondary">
            <span>{copy.why.quotedLabel}: </span>
            <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-text border border-border">
              {quote}
            </code>
          </p>
        ))}
    </article>
  );
}
