"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { UiLanguage } from "@/content/types";

export interface UseReadAloudOptions {
  readonly language: UiLanguage;
  readonly speechText: string;
}

export interface UseReadAloudResult {
  readonly supported: boolean;
  readonly speaking: boolean;
  readonly toggle: () => void;
  readonly stop: () => void;
}

const EMPTY_VOICES: readonly SpeechSynthesisVoice[] = [];
let cachedVoices: readonly SpeechSynthesisVoice[] = EMPTY_VOICES;

function subscribeToVoices(callback: () => void): () => void {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !window.speechSynthesis) {
    return () => {};
  }
  const synth = window.speechSynthesis;
  const onChange = () => {
    cachedVoices = synth.getVoices();
    callback();
  };
  cachedVoices = synth.getVoices();
  synth.addEventListener?.("voiceschanged", onChange);
  return () => {
    synth.removeEventListener?.("voiceschanged", onChange);
  };
}

function getClientVoicesSnapshot(): readonly SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !window.speechSynthesis) {
    return EMPTY_VOICES;
  }
  const latest = window.speechSynthesis.getVoices();
  if (latest.length !== cachedVoices.length) {
    cachedVoices = latest;
  }
  return cachedVoices;
}

function getServerVoicesSnapshot(): readonly SpeechSynthesisVoice[] {
  return EMPTY_VOICES;
}

function findMatchingVoice(
  voices: readonly SpeechSynthesisVoice[],
  language: UiLanguage,
): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") {
    return null;
  }
  const prefix = language.toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase() === prefix);
  if (exact) return exact;
  return (
    voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith(`${prefix}-`) ||
        v.lang.toLowerCase().startsWith(`${prefix}_`),
    ) ?? null
  );
}

export function useReadAloud({ language, speechText }: UseReadAloudOptions): UseReadAloudResult {
  const voices = useSyncExternalStore(
    subscribeToVoices,
    getClientVoicesSnapshot,
    getServerVoicesSnapshot,
  );
  const voice = findMatchingVoice(voices, language);
  const [speakingTextKey, setSpeakingTextKey] = useState<string | null>(null);
  const activeKey = `${language}::${speechText}`;
  const speaking = speakingTextKey === activeKey;

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingTextKey(null);
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [language, speechText]);

  const toggle = useCallback(() => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      !window.speechSynthesis ||
      typeof window.SpeechSynthesisUtterance === "undefined" ||
      !voice
    ) {
      return;
    }

    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeakingTextKey(null);
      return;
    }

    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(speechText);
    utterance.voice = voice;
    utterance.lang = voice.lang || language;
    utterance.onend = () => setSpeakingTextKey((cur) => (cur === activeKey ? null : cur));
    utterance.onerror = () => setSpeakingTextKey((cur) => (cur === activeKey ? null : cur));

    setSpeakingTextKey(activeKey);
    synth.speak(utterance);
  }, [activeKey, language, speaking, speechText, voice]);

  return {
    supported: voice !== null,
    speaking,
    toggle,
    stop,
  };
}
