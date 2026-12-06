"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { enCopy } from "@/content/en";
import { loadUiCopy } from "@/content/loader";
import type { Copy, UiLanguage, ViewMode } from "@/content/types";
import { Analyzer } from "@/components/analyzer/Analyzer";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { readPreferences, savePreferences, type UiPreferences } from "@/lib/preferences";

export interface AppShellProps {
  maxInputChars?: number;
}

const SERVER_PREFS: UiPreferences = { language: "en", mode: "standard" };
const prefListeners = new Set<() => void>();
let clientPrefsCache: UiPreferences | null = null;

function subscribeToPrefs(callback: () => void): () => void {
  prefListeners.add(callback);
  return () => {
    prefListeners.delete(callback);
  };
}

function getClientPrefsSnapshot(): UiPreferences {
  if (clientPrefsCache === null) {
    clientPrefsCache = readPreferences();
  }
  return clientPrefsCache;
}

function getServerPrefsSnapshot(): UiPreferences {
  return SERVER_PREFS;
}

function updateStoredPrefs(next: UiPreferences): void {
  clientPrefsCache = next;
  savePreferences(next);
  for (const listener of prefListeners) {
    listener();
  }
}

export function AppShell({ maxInputChars = 5000 }: AppShellProps) {
  const prefs = useSyncExternalStore(
    subscribeToPrefs,
    getClientPrefsSnapshot,
    getServerPrefsSnapshot,
  );
  const { language, mode } = prefs;
  const [copyByLang, setCopyByLang] = useState<Partial<Record<UiLanguage, Copy>>>({ en: enCopy });

  useEffect(() => {
    if (copyByLang[language]) return;
    let active = true;
    void loadUiCopy(language).then((loaded) => {
      if (active) {
        setCopyByLang((prev) => ({ ...prev, [language]: loaded }));
      }
    });
    return () => {
      active = false;
    };
  }, [copyByLang, language]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
      if (mode === "simple") {
        document.documentElement.dataset.simpleMode = "true";
      } else {
        delete document.documentElement.dataset.simpleMode;
      }
    }
  }, [language, mode]);

  const handleLanguageChange = useCallback(
    (nextLang: UiLanguage) => {
      updateStoredPrefs({ language: nextLang, mode });
    },
    [mode],
  );

  const handleModeToggle = useCallback(() => {
    const nextMode: ViewMode = mode === "simple" ? "standard" : "simple";
    updateStoredPrefs({ language, mode: nextMode });
  }, [language, mode]);

  const activeCopy = copyByLang[language] ?? enCopy;
  const containerWidthClass = mode === "simple" ? "max-w-[760px]" : "max-w-[1120px]";

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        copy={activeCopy}
        language={language}
        mode={mode}
        onLanguageChange={handleLanguageChange}
        onModeToggle={handleModeToggle}
      />
      <main
        id="main"
        tabIndex={-1}
        className={`flex-1 mx-auto w-full ${containerWidthClass} px-4 py-8 sm:px-6 sm:py-10 focus:outline-none`}
      >
        <Analyzer maxInputChars={maxInputChars} mode={mode} language={language} copy={activeCopy} />
      </main>
      <Footer copy={activeCopy} />
    </div>
  );
}
