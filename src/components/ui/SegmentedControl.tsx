import { useId } from "react";

export interface SegmentOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

export interface SegmentedControlProps<T extends string> {
  name: string;
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly SegmentOption<T>[];
  disabled?: boolean;
}

export function SegmentedControl<T extends string>({
  name,
  label,
  value,
  onChange,
  options,
  disabled = false,
}: SegmentedControlProps<T>) {
  const legendId = useId();

  return (
    <fieldset aria-labelledby={legendId} className="m-0 border-0 p-0">
      <legend id={legendId} className="mb-2 block text-[0.9rem] font-semibold text-text">
        {label}
      </legend>
      <div
        role="radiogroup"
        aria-labelledby={legendId}
        className="flex flex-wrap gap-2 rounded-[var(--radius-control)] bg-surface-muted p-1.5 border border-border"
      >
        {options.map((opt) => {
          const checked = opt.value === value;
          return (
            <label
              key={opt.value}
              className={`relative flex-1 min-w-[7.5rem] inline-flex items-center justify-center min-h-[44px] px-3 py-2 rounded-[9px] text-[0.9rem] font-semibold transition-colors cursor-pointer select-none has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-focus has-[:focus-visible]:outline-offset-2 ${
                checked
                  ? "bg-primary text-primary-text shadow-xs"
                  : "bg-surface text-text border border-control-border hover:bg-bg"
              } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`.trim()}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                disabled={disabled}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              <span>{opt.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
