"use client";

import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { Copy, ViewMode } from "@/content/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { VisuallyHidden } from "@/components/ui/VisuallyHidden";
import { buildSegments } from "./segments";

type FindingDto = AnalyzeResponse["analysis"]["findings"][number];

export interface YourMessageProps {
  copy: Copy;
  checkedText: string;
  positiveFindings: readonly FindingDto[];
  mode?: ViewMode;
  onEditAgain: () => void;
  onCheckAnother: () => void;
}

export function YourMessage({
  copy,
  checkedText,
  positiveFindings,
  mode = "standard",
  onEditAgain,
  onCheckAnother,
}: YourMessageProps) {
  const segments = buildSegments(checkedText, positiveFindings);
  const hasHighlights = segments.some((segment) => segment.highlighted);
  const buttonSize = mode === "simple" ? "lg" : "md";

  const body = (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-[1.2rem] font-bold text-text">{copy.yourMessage.heading}</h2>
        <p className="text-[0.9rem] text-text-secondary">
          {hasHighlights ? copy.yourMessage.legend : copy.yourMessage.noHighlightsNote}
        </p>
      </div>

      <div
        role="region"
        aria-label={copy.yourMessage.heading}
        tabIndex={0}
        className="rounded-[var(--radius-control)] border border-border bg-bg p-4 text-[0.98rem] leading-[1.65] text-text whitespace-pre-wrap break-words max-h-[26rem] overflow-y-auto"
      >
        {segments.map((segment) => {
          if (!segment.highlighted) {
            return <span key={`${segment.start}-${segment.end}`}>{segment.text}</span>;
          }

          const isStrong = segment.maxWeight >= 18;
          const markClass = isStrong
            ? "bg-risk-likely-bg border-b-2 border-dashed border-risk-likely-text text-text px-0.5 rounded-[3px]"
            : "bg-risk-caution-bg border-b-2 border-dashed border-risk-caution-text text-text px-0.5 rounded-[3px]";

          const flagLabel = segment.flagNumbers.join(", ");
          const primaryFlag = segment.flagNumbers[0] ?? 1;

          return (
            <mark key={`${segment.start}-${segment.end}`} className={markClass}>
              <VisuallyHidden>
                {copy.yourMessage.flagPrefix.replace("{n}", flagLabel)}{" "}
              </VisuallyHidden>
              {segment.text}
              <sup className="ml-0.5 font-bold text-[0.75em]">
                <a
                  href={`#flag-${primaryFlag}`}
                  className="text-primary underline hover:text-primary-hover"
                >
                  [{flagLabel}]
                </a>
              </sup>
            </mark>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2.5 pt-1">
        <Button variant="secondary" size={buttonSize} onClick={onEditAgain}>
          {copy.yourMessage.editAgainButton}
        </Button>
        <Button variant="ghost" size={buttonSize} onClick={onCheckAnother}>
          {copy.yourMessage.checkAnotherButton}
        </Button>
      </div>
    </div>
  );

  if (mode === "simple") {
    return (
      <Card>
        <details>
          <summary className="cursor-pointer font-semibold text-primary min-h-[44px] flex items-center">
            {copy.yourMessage.simpleToggleSummary}
          </summary>
          <div className="mt-4">{body}</div>
        </details>
      </Card>
    );
  }

  return <Card>{body}</Card>;
}
