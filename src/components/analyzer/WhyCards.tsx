"use client";

import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { Copy } from "@/content/en";
import type { StatedNote } from "@/core/types";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

type FindingDto = AnalyzeResponse["analysis"]["findings"][number];

export interface WhyCardsProps {
  copy: Copy;
  positiveFindings: readonly FindingDto[];
  negativeFindings: readonly FindingDto[];
  modelEvidence: AnalyzeResponse["evidence"];
  whatWouldChangeThis: readonly StatedNote[];
  missingInfo: readonly StatedNote[];
  modelSummary: string | null;
  usedModel: boolean;
  checkedText: string;
}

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

function FindingCard({
  copy,
  finding,
  flagNumber,
  checkedText,
}: {
  copy: Copy;
  finding: FindingDto;
  flagNumber: number;
  checkedText: string;
}) {
  const quote = getQuoteForFinding(checkedText, finding);
  const badgeTone = finding.weight >= 18 ? "likely" : "caution";

  return (
    <article
      id={`flag-${flagNumber}`}
      className="rounded-[var(--radius-control)] border border-border bg-bg p-4 space-y-2 scroll-mt-20"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={badgeTone}>#{flagNumber}</Badge>
        <h3 className="text-[1rem] font-bold text-text">{finding.label}</h3>
      </div>
      <p className="text-[0.95rem] text-text leading-[1.55]">{finding.why}</p>
      {quote && (
        <p className="text-[0.88rem] text-text-secondary">
          <span>{copy.why.quotedLabel}: </span>
          <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-text border border-border">
            {quote}
          </code>
        </p>
      )}
    </article>
  );
}

export function WhyCards({
  copy,
  positiveFindings,
  negativeFindings,
  modelEvidence,
  whatWouldChangeThis,
  missingInfo,
  modelSummary,
  usedModel,
  checkedText,
}: WhyCardsProps) {
  const topFindings = positiveFindings.slice(0, 5);
  const extraFindings = positiveFindings.slice(5);

  return (
    <Card className="space-y-5">
      <h2 className="text-[1.3rem] font-bold text-text">{copy.why.heading}</h2>

      {modelSummary ? (
        <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted p-4 space-y-2">
          <h3 className="text-[0.95rem] font-bold text-text">{copy.why.aiHeading}</h3>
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
      ) : !usedModel ? (
        <p className="text-[0.9rem] text-text-secondary">{copy.why.aiUnavailableNote}</p>
      ) : null}

      {positiveFindings.length === 0 ? (
        <p className="text-[0.95rem] text-text-secondary">{copy.why.noFindingsNote}</p>
      ) : (
        <div className="space-y-3">
          {topFindings.map((finding, index) => (
            <FindingCard
              key={`${finding.ruleId}-${index}`}
              copy={copy}
              finding={finding}
              flagNumber={index + 1}
              checkedText={checkedText}
            />
          ))}

          {extraFindings.length > 0 && (
            <details className="rounded-[var(--radius-control)] border border-border bg-surface p-3.5">
              <summary className="cursor-pointer font-semibold text-primary min-h-[44px] inline-flex items-center">
                {copy.why.showAllLabel.replace("{count}", String(positiveFindings.length))}
              </summary>
              <div className="mt-3 space-y-3">
                {extraFindings.map((finding, idx) => (
                  <FindingCard
                    key={`${finding.ruleId}-extra-${idx}`}
                    copy={copy}
                    finding={finding}
                    flagNumber={5 + idx + 1}
                    checkedText={checkedText}
                  />
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {negativeFindings.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-border">
          <h3 className="text-[1rem] font-bold text-risk-low-text">{copy.why.calmingHeading}</h3>
          <div className="space-y-2">
            {negativeFindings.map((finding, idx) => (
              <div
                key={`${finding.ruleId}-neg-${idx}`}
                className="rounded-[var(--radius-control)] border border-risk-low-border bg-risk-low-bg/60 p-3.5 space-y-1"
              >
                <p className="text-[0.95rem] font-semibold text-text">{finding.label}</p>
                <p className="text-[0.9rem] text-text-secondary">{finding.why}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {(whatWouldChangeThis.length > 0 || missingInfo.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-border text-[0.9rem]">
          {whatWouldChangeThis.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="font-bold text-text">{copy.why.whatWouldChangeHeading}</h3>
              <ul className="list-disc pl-5 space-y-1 text-text-secondary">
                {whatWouldChangeThis.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            </div>
          )}
          {missingInfo.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="font-bold text-text">{copy.why.missingInfoHeading}</h3>
              <ul className="list-disc pl-5 space-y-1 text-text-secondary">
                {missingInfo.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
