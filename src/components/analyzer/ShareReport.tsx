"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { Copy, LocalizedNotes, ViewMode } from "@/content/types";
import { buildFamilyShareText } from "@/core/advice/share";
import { buildReportSummary } from "@/core/advice/summary";
import { redact } from "@/core/redact/redact";
import type { UserAction } from "@/core/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CheckIcon, CopyIcon } from "@/components/ui/Icons";

export interface ShareReportProps {
  copy: Copy;
  analysis: AnalyzeResponse["analysis"];
  checkedText: string;
  selectedAction: UserAction;
  mode?: ViewMode;
  familyShareNotes?: LocalizedNotes["familyShare"] | undefined;
}

function formatFamilyMessage(
  copy: Copy,
  analysis: AnalyzeResponse["analysis"],
  familyShareNotes?: LocalizedNotes["familyShare"],
): string {
  if (!familyShareNotes) {
    return buildFamilyShareText({
      level: analysis.level,
      scamType: analysis.scamType,
    });
  }

  const intro =
    analysis.level === "likely" || analysis.level === "critical"
      ? familyShareNotes.introHigh
      : familyShareNotes.introLow;

  const lines = [intro];
  if (analysis.scamType !== "unknown") {
    lines.push(
      `${familyShareNotes.scamTypeHintPrefix} ${copy.verdict.scamTypeLabels[analysis.scamType]}`,
    );
  }
  lines.push(familyShareNotes.guidanceLine, familyShareNotes.helplineLine);
  return lines.join(" ");
}

export function ShareReport({
  copy,
  analysis,
  checkedText,
  selectedAction,
  mode = "standard",
  familyShareNotes,
}: ShareReportProps) {
  const [copiedKind, setCopiedKind] = useState<"summary" | "family" | null>(null);
  const [fallbackText, setFallbackText] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fallbackId = useId();
  const buttonSize = mode === "simple" ? "lg" : "md";

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function copyContent(textToCopy: string, kind: "summary" | "family") {
    if (timerRef.current) clearTimeout(timerRef.current);

    const clipboard =
      typeof navigator !== "undefined" ? navigator.clipboard : undefined;

    if (!clipboard || typeof clipboard.writeText !== "function") {
      setCopiedKind(null);
      setFallbackText(textToCopy);
      return;
    }

    try {
      await clipboard.writeText(textToCopy);
      setFallbackText(null);
      setCopiedKind(kind);
      timerRef.current = setTimeout(() => {
        setCopiedKind(null);
      }, 3000);
    } catch {
      setCopiedKind(null);
      setFallbackText(textToCopy);
    }
  }

  function handleCopySummary() {
    const { redactedText } = redact(checkedText);
    const summary = buildReportSummary(
      analysis,
      redactedText,
      selectedAction,
      () => new Date(),
    );
    void copyContent(summary, "summary");
  }

  function handleCopyFamily() {
    const message = formatFamilyMessage(copy, analysis, familyShareNotes);
    void copyContent(message, "family");
  }

  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-[1.2rem] font-bold text-text">{copy.shareReport.heading}</h2>
        <p className="text-[0.92rem] text-text-secondary">{copy.shareReport.intro}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" size={buttonSize} onClick={handleCopySummary}>
          {copiedKind === "summary" ? <CheckIcon /> : <CopyIcon />}
          <span>{copy.shareReport.copySummaryButton}</span>
        </Button>
        <Button variant="secondary" size={buttonSize} onClick={handleCopyFamily}>
          {copiedKind === "family" ? <CheckIcon /> : <CopyIcon />}
          <span>{copy.shareReport.copyFamilyButton}</span>
        </Button>
      </div>

      <p className="text-[0.86rem] text-text-secondary">{copy.shareReport.englishSummaryNote}</p>

      <div aria-live="polite" className="min-h-[1.5rem] text-[0.92rem] font-semibold text-risk-low-text">
        {copiedKind === "summary" && (
          <span className="inline-flex items-center gap-1.5">
            <CheckIcon />
            <span>{copy.shareReport.copiedSummaryConfirmation}</span>
          </span>
        )}
        {copiedKind === "family" && (
          <span className="inline-flex items-center gap-1.5">
            <CheckIcon />
            <span>{copy.shareReport.copiedFamilyConfirmation}</span>
          </span>
        )}
      </div>

      {fallbackText !== null && (
        <div className="rounded-[var(--radius-control)] border border-border bg-bg p-4 space-y-2.5">
          <p className="text-[0.9rem] font-medium text-text">{copy.shareReport.fallbackIntro}</p>
          <label htmlFor={fallbackId} className="block text-[0.88rem] font-semibold text-text">
            {copy.shareReport.fallbackLabel}
          </label>
          <textarea
            ref={fallbackTextareaRef}
            id={fallbackId}
            readOnly
            rows={6}
            value={fallbackText}
            onFocus={(event) => event.currentTarget.select()}
            className="w-full rounded-[var(--radius-control)] border border-control-border bg-surface p-3 font-mono text-[0.86rem] text-text"
          />
          <div>
            <Button
              variant="ghost"
              size={buttonSize}
              onClick={() => setFallbackText(null)}
              className="px-3 min-h-[44px]"
            >
              {copy.shareReport.hideFallbackButton}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
