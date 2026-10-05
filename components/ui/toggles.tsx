import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  id?: string;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, description, id, disabled }: SwitchProps) {
  return (
    <label
      htmlFor={id}
      className={cn("flex cursor-pointer items-start gap-3 select-none", disabled && "cursor-not-allowed opacity-60")}
    >
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
          checked ? "bg-zinc-900 dark:bg-white" : "bg-zinc-300 dark:bg-zinc-700",
        )}
      >
        <span
          className={cn(
            "inline-block size-4 rounded-full bg-white shadow transition-transform dark:bg-zinc-900",
            checked ? "translate-x-[18px]" : "translate-x-0.5",
          )}
        />
      </button>
      {(label || description) && (
        <span className="flex flex-col">
          {label && <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{label}</span>}
          {description && <span className="text-xs text-zinc-500 dark:text-zinc-400">{description}</span>}
        </span>
      )}
    </label>
  );
}

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({ checked, onChange, label, id, disabled, className }: CheckboxProps) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 select-none", disabled && "opacity-60", className)}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 cursor-pointer rounded border-zinc-300 accent-zinc-900 dark:border-zinc-700 dark:accent-white"
      />
      {label && <span className="text-sm text-zinc-800 dark:text-zinc-200">{label}</span>}
    </label>
  );
}

export interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  id?: string;
  disabled?: boolean;
  /** Formats the value shown at the right; return null to hide it. */
  format?: (v: number) => ReactNode;
  className?: string;
  "aria-label"?: string;
}

export function Slider({ value, onChange, min, max, step = 1, id, disabled, format, className, ...aria }: SliderProps) {
  const shown = format ? format(value) : value;
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-zinc-900 dark:accent-white"
        {...aria}
      />
      {shown !== null && (
        <span className="min-w-[3.5rem] text-right text-sm tabular-nums text-zinc-700 dark:text-zinc-300">{shown}</span>
      )}
    </div>
  );
}

export interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: ReactNode }[];
  size?: "sm" | "md";
  "aria-label"?: string;
  className?: string;
  fullWidth?: boolean;
}

/** Radio-style button group for 2–5 options. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = "md",
  className,
  fullWidth = false,
  ...aria
}: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      {...aria}
      className={cn(
        "inline-flex flex-wrap gap-1 rounded-[10px] bg-zinc-100 p-1 dark:bg-zinc-900",
        fullWidth && "flex w-full",
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
              size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm",
              fullWidth && "flex-1",
              active
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
