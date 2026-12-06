"use client";

import { useId } from "react";
import type { Copy, UiLanguage, ViewMode } from "@/content/types";
import { ShieldMarkIcon } from "@/components/ui/Icons";

export interface HeaderProps {
  copy: Copy;
  language?: UiLanguage;
  mode?: ViewMode;
  onLanguageChange?: (lang: UiLanguage) => void;
  onModeToggle?: () => void;
}

export function Header({
  copy,
  language = "en",
  mode = "standard",
  onLanguageChange,
  onModeToggle,
}: HeaderProps) {
  const selectId = useId();
  const isSimple = mode === "simple";

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex min-h-[64px] max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <ShieldMarkIcon className="h-7 w-7 shrink-0 text-primary" />
          <div>
            <span className="block text-[1.1rem] font-bold leading-tight text-text">
              {copy.header.wordmark}
            </span>
            <span className="block text-[0.82rem] text-text-secondary leading-tight">
              {copy.header.tagline}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[0.94rem]">
          <nav aria-label="Primary navigation" className="flex items-center gap-4">
            <a
              href="#how-it-works"
              className="inline-flex min-h-[44px] items-center font-semibold text-primary hover:text-primary-hover hover:underline"
            >
              {copy.header.howItWorksLink}
            </a>
            <a
              href="#privacy-footer"
              className="inline-flex min-h-[44px] items-center font-semibold text-primary hover:text-primary-hover hover:underline"
            >
              {copy.header.privacyLink}
            </a>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={selectId} className="sr-only">
              {copy.header.languageLabel}
            </label>
            <select
              id={selectId}
              aria-label={copy.header.languageLabel}
              value={language}
              onChange={(event) => onLanguageChange?.(event.target.value as UiLanguage)}
              className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-1.5 text-[0.9rem] font-semibold text-text cursor-pointer"
            >
              <option value="en" lang="en">
                {copy.header.languageNames.en}
              </option>
              <option value="hi" lang="hi">
                {copy.header.languageNames.hi}
              </option>
              <option value="mr" lang="mr">
                {copy.header.languageNames.mr}
              </option>
            </select>

            <button
              type="button"
              aria-pressed={isSimple}
              onClick={() => onModeToggle?.()}
              className={`inline-flex items-center justify-center min-h-[44px] rounded-[var(--radius-control)] border px-3.5 py-1.5 text-[0.9rem] font-semibold cursor-pointer ${
                isSimple
                  ? "border-primary bg-primary text-primary-text"
                  : "border-control-border bg-surface text-text hover:bg-surface-muted"
              }`}
            >
              {copy.header.simpleViewLabel}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
