import type { HTMLAttributes } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "muted";
}

export function Card({ variant = "default", className = "", children, ...props }: CardProps) {
  const base =
    variant === "muted"
      ? "bg-surface-muted border border-border rounded-[var(--radius-card)]"
      : "bg-surface border border-border rounded-[var(--radius-card)] shadow-[var(--shadow-card)]";

  return (
    <div className={`${base} p-5 sm:p-6 ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}
