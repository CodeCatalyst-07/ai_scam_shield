"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { enCopy } from "@/content/en";
import type { Copy, UiLanguage, ViewMode } from "@/content/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AlertTriangleIcon } from "@/components/ui/Icons";
import { AnalyzerForm } from "./AnalyzerForm";
import { LoadingCard } from "./LoadingCard";
import { useAnalyzer, type AnalyzerErrorState, type AnalyzerStatus } from "./useAnalyzer";

const LazyResultsView = dynamic(() => import("./ResultsView"), {
  ssr: false,
});

export interface AnalyzerProps {
  maxInputChars?: number;
  mode?: ViewMode;
  language?: UiLanguage;
  copy?: Copy;
}

function resolveErrorMessage(copy: Copy, error: AnalyzerErrorState): string {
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

export function Analyzer({
  maxInputChars = 5000,
  mode = "standard",
  language = "en",
  copy = enCopy,
}: AnalyzerProps) {
  const state = useAnalyzer({ maxInputChars, language });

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
      requestAnimationFrame(() => {
        verdictHeadingRef.current?.focus();
      });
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
    void import("./ResultsView");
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

  const buttonSize = mode === "simple" ? "lg" : "md";

  if (state.status === "success" && state.response) {
    return (
      <LazyResultsView
        copy={copy}
        language={language}
        response={state.response}
        checkedText={state.checkedText}
        selectedAction={state.selectedAction}
        mode={mode}
        activeTranslated={state.activeTranslated}
        activeTranslationDegraded={state.activeTranslationDegraded}
        isTranslating={state.isTranslating}
        translationError={state.translationError}
        verdictHeadingRef={verdictHeadingRef}
        onSelectAction={state.setSelectedAction}
        onEditAgain={handleEditAgain}
        onCheckAnother={handleCheckAnother}
      />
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
            <Button variant="primary" size={buttonSize} onClick={handleSubmit}>
              {copy.errorState.retryButton}
            </Button>
            <Button variant="secondary" size={buttonSize} onClick={handleEditAgain}>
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
        mode={mode}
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
