"use client";

import { useEffect, useMemo, useState, type RefObject } from "react";
import type { AnalyzeResponse, DegradedReason } from "@/contracts/analyzeResponse";
import { loadResultsLocalePack, pickLocalized } from "@/content/loader";
import type { Copy, ResultsLocalePack, UiLanguage, ViewMode } from "@/content/types";
import { buildActionPlan } from "@/core/advice/plan";
import type { UserAction } from "@/core/types";
import { ActionPanel } from "./ActionPanel";
import { LinksChecked } from "./LinksChecked";
import { ShareReport } from "./ShareReport";
import { TacticMeter } from "./TacticMeter";
import { DegradedBanner, VerdictCard } from "./VerdictCard";
import { WhyCards } from "./WhyCards";
import { YourMessage } from "./YourMessage";

export interface ResultsViewProps {
  copy: Copy;
  language: UiLanguage;
  response: AnalyzeResponse;
  checkedText: string;
  selectedAction: UserAction;
  mode: ViewMode;
  activeTranslated: AnalyzeResponse["translated"];
  activeTranslationDegraded: boolean;
  isTranslating: boolean;
  translationError: boolean;
  verdictHeadingRef: RefObject<HTMLHeadingElement | null>;
  onSelectAction: (action: UserAction) => void;
  onEditAgain: () => void;
  onCheckAnother: () => void;
}

export default function ResultsView({
  copy,
  language,
  response,
  checkedText,
  selectedAction,
  mode,
  activeTranslated,
  activeTranslationDegraded,
  isTranslating,
  translationError,
  verdictHeadingRef,
  onSelectAction,
  onEditAgain,
  onCheckAnother,
}: ResultsViewProps) {
  const [packByLang, setPackByLang] = useState<Partial<Record<UiLanguage, ResultsLocalePack>>>({});

  useEffect(() => {
    verdictHeadingRef.current?.focus();
  }, [verdictHeadingRef]);

  useEffect(() => {
    if (packByLang[language]) return;
    let active = true;
    void loadResultsLocalePack(language).then((pack) => {
      if (active) {
        setPackByLang((prev) => ({ ...prev, [language]: pack }));
      }
    });
    return () => {
      active = false;
    };
  }, [language, packByLang]);

  const localePack = packByLang[language];

  const { analysis, evidence, modelSummary, linksChecked, meta } = response;
  const positiveFindings = useMemo(
    () => analysis.findings.filter((finding) => finding.family !== "NEG" && finding.weight > 0),
    [analysis.findings],
  );
  const negativeFindings = useMemo(
    () => analysis.findings.filter((finding) => finding.family === "NEG" || finding.weight < 0),
    [analysis.findings],
  );
  const hasBankBrand =
    analysis.scamType === "kyc_bank_block" ||
    analysis.findings.some((finding) => finding.ruleId.startsWith("URL-BRAND"));

  const combinedDegraded: DegradedReason[] = useMemo(() => {
    const base: DegradedReason[] = meta.degraded.filter(
      (reason) => reason !== "translation_unavailable",
    );
    if (activeTranslationDegraded) {
      base.push("translation_unavailable");
    }
    return base;
  }, [activeTranslationDegraded, meta.degraded]);

  // SpeechSynthesis text: strictly verdict title + subtitle + first 3 steps (never raw user text).
  const speechText = useMemo(() => {
    const plan = buildActionPlan({
      level: analysis.level,
      scamType: analysis.scamType,
      action: selectedAction,
      mode,
      hasBankBrand,
    });
    const topSteps = plan.steps.slice(0, 3).map((step) => {
      const picked = pickLocalized(localePack?.steps, step.stepId, {
        standard: step.text,
        simple: step.text,
      });
      return mode === "simple" ? picked.value.simple : picked.value.standard;
    });
    return [
      copy.verdict.levelTitles[analysis.level],
      copy.verdict.levelSubtitles[analysis.level],
      ...topSteps,
    ].join(". ");
  }, [
    analysis.level,
    analysis.scamType,
    copy.verdict,
    hasBankBrand,
    localePack?.steps,
    mode,
    selectedAction,
  ]);

  const isSimple = mode === "simple";

  const mainGridClass = isSimple
    ? "flex flex-col gap-6"
    : "flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-start";

  const rightColClass = isSimple
    ? "contents"
    : "contents lg:block lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:space-y-6";

  const leftColClass = isSimple
    ? "contents"
    : "contents lg:block lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:sticky lg:top-6 lg:space-y-6";

  return (
    <div className="space-y-6">
      <DegradedBanner copy={copy} degraded={combinedDegraded} />

      <VerdictCard
        copy={copy}
        analysis={analysis}
        headingRef={verdictHeadingRef}
        language={language}
        mode={mode}
        speechText={speechText}
      />

      <div className={mainGridClass}>
        <div className={rightColClass}>
          <div className={isSimple ? "order-1" : "max-lg:order-1"}>
            <ActionPanel
              copy={copy}
              level={analysis.level}
              scamType={analysis.scamType}
              selectedAction={selectedAction}
              onSelectAction={onSelectAction}
              mode={mode}
              hasBankBrand={hasBankBrand}
              localizedSteps={localePack?.steps}
              channelNames={localePack?.notes.channelNames}
            />
          </div>

          <div className={isSimple ? "order-2" : "max-lg:order-2"}>
            <WhyCards
              copy={copy}
              language={language}
              mode={mode}
              localizedFindings={localePack?.findings}
              localizedNotes={localePack?.notes}
              positiveFindings={positiveFindings}
              negativeFindings={negativeFindings}
              modelEvidence={evidence}
              whatWouldChangeThis={analysis.whatWouldChangeThis}
              missingInfo={analysis.missingInfo}
              modelSummary={modelSummary}
              activeTranslated={activeTranslated}
              isTranslating={isTranslating}
              translationError={translationError}
              usedModel={meta.usedModel}
              checkedText={checkedText}
            />
          </div>

          <div className={isSimple ? "order-4" : "max-lg:order-4"}>
            <TacticMeter copy={copy} tacticMeter={analysis.tacticMeter} mode={mode} />
          </div>

          <div className={isSimple ? "order-6" : "max-lg:order-6"}>
            <ShareReport
              copy={copy}
              analysis={analysis}
              checkedText={checkedText}
              selectedAction={selectedAction}
              mode={mode}
              familyShareNotes={localePack?.notes.familyShare}
            />
          </div>
        </div>

        <div className={leftColClass}>
          <div className={isSimple ? "order-3" : "max-lg:order-3"}>
            <YourMessage
              copy={copy}
              checkedText={checkedText}
              positiveFindings={positiveFindings}
              mode={mode}
              onEditAgain={onEditAgain}
              onCheckAnother={onCheckAnother}
            />
          </div>

          <div className={isSimple ? "order-5" : "max-lg:order-5"}>
            <LinksChecked copy={copy} linksChecked={linksChecked} mode={mode} />
          </div>
        </div>
      </div>
    </div>
  );
}
