"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { ExamplePrompt, KindChoice, UiLanguage } from "@/content/types";
import type { InputKind, UserAction } from "@/core/types";
import type { AnalyzeClientErrorCode } from "@/lib/analyzeClient";
import { detectKind } from "./detectKind";

export type AnalyzerStatus = "idle" | "loading" | "success" | "error";

export interface AnalyzerErrorState {
  readonly code: AnalyzeClientErrorCode;
  readonly retryAfterSeconds?: number;
}

export interface TranslationCacheEntry {
  readonly translated: AnalyzeResponse["translated"];
  readonly degraded: boolean;
}

export interface UseAnalyzerOptions {
  readonly maxInputChars: number;
  readonly language?: UiLanguage;
  readonly timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 25_000;

export function useAnalyzer({
  maxInputChars,
  language = "en",
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: UseAnalyzerOptions) {
  const [text, setTextState] = useState("");
  const [kindChoice, setKindChoice] = useState<KindChoice>("auto");
  const [senderHint, setSenderHint] = useState("");
  const [status, setStatus] = useState<AnalyzerStatus>("idle");
  const [response, setResponse] = useState<AnalyzeResponse | null>(null);
  const [checkedText, setCheckedText] = useState("");
  const [checkedKind, setCheckedKind] = useState<InputKind>("message");
  const [checkedSenderHint, setCheckedSenderHint] = useState("");
  const [error, setError] = useState<AnalyzerErrorState | null>(null);
  const [validationError, setValidationError] = useState<"empty" | "too_long" | null>(null);
  const [selectedAction, setSelectedAction] = useState<UserAction>("nothing_yet");
  const [translationCache, setTranslationCache] = useState<
    Partial<Record<UiLanguage, TranslationCacheEntry>>
  >({});
  const [translationErrorLang, setTranslationErrorLang] = useState<UiLanguage | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const translateAbortRef = useRef<AbortController | null>(null);

  const abortActive = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (translateAbortRef.current) {
      translateAbortRef.current.abort();
      translateAbortRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      abortActive();
    };
  }, [abortActive]);

  // Fetch and merge ONLY `translated` when switching to a new language after results arrive.
  useEffect(() => {
    if (
      status !== "success" ||
      !response ||
      response.modelSummary === null ||
      language === "en" ||
      translationCache[language] ||
      translationErrorLang === language
    ) {
      return;
    }

    if (translateAbortRef.current) {
      translateAbortRef.current.abort();
    }
    const controller = new AbortController();
    translateAbortRef.current = controller;

    void (async () => {
      const { checkText } = await import("@/lib/analyzeClient");
      const result = await checkText(
        {
          kind: checkedKind,
          text: checkedText,
          ...(checkedSenderHint ? { senderHint: checkedSenderHint } : {}),
          language,
        },
        { signal: controller.signal },
      );

      if (controller.signal.aborted) return;

      if (result.ok) {
        setTranslationErrorLang(null);
        setTranslationCache((prev) => ({
          ...prev,
          [language]: {
            translated: result.data.translated,
            degraded: result.data.meta.degraded.includes("translation_unavailable"),
          },
        }));
      } else {
        setTranslationErrorLang(language);
      }
    })();

    return () => {
      controller.abort();
    };
  }, [
    checkedKind,
    checkedSenderHint,
    checkedText,
    language,
    response,
    status,
    translationCache,
    translationErrorLang,
  ]);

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
    setCheckedSenderHint("");
    setSelectedAction("nothing_yet");
    setTranslationCache({});
    setTranslationErrorLang(null);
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
    setTranslationCache({});
    setTranslationErrorLang(null);

    const resolvedKind = kindChoice === "auto" ? detectKind(text) : kindChoice;
    const trimmedSender = senderHint.trim();

    const { checkText } = await import("@/lib/analyzeClient");

    const result = await checkText(
      {
        kind: resolvedKind,
        text,
        ...(trimmedSender ? { senderHint: trimmedSender } : {}),
        language,
      },
      { signal: controller.signal },
    );

    clearTimeout(timer);
    if (abortRef.current === controller) {
      abortRef.current = null;
    }

    if (controller.signal.aborted && !result.ok && result.code === "aborted") {
      setError({ code: "aborted" });
      setStatus("error");
      return "aborted";
    }

    if (result.ok) {
      setCheckedText(text);
      setCheckedKind(resolvedKind);
      setCheckedSenderHint(trimmedSender);
      setResponse(result.data);
      if (language !== "en") {
        setTranslationCache({
          [language]: {
            translated: result.data.translated,
            degraded: result.data.meta.degraded.includes("translation_unavailable"),
          },
        });
      }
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
  }, [abortActive, kindChoice, language, maxInputChars, senderHint, text, timeoutMs]);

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

  const cachedEntry = language === "en" ? undefined : translationCache[language];
  const activeTranslated = cachedEntry?.translated ?? null;
  const activeTranslationDegraded = Boolean(cachedEntry?.degraded);
  const translationError = language !== "en" && translationErrorLang === language;
  const isTranslating =
    status === "success" &&
    response !== null &&
    response.modelSummary !== null &&
    language !== "en" &&
    !cachedEntry &&
    !translationError;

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
    activeTranslated,
    activeTranslationDegraded,
    isTranslating,
    translationError,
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
