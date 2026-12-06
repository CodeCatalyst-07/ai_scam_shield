"use client";

import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { Copy, ViewMode } from "@/content/types";
import type { TacticLevel } from "@/core/types";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export interface TacticMeterProps {
  copy: Copy;
  tacticMeter: AnalyzeResponse["analysis"]["tacticMeter"];
  mode?: ViewMode;
}

const TACTIC_KEYS = [
  "urgency",
  "fear",
  "authority",
  "reward",
  "secrecy",
  "payment",
] as const;

const ACTIVE_BARS: Record<TacticLevel, number> = {
  none: 0,
  some: 2,
  strong: 3,
};

const LEVEL_TONE: Record<TacticLevel, "neutral" | "caution" | "likely"> = {
  none: "neutral",
  some: "caution",
  strong: "likely",
};

const BAR_ACTIVE_COLOR: Record<TacticLevel, string> = {
  none: "bg-border",
  some: "bg-risk-caution-text",
  strong: "bg-risk-likely-text",
};

export function TacticMeter({ copy, tacticMeter, mode = "standard" }: TacticMeterProps) {
  if (mode === "simple") {
    return null;
  }

  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-[1.2rem] font-bold text-text">{copy.tacticMeter.heading}</h2>
        <p className="text-[0.92rem] text-text-secondary">{copy.tacticMeter.intro}</p>
      </div>

      <ul className="space-y-3 list-none p-0 m-0">
        {TACTIC_KEYS.map((key) => {
          const item = tacticMeter[key];
          const filledBars = ACTIVE_BARS[item.level];

          return (
            <li
              key={key}
              className="rounded-[var(--radius-control)] border border-border bg-bg p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[0.98rem] font-bold text-text">
                  {copy.tacticMeter.labels[key]}
                </span>
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {[1, 2, 3].map((slot) => (
                      <span
                        key={slot}
                        data-active={slot <= filledBars ? "true" : "false"}
                        className={`h-2.5 w-6 rounded-full meter-bar ${
                          slot <= filledBars ? BAR_ACTIVE_COLOR[item.level] : "bg-border"
                        }`}
                      />
                    ))}
                  </div>
                  <Badge tone={LEVEL_TONE[item.level]}>{copy.tacticMeter.levels[item.level]}</Badge>
                </div>
              </div>
              <p className="text-[0.88rem] text-text-secondary">
                {copy.tacticMeter.descriptions[key]}
              </p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
