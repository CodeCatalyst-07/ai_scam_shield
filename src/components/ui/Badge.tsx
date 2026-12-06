import type { HTMLAttributes } from "react";
import type { RiskLevel } from "@/core/types";

export type BadgeTone = "neutral" | RiskLevel;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  solid?: boolean;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-text border-border",
  low: "bg-risk-low-bg text-risk-low-text border-risk-low-border",
  caution: "bg-risk-caution-bg text-risk-caution-text border-risk-caution-border",
  likely: "bg-risk-likely-bg text-risk-likely-text border-risk-likely-border",
  critical: "bg-risk-critical-bg text-risk-critical-text border-risk-critical-border",
};

export function Badge({
  tone = "neutral",
  solid = false,
  className = "",
  children,
  ...props
}: BadgeProps) {
  const toneClass =
    tone === "critical" && solid
      ? "bg-risk-critical-badge-bg text-risk-critical-badge-text border-risk-critical-badge-bg"
      : TONE_CLASSES[tone];

  return (
    <span
      className={`inline-flex flex-wrap items-center gap-1.5 rounded-[var(--radius-pill)] border px-3 py-1.5 text-[0.85rem] font-semibold leading-snug ${toneClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
}
