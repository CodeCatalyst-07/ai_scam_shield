import type { ButtonHTMLAttributes } from "react";

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export function Chip({
  selected = false,
  type = "button",
  className = "",
  children,
  ...props
}: ChipProps) {
  const stateClasses = selected
    ? "bg-primary text-primary-text border-primary"
    : "bg-surface text-text border-control-border hover:bg-surface-muted";

  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[var(--radius-pill)] border text-[0.9rem] font-medium transition-colors cursor-pointer ${stateClasses} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
