"use client";

import type { RefObject } from "react";
import type { AnalyzeResponse, DegradedReason } from "@/contracts/analyzeResponse";
import type { Copy } from "@/content/en";
import type { RiskLevel } from "@/core/types";
import { Badge } from "@/components/ui/Badge";
import { AlertOctagonIcon, AlertTriangleIcon, InfoCircleIcon } from "@/components/ui/Icons";

export interface DegradedBannerProps {
  copy: Copy;
  degraded: readonly DegradedReason[];
}

export function DegradedBanner({ copy, degraded }: DegradedBannerProps) {
  if (degraded.length === 0) return null;

  return (
    <div
      role="status"
      className="rounded-[var(--radius-control)] border border-border bg-surface px-4 py-3 text-[0.92rem] text-text-secondary"
    >
      <p className="font-semibold text-text">{copy.verdict.degradedBannerTitle}</p>
      <ul className="mt-1 list-disc pl-5 space-y-0.5">
        {degraded.map((reason) => (
          <li key={reason}>{copy.verdict.degradedMessages[reason]}</li>
        ))}
      </ul>
    </div>
  );
}

export interface VerdictCardProps {
  copy: Copy;
  analysis: AnalyzeResponse["analysis"];
  headingRef: RefObject<HTMLHeadingElement | null>;
  degraded?: readonly DegradedReason[];
}

const CONTAINER_CLASSES: Record<RiskLevel, string> = {
  low: "bg-risk-low-bg border-risk-low-border text-risk-low-text",
  caution: "bg-risk-caution-bg border-risk-caution-border text-risk-caution-text",
  likely: "bg-risk-likely-bg border-risk-likely-border text-risk-likely-text",
  critical: "bg-risk-critical-bg border-risk-critical-border text-risk-critical-text",
};

function RiskIcon({ level }: { level: RiskLevel }) {
  if (level === "low" || level === "caution") {
    return <InfoCircleIcon className="h-7 w-7 shrink-0" />;
  }
  if (level === "likely") {
    return <AlertTriangleIcon className="h-7 w-7 shrink-0" />;
  }
  return <AlertOctagonIcon className="h-7 w-7 shrink-0" />;
}

export function VerdictCard({ copy, analysis, headingRef, degraded = [] }: VerdictCardProps) {
  const { level, label, confidence, scamType } = analysis;

  return (
    <section aria-labelledby="verdict-heading" className="space-y-3">
      {degraded.length > 0 && <DegradedBanner copy={copy} degraded={degraded} />}

      <div
        className={`rounded-[var(--radius-card)] border-2 p-5 sm:p-7 shadow-[var(--shadow-card)] ${CONTAINER_CLASSES[level]}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5">
              <RiskIcon level={level} />
            </div>
            <div className="space-y-1.5">
              {level === "critical" && (
                <div>
                  <Badge tone="critical" solid>
                    {copy.verdict.criticalPill}
                  </Badge>
                </div>
              )}
              <h1
                id="verdict-heading"
                ref={headingRef}
                tabIndex={-1}
                className="text-[clamp(1.6rem,2.5vw,2.1rem)] font-bold text-text focus:outline-none"
              >
                {label}
              </h1>
              <p className="max-w-[65ch] text-[1.02rem] font-medium text-text">
                {copy.verdict.levelSubtitles[level]}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge tone={level}>
            <span>{copy.verdict.categoryPrefix}</span>
            <span>{copy.verdict.scamTypeLabels[scamType]}</span>
          </Badge>
          <Badge tone="neutral">
            <span>{copy.verdict.confidenceLabel}:</span>
            <span>{copy.verdict.confidenceNames[confidence]}</span>
          </Badge>
        </div>
      </div>
    </section>
  );
}
