"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { parseNumber } from "@/lib/format";

export const inputClass =
  "h-10 w-full min-w-0 rounded-[10px] border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 " +
  "transition-colors focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 " +
  "disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 " +
  "dark:placeholder:text-zinc-500 dark:focus:border-zinc-600";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...rest }: InputProps) {
  return <input className={cn(inputClass, className)} {...rest} />;
}

export interface NumberInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "prefix"> {
  value: number | null;
  onChange: (value: number | null) => void;
  /** Text shown inside the input on the left, e.g. "$". */
  prefix?: ReactNode;
  /** Text shown inside the input on the right, e.g. "kg". */
  suffix?: ReactNode;
  allowNegative?: boolean;
}

/**
 * Number field that lets people type freely ("1.", "-", "1,000") and reports a
 * number, or null when empty/invalid.
 */
export function NumberInput({
  value,
  onChange,
  prefix,
  suffix,
  allowNegative = true,
  className,
  min,
  max,
  ...rest
}: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value === null || Number.isNaN(value) ? "" : String(value));

  const commit = (text: string) => {
    const n = parseNumber(text);
    onChange(Number.isFinite(n) ? n : null);
  };

  return (
    <div className={cn("relative flex items-center", className)}>
      {prefix !== undefined && (
        <span className="pointer-events-none absolute left-3 text-sm text-zinc-500 dark:text-zinc-400">{prefix}</span>
      )}
      <input
        type="text"
        inputMode={allowNegative ? "text" : "decimal"}
        autoComplete="off"
        className={cn(inputClass, prefix !== undefined && "pl-8", suffix !== undefined && "pr-14", "tabular-nums")}
        value={shown}
        onChange={(e) => {
          const text = e.target.value;
          if (!/^[-+]?[\d,\s_]*\.?\d*(e[-+]?\d*)?$/i.test(text)) return;
          if (!allowNegative && text.startsWith("-")) return;
          setDraft(text);
          commit(text);
        }}
        onBlur={() => {
          setDraft(null);
          if (value !== null) {
            let v = value;
            if (min !== undefined && v < Number(min)) v = Number(min);
            if (max !== undefined && v > Number(max)) v = Number(max);
            if (v !== value) onChange(v);
          }
        }}
        aria-invalid={draft !== null && draft.trim() !== "" && !Number.isFinite(parseNumber(draft)) ? true : undefined}
        {...rest}
      />
      {suffix !== undefined && (
        <span className="pointer-events-none absolute right-3 max-w-[40%] truncate text-xs text-zinc-500 dark:text-zinc-400">
          {suffix}
        </span>
      )}
    </div>
  );
}
