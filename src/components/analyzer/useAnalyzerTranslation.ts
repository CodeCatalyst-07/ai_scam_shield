"use client";

import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { UiLanguage } from "@/content/types";
import type { InputKind } from "@/core/types";

export interface TranslationCacheEntry {
  readonly translated: AnalyzeResponse["translated"];
  readonly degraded: boolean;
}

export interface UsePostResultTranslationParams {
  status: "idle" | "loading" | "success" | "error";
  response: AnalyzeResponse | null;
  language: UiLanguage;
  checkedKind: InputKind;
  checkedText: string;
  checkedSenderHint: string;
  translationCache: Partial<Record<UiLanguage, TranslationCacheEntry>>;
  translationErrorLang: UiLanguage | null;
  translateAbortRef: MutableRefObject<AbortController | null>;
  setTranslationCache: Dispatch<SetStateAction<Partial<Record<UiLanguage, TranslationCacheEntry>>>>;
  setTranslationErrorLang: Dispatch<SetStateAction<UiLanguage | null>>;
}

/**
 * Fetches and caches ONLY the localized AI explanation (`translated`) when the user
 * switches UI language after results have already arrived.
 */
export function usePostResultTranslation({
  status,
  response,
  language,
  checkedKind,
  checkedText,
  checkedSenderHint,
  translationCache,
  translationErrorLang,
  translateAbortRef,
  setTranslationCache,
  setTranslationErrorLang,
}: UsePostResultTranslationParams): void {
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
    setTranslationCache,
    setTranslationErrorLang,
    status,
    translateAbortRef,
    translationCache,
    translationErrorLang,
  ]);
}
