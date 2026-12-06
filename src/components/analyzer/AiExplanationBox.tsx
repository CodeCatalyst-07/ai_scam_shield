"use client";

import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { Copy, UiLanguage } from "@/content/types";
import { Badge } from "@/components/ui/Badge";

export interface AiExplanationBoxProps {
  copy: Copy;
  language: UiLanguage;
  modelSummary: string | null;
  modelEvidence: AnalyzeResponse["evidence"];
  activeTranslated: AnalyzeResponse["translated"];
  translationError: boolean;
  usedModel: boolean;
}

export function AiExplanationBox({
  copy,
  language,
  modelSummary,
  modelEvidence,
  activeTranslated,
  translationError,
  usedModel,
}: AiExplanationBoxProps) {
  if (!modelSummary) {
    return !usedModel ? (
      <p className="text-[0.9rem] text-text-secondary">{copy.why.aiUnavailableNote}</p>
    ) : null;
  }

  const showTranslated =
    language !== "en" && activeTranslated !== null && activeTranslated.language === language;

  return (
    <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[0.95rem] font-bold text-text">{copy.why.aiHeading}</h3>
        {showTranslated && <Badge tone="neutral">{copy.why.machineTranslatedBadge}</Badge>}
      </div>

      {showTranslated ? (
        <>
          <p lang={activeTranslated.language} className="text-[0.96rem] text-text leading-[1.6]">
            {activeTranslated.summary}
          </p>
          {modelEvidence.length > 0 && (
            <ul
              lang={activeTranslated.language}
              className="list-disc pl-5 space-y-1 text-[0.9rem] text-text-secondary"
            >
              {modelEvidence.slice(0, 4).map((item, idx) => (
                <li key={`${item.quote}-${idx}`}>
                  <code lang="en" className="font-mono text-text">
                    {item.quote}
                  </code>
                  {": "}
                  <span>{activeTranslated.evidenceWhys[idx] ?? item.why}</span>
                </li>
              ))}
            </ul>
          )}
          <details className="text-[0.88rem] text-text-secondary pt-1">
            <summary className="cursor-pointer font-semibold text-primary min-h-[44px] inline-flex items-center">
              {copy.why.showOriginalEnglishLabel}
            </summary>
            <div lang="en" className="mt-2 space-y-2 border-t border-border pt-2">
              <p className="text-[0.92rem] text-text">{modelSummary}</p>
              {modelEvidence.length > 0 && (
                <ul className="list-disc pl-5 space-y-1">
                  {modelEvidence.slice(0, 4).map((item, idx) => (
                    <li key={`en-${item.quote}-${idx}`}>
                      <code className="font-mono text-text">{item.quote}</code>
                      {": "}
                      <span>{item.why}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
        </>
      ) : (
        <>
          {language !== "en" && translationError && (
            <p className="text-[0.88rem] text-text-secondary">{copy.why.translationErrorNotice}</p>
          )}
          <div lang={language !== "en" ? "en" : undefined} className="space-y-2">
            <p className="text-[0.96rem] text-text leading-[1.55]">{modelSummary}</p>
            {modelEvidence.length > 0 && (
              <ul className="list-disc pl-5 space-y-1 text-[0.9rem] text-text-secondary">
                {modelEvidence.slice(0, 4).map((item, idx) => (
                  <li key={`${item.quote}-${idx}`}>
                    <code className="font-mono text-text">{item.quote}</code>
                    {": "}
                    <span>{item.why}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
