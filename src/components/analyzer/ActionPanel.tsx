"use client";

import { pickLocalized } from "@/content/loader";
import type { Copy, LocalizedNotes, LocalizedSteps, ViewMode } from "@/content/types";
import { buildActionPlan } from "@/core/advice/plan";
import type { RiskLevel, ScamType, UserAction } from "@/core/types";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { ExternalLinkIcon, PhoneIcon } from "@/components/ui/Icons";

export interface ActionPanelProps {
  copy: Copy;
  level: RiskLevel;
  scamType: ScamType;
  selectedAction: UserAction;
  onSelectAction: (action: UserAction) => void;
  mode?: ViewMode;
  hasBankBrand?: boolean;
  localizedSteps?: LocalizedSteps | undefined;
  channelNames?: LocalizedNotes["channelNames"] | undefined;
}

export function ActionPanel({
  copy,
  level,
  scamType,
  selectedAction,
  onSelectAction,
  mode = "standard",
  hasBankBrand = false,
  localizedSteps,
  channelNames,
}: ActionPanelProps) {
  const plan = buildActionPlan({
    level,
    scamType,
    action: selectedAction,
    mode,
    hasBankBrand,
  });

  const headline =
    mode === "simple"
      ? copy.actions.headlineSimpleByLevel[level]
      : copy.actions.headlineByLevel[level];

  const reassurance = copy.actions.reassuranceByAction[selectedAction];

  const selectedLabel =
    copy.actions.situationOptions.find((opt) => opt.value === selectedAction)?.label ??
    selectedAction;

  return (
    <Card className="space-y-5">
      <div className="space-y-1.5">
        <h2 className="text-[1.3rem] font-bold text-text">{copy.actions.heading}</h2>
        <p className="text-[0.98rem] font-medium text-text-secondary">{headline}</p>
      </div>

      <fieldset className="m-0 border-0 p-0 space-y-2.5">
        <legend className="text-[0.94rem] font-semibold text-text">
          {copy.actions.situationLegend}
        </legend>
        <div className="flex flex-wrap gap-2">
          {copy.actions.situationOptions.map((option) => (
            <Chip
              key={option.value}
              selected={selectedAction === option.value}
              onClick={() => onSelectAction(option.value)}
            >
              {option.label}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div aria-live="polite" className="sr-only">
        {selectedAction !== "nothing_yet"
          ? `${copy.actions.liveUpdatedAnnouncement} ${selectedLabel}.`
          : ""}
      </div>

      {reassurance && (
        <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted px-4 py-3 text-[0.95rem] font-medium text-text">
          {reassurance}
        </div>
      )}

      <ol className="space-y-3 list-none p-0 m-0">
        {plan.steps.map((step) => {
          const isFirst = step.order === 1;
          const localized = pickLocalized(localizedSteps, step.stepId, {
            standard: step.text,
            simple: step.text,
          });
          const stepText =
            mode === "simple" ? localized.value.simple : localized.value.standard;

          const resolvedChannelName =
            step.channel && channelNames
              ? pickLocalized(channelNames, step.channel.id, step.channel.name).value
              : step.channel?.name;

          return (
            <li
              key={step.stepId}
              className={`flex items-start gap-3.5 rounded-[var(--radius-control)] border p-3.5 sm:p-4 ${
                isFirst ? "border-primary bg-surface shadow-xs" : "border-border bg-bg"
              }`}
            >
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[0.9rem] font-bold text-primary-text"
              >
                {step.order}
              </span>
              <div className="flex-1 space-y-2">
                {isFirst && (
                  <div>
                    <Badge tone="neutral" className="border-primary/40 text-primary">
                      {mode === "simple"
                        ? copy.actions.simpleFirstBadge
                        : copy.actions.startHereBadge}
                    </Badge>
                  </div>
                )}
                <p
                  lang={localized.isFallbackEn ? "en" : undefined}
                  className={
                    isFirst
                      ? "text-[1.06rem] font-semibold text-text leading-[1.55]"
                      : "text-[0.98rem] font-medium text-text leading-[1.55]"
                  }
                >
                  {stepText}
                </p>
                {step.channel && (
                  <div className="flex flex-wrap items-center gap-2.5 text-[0.9rem]">
                    {step.channel.phone && (
                      <a
                        href={`tel:${step.channel.phone.replace(/\s+/g, "")}`}
                        className={`inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-control-border bg-surface px-4 py-2 font-semibold text-primary hover:bg-surface-muted no-underline ${
                          mode === "simple" ? "min-h-[56px]" : "min-h-[44px]"
                        }`}
                      >
                        <PhoneIcon />
                        <span>
                          {copy.actions.callLabelPrefix} {step.channel.phone}
                        </span>
                      </a>
                    )}
                    {step.channel.url && (
                      <a
                        href={step.channel.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-control-border bg-surface px-4 py-2 font-semibold text-primary hover:bg-surface-muted no-underline ${
                          mode === "simple" ? "min-h-[56px]" : "min-h-[44px]"
                        }`}
                      >
                        <ExternalLinkIcon />
                        <span>
                          {copy.actions.openLabelPrefix}: {resolvedChannelName}
                        </span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <p className="text-[0.88rem] text-text-secondary">{copy.actions.officialWarningNote}</p>
    </Card>
  );
}
