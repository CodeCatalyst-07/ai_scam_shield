"use client";

import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import { pickLocalized } from "@/content/loader";
import type {
  Copy,
  LocalizedFindings,
  LocalizedNotes,
  UiLanguage,
  ViewMode,
} from "@/content/types";
import type { StatedNote } from "@/core/types";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

type FindingDto = AnalyzeResponse["analysis"]["findings"][number];

export interface WhyCardsProps {
  copy: Copy;
  language?: UiLanguage;
  mode?: ViewMode;
  localizedFindings?: LocalizedFindings | undefined;
  localizedNotes?: LocalizedNotes | undefined;
  positiveFindings: readonly FindingDto[];
  negativeFindings: readonly FindingDto[];
  modelEvidence: AnalyzeResponse["evidence"];
  whatWouldChangeThis: readonly StatedNote[];
  missingInfo: readonly StatedNote[];
  modelSummary: string | null;
  activeTranslated?: AnalyzeResponse["translated"];
  isTranslating?: boolean;
  translationError?: boolean;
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

function formatLocalizedNote(
  note: StatedNote,
  dict: Readonly<Record<string, string>> | undefined,
): { text: string; isFallbackEn: boolean } {
  const picked = pickLocalized(dict, note.id, note.text);
  if (picked.isFallbackEn) {
    return { text: note.text, isFallbackEn: true };
  }
  if (note.id === "MISSING_URLS_TRUNCATED") {
    const nums = note.text.match(/\d+/g);
    if (nums && nums.length >= 2) {
      return {
        text: picked.value.replace("{shown}", nums[0]!).replace("{total}", nums[1]!),
        isFallbackEn: false,
      };
    }
  }
  return { text: picked.value, isFallbackEn: false };
}

function FindingCard({
  copy,
  finding,
  flagNumber,
  checkedText,
  localizedFindings,
  collapseQuote,
}: {
  copy: Copy;
  finding: FindingDto;
  flagNumber: number;
  checkedText: string;
  localizedFindings?: LocalizedFindings | undefined;
  collapseQuote: boolean;
}) {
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

export function WhyCards({
  copy,
  language = "en",
  mode = "standard",
  localizedFindings,
  localizedNotes,
  positiveFindings,
  negativeFindings,
  modelEvidence,
  whatWouldChangeThis,
  missingInfo,
  modelSummary,
  activeTranslated = null,
  isTranslating = false,
  translationError = false,
  usedModel,
  checkedText,
}: WhyCardsProps) {
  const isSimple = mode === "simple";
  const topLimit = isSimple ? 3 : 5;
  const topFindings = positiveFindings.slice(0, topLimit);
  const extraFindings = isSimple ? [] : positiveFindings.slice(topLimit);

  const showTranslated =
    language !== "en" && activeTranslated !== null && activeTranslated.language === language;

  return (
    <Card className="space-y-5">
      <h2 className="text-[1.3rem] font-bold text-text">{copy.why.heading}</h2>

      {isTranslating && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-[var(--radius-control)] border border-border bg-surface-muted px-3.5 py-2 text-[0.9rem] font-medium text-text-secondary"
        >
          {copy.why.translatingNotice}
        </p>
      )}

      {modelSummary ? (
        <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[0.95rem] font-bold text-text">{copy.why.aiHeading}</h3>
            {showTranslated && (
              <Badge tone="neutral">{copy.why.machineTranslatedBadge}</Badge>
            )}
          </div>

          {showTranslated ? (
            <>
              <p
                lang={activeTranslated.language}
                className="text-[0.96rem] text-text leading-[1.6]"
              >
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
                <p className="text-[0.88rem] text-text-secondary">
                  {copy.why.translationErrorNotice}
                </p>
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
              localizedFindings={localizedFindings}
              collapseQuote={isSimple}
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
                    flagNumber={topLimit + idx + 1}
                    checkedText={checkedText}
                    localizedFindings={localizedFindings}
                    collapseQuote={isSimple}
                  />
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {!isSimple && negativeFindings.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-border">
          <h3 className="text-[1rem] font-bold text-risk-low-text">{copy.why.calmingHeading}</h3>
          <div className="space-y-2">
            {negativeFindings.map((finding, idx) => {
              const resolvedNeg = pickLocalized(localizedFindings, finding.ruleId, {
                label: finding.label,
                why: finding.why,
              });
              return (
                <div
                  key={`${finding.ruleId}-neg-${idx}`}
                  lang={resolvedNeg.isFallbackEn ? "en" : undefined}
                  className="rounded-[var(--radius-control)] border border-risk-low-border bg-risk-low-bg/60 p-3.5 space-y-1"
                >
                  <p className="text-[0.95rem] font-semibold text-text">
                    {resolvedNeg.value.label}
                  </p>
                  <p className="text-[0.9rem] text-text-secondary">{resolvedNeg.value.why}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(whatWouldChangeThis.length > 0 || missingInfo.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-border text-[0.9rem]">
          {whatWouldChangeThis.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="font-bold text-text">{copy.why.whatWouldChangeHeading}</h3>
              <ul className="list-disc pl-5 space-y-1 text-text-secondary">
                {whatWouldChangeThis.map((item) => {
                  const formatted = formatLocalizedNote(
                    item,
                    localizedNotes?.whatWouldChangeThis,
                  );
                  return (
                    <li key={item.id} lang={formatted.isFallbackEn ? "en" : undefined}>
                      {formatted.text}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {missingInfo.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="font-bold text-text">{copy.why.missingInfoHeading}</h3>
              <ul className="list-disc pl-5 space-y-1 text-text-secondary">
                {missingInfo.map((item) => {
                  const formatted = formatLocalizedNote(item, localizedNotes?.missingInfo);
                  return (
                    <li key={item.id} lang={formatted.isFallbackEn ? "en" : undefined}>
                      {formatted.text}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
