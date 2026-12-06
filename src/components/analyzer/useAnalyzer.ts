"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { KindChoice, ExamplePrompt } from "@/content/en";
import type { UserAction } from "@/core/types";
import type { AnalyzeClientErrorCode } from "@/lib/analyzeClient";
import { detectKind } from "./detectKind";

export type AnalyzerStatus = "idle" | "loading" | "success" | "error";

export interface AnalyzerErrorState {
  readonly code: AnalyzeClientErrorCode;
  readonly retryAfterSeconds?: number;
}

export interface UseAnalyzerOptions {
  readonly maxInputChars: number;
  readonly timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 25_000;

export function useAnalyzer({ maxInputChars, timeoutMs = DEFAULT_TIMEOUT_MS }: UseAnalyzerOptions) {
  const [text, setTextState] = useState("");
  const [kindChoice, setKindChoice] = useState<KindChoice>("auto");
  const [senderHint, setSenderHint] = useState("");
  const [status, setStatus] = useState<AnalyzerStatus>("idle");
  const [response, setResponse] = useState<AnalyzeResponse | null>(null);
  const [checkedText, setCheckedText] = useState("");
  const [error, setError] = useState<AnalyzerErrorState | null>(null);
  const [validationError, setValidationError] = useState<"empty" | "too_long" | null>(null);
  const [selectedAction, setSelectedAction] = useState<UserAction>("nothing_yet");

  const abortRef = useRef<AbortController | null>(null);

  const abortActive = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      abortActive();
    };
  }, [abortActive]);

  const setText = useCallback(
    (next: string) => {
      setTextState(next);
      if (validationError === "empty" && next.trim().length > 0) {
        setValidationError(null);
      } else if (validationError === "too_long" && next.length <= maxInputChars) {
        setValidationError(null);
      }
    },
    [maxInputChars, validationError],
  );

  const clearAll = useCallback(() => {
    abortActive();
    setTextState("");
    setSenderHint("");
    setKindChoice("auto");
    setValidationError(null);
    setError(null);
    setResponse(null);
    setCheckedText("");
    setSelectedAction("nothing_yet");
    setStatus("idle");
  }, [abortActive]);

  const loadExample = useCallback((example: ExamplePrompt) => {
    setTextState(example.text);
    setKindChoice(example.kind);
    setSenderHint(example.senderHint ?? "");
    setValidationError(null);
    setError(null);
    setStatus("idle");
  }, []);

  const submit = useCallback(async (): Promise<"ok" | "validation" | "error" | "aborted"> => {
    const trimmed = text.trim();
    if (!trimmed) {
      setValidationError("empty");
      return "validation";
    }
    if (text.length > maxInputChars) {
      setValidationError("too_long");
      return "validation";
    }

    abortActive();
    const controller = new AbortController();
    abortRef.current = controller;

    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);

    setValidationError(null);
    setError(null);
    setStatus("loading");
    setSelectedAction("nothing_yet");

    const resolvedKind = kindChoice === "auto" ? detectKind(text) : kindChoice;
    const trimmedSender = senderHint.trim();

    const { checkText } = await import("@/lib/analyzeClient");

    const result = await checkText(
      {
        kind: resolvedKind,
        text,
        ...(trimmedSender ? { senderHint: trimmedSender } : {}),
        language: "en",
      },
      { signal: controller.signal },
    );

    clearTimeout(timer);
    if (abortRef.current === controller) {
      abortRef.current = null;
    }

    // Ignore stale response if the user cancelled or started a new request.
    if (controller.signal.aborted && !result.ok && result.code === "aborted") {
      setError({ code: "aborted" });
      setStatus("error");
      return "aborted";
    }

    if (result.ok) {
      setCheckedText(text);
      setResponse(result.data);
      setError(null);
      setStatus("success");
      return "ok";
    }

    setError({
      code: result.code,
      ...(result.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: result.retryAfterSeconds }
        : {}),
    });
    setStatus("error");
    return "error";
  }, [abortActive, kindChoice, maxInputChars, senderHint, text, timeoutMs]);

  const cancel = useCallback(() => {
    abortActive();
    setStatus("idle");
    setError(null);
  }, [abortActive]);

  const editCurrent = useCallback(() => {
    setStatus("idle");
    setError(null);
  }, []);

  const startNew = useCallback(() => {
    clearAll();
  }, [clearAll]);

  return {
    text,
    kindChoice,
    senderHint,
    status,
    response,
    checkedText,
    error,
    validationError,
    selectedAction,
    setText,
    setKindChoice,
    setSenderHint,
    setSelectedAction,
    clearAll,
    loadExample,
    submit,
    cancel,
    editCurrent,
    startNew,
  };
}
