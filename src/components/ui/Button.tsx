import { forwardRef, type ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger-outline";
export type ButtonSize = "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-text border border-primary hover:bg-primary-hover hover:border-primary-hover disabled:opacity-55 disabled:hover:bg-primary",
  secondary:
    "bg-surface text-text border border-control-border hover:bg-surface-muted disabled:opacity-55",
  ghost:
    "bg-transparent text-primary border border-transparent hover:bg-surface-muted disabled:opacity-55",
  "danger-outline":
    "bg-surface text-risk-critical-text border border-control-border hover:bg-risk-critical-bg disabled:opacity-55",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-[48px] px-4 py-2.5 text-[0.95rem]",
  lg: "min-h-[56px] px-6 py-3.5 text-[1rem]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", type = "button", className = "", children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
});
