import { enCopy } from "./en";
import type { Copy, ResultsLocalePack, UiLanguage } from "./types";

const copyCache: Partial<Record<UiLanguage, Copy>> = {
  en: enCopy,
};

const resultsPackCache: Partial<Record<UiLanguage, ResultsLocalePack>> = {};

export async function loadUiCopy(lang: UiLanguage): Promise<Copy> {
  const cached = copyCache[lang];
  if (cached) return cached;

  if (lang === "hi") {
    const mod = await import("./hi");
    copyCache.hi = mod.hiCopy;
    return mod.hiCopy;
  }

  if (lang === "mr") {
    const mod = await import("./mr");
    copyCache.mr = mod.mrCopy;
    return mod.mrCopy;
  }

  return enCopy;
}

export async function loadResultsLocalePack(lang: UiLanguage): Promise<ResultsLocalePack> {
  const cached = resultsPackCache[lang];
  if (cached) return cached;

  if (lang === "hi") {
    const [stepsMod, findingsMod, notesMod] = await Promise.all([
      import("./steps.hi"),
      import("./findings.hi"),
      import("./notes.hi"),
    ]);
    const pack: ResultsLocalePack = {
      steps: stepsMod.hiSteps,
      findings: findingsMod.hiFindings,
      notes: notesMod.hiNotes,
    };
    resultsPackCache.hi = pack;
    return pack;
  }

  if (lang === "mr") {
    const [stepsMod, findingsMod, notesMod] = await Promise.all([
      import("./steps.mr"),
      import("./findings.mr"),
      import("./notes.mr"),
    ]);
    const pack: ResultsLocalePack = {
      steps: stepsMod.mrSteps,
      findings: findingsMod.mrFindings,
      notes: notesMod.mrNotes,
    };
    resultsPackCache.mr = pack;
    return pack;
  }

  const [stepsMod, findingsMod, notesMod] = await Promise.all([
    import("./steps.en"),
    import("./findings.en"),
    import("./notes.en"),
  ]);
  const pack: ResultsLocalePack = {
    steps: stepsMod.enSteps,
    findings: findingsMod.enFindings,
    notes: notesMod.enNotes,
  };
  resultsPackCache.en = pack;
  return pack;
}

export function pickLocalized<T>(
  record: Readonly<Record<string, T>> | undefined,
  key: string,
  fallback: T,
): { readonly value: T; readonly isFallbackEn: boolean } {
  if (record && Object.prototype.hasOwnProperty.call(record, key)) {
    const entry = record[key];
    if (entry !== undefined) {
      return { value: entry, isFallbackEn: false };
    }
  }
  return { value: fallback, isFallbackEn: true };
}
