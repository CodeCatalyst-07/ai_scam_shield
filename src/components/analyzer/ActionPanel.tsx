"use client";

import type { Copy } from "@/content/en";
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
  mode?: "standard" | "simple";
  hasBankBrand?: boolean;
}

export function ActionPanel({
  copy,
  level,
  scamType,
  selectedAction,
  onSelectAction,
  mode = "standard",
  hasBankBrand = false,
}: ActionPanelProps) {
  const plan = buildActionPlan({
    level,
    scamType,
    action: selectedAction,
    mode,
    hasBankBrand,
  });

  const selectedLabel =
    copy.actions.situationOptions.find((opt) => opt.value === selectedAction)?.label ??
    selectedAction;

  return (
    <Card className="space-y-5">
      <div className="space-y-1.5">
        <h2 className="text-[1.3rem] font-bold text-text">{copy.actions.heading}</h2>
        <p className="text-[0.98rem] font-medium text-text-secondary">{plan.headline}</p>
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

      {plan.reassurance && (
        <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted px-4 py-3 text-[0.95rem] font-medium text-text">
          {plan.reassurance}
        </div>
      )}

      <ol className="space-y-3 list-none p-0 m-0">
        {plan.steps.map((step) => {
          const isFirst = step.order === 1;
          return (
            <li
              key={step.stepId}
              className={`flex items-start gap-3.5 rounded-[var(--radius-control)] border p-3.5 sm:p-4 ${
                isFirst
                  ? "border-primary bg-surface shadow-xs"
                  : "border-border bg-bg"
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
                      {copy.actions.startHereBadge}
                    </Badge>
                  </div>
                )}
                <p
                  className={
                    isFirst
                      ? "text-[1.06rem] font-semibold text-text leading-[1.5]"
                      : "text-[0.98rem] font-medium text-text leading-[1.5]"
                  }
                >
                  {step.text}
                </p>
                {step.channel && (
                  <div className="flex flex-wrap items-center gap-2.5 text-[0.9rem]">
                    {step.channel.phone && (
                      <a
                        href={`tel:${step.channel.phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 min-h-[44px] rounded-[var(--radius-pill)] border border-control-border bg-surface px-3.5 py-1.5 font-semibold text-primary hover:bg-surface-muted no-underline"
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
                        className="inline-flex items-center gap-1.5 min-h-[44px] rounded-[var(--radius-pill)] border border-control-border bg-surface px-3.5 py-1.5 font-semibold text-primary hover:bg-surface-muted no-underline"
                      >
                        <ExternalLinkIcon />
                        <span>
                          {copy.actions.openLabelPrefix}: {step.channel.name}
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
