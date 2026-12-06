"use client";

import { useId, type FormEvent, type RefObject } from "react";
import type { Copy, ExamplePrompt, KindChoice, ViewMode } from "@/content/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { detectKind } from "./detectKind";

export interface AnalyzerFormProps {
  copy: Copy;
  text: string;
  kindChoice: KindChoice;
  senderHint: string;
  maxInputChars: number;
  isLoading: boolean;
  mode?: ViewMode;
  validationError: "empty" | "too_long" | null;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onTextChange: (value: string) => void;
  onKindChange: (value: KindChoice) => void;
  onSenderHintChange: (value: string) => void;
  onClear: () => void;
  onSelectExample: (example: ExamplePrompt) => void;
  onSubmit: () => void;
}

export function AnalyzerForm({
  copy,
  text,
  kindChoice,
  senderHint,
  maxInputChars,
  isLoading,
  mode = "standard",
  validationError,
  textareaRef,
  onTextChange,
  onKindChange,
  onSenderHintChange,
  onClear,
  onSelectExample,
  onSubmit,
}: AnalyzerFormProps) {
  const textareaId = useId();
  const textHintId = useId();
  const textErrorId = useId();
  const counterId = useId();
  const senderId = useId();
  const senderHintId = useId();

  const charCount = text.length;
  const isNearLimit = charCount >= Math.floor(maxInputChars * 0.9) && charCount <= maxInputChars;
  const isOverLimit = charCount > maxInputChars;
  const hasError = validationError !== null || isOverLimit;

  const errorText =
    validationError === "empty"
      ? copy.form.emptyError
      : isOverLimit || validationError === "too_long"
        ? copy.form.overLimitError.replace("{max}", String(maxInputChars))
        : null;

  const counterText = copy.form.counterFormat
    .replace("{count}", String(charCount))
    .replace("{max}", String(maxInputChars));

  const detectedLabel =
    kindChoice === "auto" && text.trim().length > 0
      ? copy.form.kindOptions.find((opt) => opt.value === detectKind(text))?.label
      : null;

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  const describedByIds = [textHintId, counterId, errorText ? textErrorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-8">
      <section className="max-w-[68ch] space-y-3">
        <h1 className="text-[clamp(1.65rem,2.6vw,2.15rem)] font-bold text-text">
          {copy.hero.heading}
        </h1>
        <p className="text-[1.05rem] text-text-secondary">{copy.hero.lead}</p>
      </section>

      <Card>
        <form onSubmit={handleFormSubmit} noValidate className="space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor={textareaId} className="text-[1rem] font-semibold text-text">
                {copy.form.textLabel}
              </label>
              {text.length > 0 && (
                <Button
                  variant="ghost"
                  size={mode === "simple" ? "lg" : "md"}
                  onClick={onClear}
                  disabled={isLoading}
                  className="px-3 min-h-[44px] text-[0.9rem]"
                >
                  {copy.form.clearButton}
                </Button>
              )}
            </div>

            <p id={textHintId} className="text-[0.9rem] text-text-secondary">
              {copy.form.textHint}
            </p>

            <textarea
              ref={textareaRef}
              id={textareaId}
              rows={8}
              value={text}
              disabled={isLoading}
              aria-invalid={hasError}
              aria-describedby={describedByIds}
              placeholder={copy.form.textPlaceholder}
              onChange={(event) => onTextChange(event.target.value)}
              className={`w-full rounded-[var(--radius-control)] border bg-surface px-4 py-3 text-[1rem] leading-[1.6] text-text placeholder:text-text-secondary/75 resize-y ${
                hasError ? "border-risk-likely-text bg-risk-likely-bg/30" : "border-control-border"
              }`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[0.88rem]">
              <div id={counterId} className="text-text-secondary tabular-nums">
                {counterText}
                {isNearLimit && (
                  <span role="status" className="ml-2 font-medium text-risk-caution-text">
                    {copy.form.nearLimitNote}
                  </span>
                )}
              </div>
            </div>

            {errorText && (
              <p
                id={textErrorId}
                role="alert"
                className="rounded-[var(--radius-control)] border border-risk-likely-border bg-risk-likely-bg px-3.5 py-2.5 text-[0.92rem] font-medium text-risk-likely-text"
              >
                {errorText}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <SegmentedControl
              name="input-kind"
              label={copy.form.kindLabel}
              value={kindChoice}
              options={copy.form.kindOptions}
              disabled={isLoading}
              onChange={onKindChange}
            />
            {detectedLabel && (
              <p className="text-[0.88rem] text-text-secondary">
                {copy.form.detectedLabel}{" "}
                <span className="font-semibold text-text">{detectedLabel}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor={senderId} className="block text-[0.95rem] font-semibold text-text">
              {copy.form.senderLabel}
            </label>
            <input
              id={senderId}
              type="text"
              maxLength={120}
              value={senderHint}
              disabled={isLoading}
              aria-describedby={senderHintId}
              placeholder={copy.form.senderPlaceholder}
              onChange={(event) => onSenderHintChange(event.target.value)}
              className="w-full min-h-[48px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2.5 text-[0.98rem] text-text placeholder:text-text-secondary/75"
            />
            <p id={senderHintId} className="text-[0.86rem] text-text-secondary">
              {copy.form.senderHint}
            </p>
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isLoading}
              className="w-full sm:w-auto sm:min-w-[210px]"
            >
              {isLoading ? copy.form.submittingButton : copy.form.submitButton}
            </Button>
          </div>
        </form>
      </Card>

      <section aria-labelledby="examples-heading" className="space-y-3">
        <div>
          <h2 id="examples-heading" className="text-[1.15rem] font-bold text-text">
            {copy.examples.heading}
          </h2>
          <p className="text-[0.92rem] text-text-secondary">{copy.examples.intro}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {copy.examples.items.map((example) => (
            <Chip
              key={example.id}
              selected={text === example.text}
              onClick={() => onSelectExample(example)}
            >
              {example.label}
            </Chip>
          ))}
        </div>
      </section>

      <section id="how-it-works" aria-labelledby="how-heading" className="space-y-4 scroll-mt-20">
        <h2 id="how-heading" className="text-[1.2rem] font-bold text-text">
          {copy.howItWorks.heading}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {copy.howItWorks.steps.map((step) => (
            <Card key={step.title} variant="muted" className="p-4 sm:p-5">
              <h3 className="text-[1rem] font-bold text-text">{step.title}</h3>
              <p className="mt-1.5 text-[0.92rem] text-text-secondary">{step.body}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
