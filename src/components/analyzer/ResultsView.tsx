"use client";

import { useEffect, type RefObject } from "react";
import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { Copy } from "@/content/en";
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
  response: AnalyzeResponse;
  checkedText: string;
  selectedAction: UserAction;
  mode: "standard" | "simple";
  verdictHeadingRef: RefObject<HTMLHeadingElement | null>;
  onSelectAction: (action: UserAction) => void;
  onEditAgain: () => void;
  onCheckAnother: () => void;
}

export default function ResultsView({
  copy,
  response,
  checkedText,
  selectedAction,
  mode,
  verdictHeadingRef,
  onSelectAction,
  onEditAgain,
  onCheckAnother,
}: ResultsViewProps) {
  useEffect(() => {
    verdictHeadingRef.current?.focus();
  }, [verdictHeadingRef]);

  const { analysis, evidence, modelSummary, linksChecked, meta } = response;
  const positiveFindings = analysis.findings.filter(
    (finding) => finding.family !== "NEG" && finding.weight > 0,
  );
  const negativeFindings = analysis.findings.filter(
    (finding) => finding.family === "NEG" || finding.weight < 0,
  );
  const hasBankBrand =
    analysis.scamType === "kyc_bank_block" ||
    analysis.findings.some((finding) => finding.ruleId.startsWith("URL-BRAND"));

  return (
    <div className="space-y-6">
      <DegradedBanner copy={copy} degraded={meta.degraded} />

      <VerdictCard copy={copy} analysis={analysis} headingRef={verdictHeadingRef} />

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-start">
        <div className="contents lg:block lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:space-y-6">
          <div className="max-lg:order-1">
            <ActionPanel
              copy={copy}
              level={analysis.level}
              scamType={analysis.scamType}
              selectedAction={selectedAction}
              onSelectAction={onSelectAction}
              mode={mode}
              hasBankBrand={hasBankBrand}
            />
          </div>

          <div className="max-lg:order-2">
            <WhyCards
              copy={copy}
              positiveFindings={positiveFindings}
              negativeFindings={negativeFindings}
              modelEvidence={evidence}
              whatWouldChangeThis={analysis.whatWouldChangeThis}
              missingInfo={analysis.missingInfo}
              modelSummary={modelSummary}
              usedModel={meta.usedModel}
              checkedText={checkedText}
            />
          </div>

          <div className="max-lg:order-4">
            <TacticMeter copy={copy} tacticMeter={analysis.tacticMeter} />
          </div>

          <div className="max-lg:order-6">
            <ShareReport
              copy={copy}
              analysis={analysis}
              checkedText={checkedText}
              selectedAction={selectedAction}
            />
          </div>
        </div>

        <div className="contents lg:block lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:sticky lg:top-6 lg:space-y-6">
          <div className="max-lg:order-3">
            <YourMessage
              copy={copy}
              checkedText={checkedText}
              positiveFindings={positiveFindings}
              onEditAgain={onEditAgain}
              onCheckAnother={onCheckAnother}
            />
          </div>

          <div className="max-lg:order-5">
            <LinksChecked copy={copy} linksChecked={linksChecked} />
          </div>
        </div>
      </div>
    </div>
  );
}
