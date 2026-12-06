"use client";

import { useEffect, useRef } from "react";
import { getCopy } from "@/content/en";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AlertTriangleIcon } from "@/components/ui/Icons";
import { ActionPanel } from "./ActionPanel";
import { AnalyzerForm } from "./AnalyzerForm";
import { LinksChecked } from "./LinksChecked";
import { LoadingCard } from "./LoadingCard";
import { ShareReport } from "./ShareReport";
import { TacticMeter } from "./TacticMeter";
import { VerdictCard } from "./VerdictCard";
import { WhyCards } from "./WhyCards";
import { YourMessage } from "./YourMessage";
import { useAnalyzer, type AnalyzerErrorState, type AnalyzerStatus } from "./useAnalyzer";

export interface AnalyzerProps {
  maxInputChars?: number;
  mode?: "standard" | "simple";
}

function resolveErrorMessage(copy: ReturnType<typeof getCopy>, error: AnalyzerErrorState): string {
  switch (error.code) {
    case "validation":
      return copy.errorState.messages.validation;
    case "too_long":
      return copy.errorState.messages.tooLong;
    case "rate_limit":
      return copy.errorState.messages.rateLimit.replace(
        "{seconds}",
        String(error.retryAfterSeconds ?? 60),
      );
    case "forbidden":
      return copy.errorState.messages.forbidden;
    case "aborted":
      return copy.errorState.messages.aborted;
    case "network":
      return copy.errorState.messages.network;
    case "server":
    default:
      return copy.errorState.messages.server;
  }
}

export function Analyzer({ maxInputChars = 5000, mode = "standard" }: AnalyzerProps) {
  const copy = getCopy();
  const state = useAnalyzer({ maxInputChars });

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const loadingRef = useRef<HTMLDivElement | null>(null);
  const verdictHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const errorHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const prevStatusRef = useRef<AnalyzerStatus>(state.status);

  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = state.status;
    if (prev === state.status) return;

    if (state.status === "loading") {
      loadingRef.current?.scrollIntoView?.({ block: "nearest" });
    } else if (state.status === "success") {
      verdictHeadingRef.current?.focus();
    } else if (state.status === "error") {
      errorHeadingRef.current?.focus();
    }
  }, [state.status]);

  function focusTextarea() {
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  }

  function handleSubmit() {
    void state.submit().then((outcome) => {
      if (outcome === "validation") {
        focusTextarea();
      }
    });
  }

  function handleClear() {
    state.clearAll();
    focusTextarea();
  }

  function handleEditAgain() {
    state.editCurrent();
    focusTextarea();
  }

  function handleCheckAnother() {
    state.startNew();
    focusTextarea();
  }

  if (state.status === "success" && state.response) {
    const { analysis, evidence, modelSummary, linksChecked, meta } = state.response;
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
        <VerdictCard
          copy={copy}
          analysis={analysis}
          degraded={meta.degraded}
          headingRef={verdictHeadingRef}
        />

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="space-y-6 lg:col-span-5 lg:sticky lg:top-6">
            <YourMessage
              copy={copy}
              checkedText={state.checkedText}
              positiveFindings={positiveFindings}
              onEditAgain={handleEditAgain}
              onCheckAnother={handleCheckAnother}
            />
            <LinksChecked copy={copy} linksChecked={linksChecked} />
          </div>

          <div className="space-y-6 lg:col-span-7">
            <ActionPanel
              copy={copy}
              level={analysis.level}
              scamType={analysis.scamType}
              selectedAction={state.selectedAction}
              onSelectAction={state.setSelectedAction}
              mode={mode}
              hasBankBrand={hasBankBrand}
            />
            <WhyCards
              copy={copy}
              positiveFindings={positiveFindings}
              negativeFindings={negativeFindings}
              modelEvidence={evidence}
              whatWouldChangeThis={analysis.whatWouldChangeThis}
              missingInfo={analysis.missingInfo}
              modelSummary={modelSummary}
              usedModel={meta.usedModel}
              checkedText={state.checkedText}
            />
            <TacticMeter copy={copy} tacticMeter={analysis.tacticMeter} />
            <ShareReport
              copy={copy}
              analysis={analysis}
              checkedText={state.checkedText}
              selectedAction={state.selectedAction}
            />
          </div>
        </div>
      </div>
    );
  }

  if (state.status === "error" && state.error) {
    const errorMessage = resolveErrorMessage(copy, state.error);
    return (
      <div className="space-y-6">
        <Card
          role="alert"
          className="max-w-[680px] border-risk-likely-border bg-risk-likely-bg/40 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangleIcon className="h-6 w-6 shrink-0 text-risk-likely-text mt-0.5" />
            <div className="space-y-1.5">
              <h1
                ref={errorHeadingRef}
                tabIndex={-1}
                className="text-[1.45rem] font-bold text-text focus:outline-none"
              >
                {copy.errorState.heading}
              </h1>
              <p className="text-[1rem] text-text">{errorMessage}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="primary" size="md" onClick={handleSubmit}>
              {copy.errorState.retryButton}
            </Button>
            <Button variant="secondary" size="md" onClick={handleEditAgain}>
              {copy.errorState.editButton}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {state.status === "loading" && (
        <div ref={loadingRef}>
          <LoadingCard copy={copy} onCancel={state.cancel} />
        </div>
      )}

      <AnalyzerForm
        copy={copy}
        text={state.text}
        kindChoice={state.kindChoice}
        senderHint={state.senderHint}
        maxInputChars={maxInputChars}
        isLoading={state.status === "loading"}
        validationError={state.validationError}
        textareaRef={textareaRef}
        onTextChange={state.setText}
        onKindChange={state.setKindChoice}
        onSenderHintChange={state.setSenderHint}
        onClear={handleClear}
        onSelectExample={state.loadExample}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
