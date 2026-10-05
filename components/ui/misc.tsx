"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CopyButton } from "./actions";
import { inputClass } from "./input";

export interface TabsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  items: readonly { value: T; label: ReactNode; icon?: ReactNode }[];
  className?: string;
}

/** Underline tabs for switching between views of one tool. */
export function Tabs<T extends string>({ value, onChange, items, className }: TabsProps<T>) {
  return (
    <div role="tablist" className={cn("flex gap-1 overflow-x-auto border-b border-zinc-200 dark:border-zinc-800", className)}>
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(it.value)}
            className={cn(
              "-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors [&_svg]:size-4",
              active
                ? "border-zinc-900 text-zinc-900 dark:border-white dark:text-white"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200",
            )}
          >
            {it.icon}
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

export interface CodeBlockProps {
  code: string;
  label?: ReactNode;
  maxHeight?: number;
  wrap?: boolean;
  copy?: boolean;
  className?: string;
}

/** Read-only monospace output with a copy button. */
export function CodeBlock({ code, label, maxHeight = 420, wrap = false, copy = true, className }: CodeBlockProps) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800", className)}>
      {(label || copy) && (
        <div className="flex items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
          {copy && <CopyButton text={code} variant="ghost" size="sm" disabled={!code} />}
        </div>
      )}
      <pre
        className={cn(
          "overflow-auto bg-white p-3 font-mono text-[13px] leading-relaxed text-zinc-800 dark:bg-zinc-950 dark:text-zinc-200",
          wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre",
        )}
        style={{ maxHeight }}
      >
        {code || <span className="text-zinc-400">Output appears here.</span>}
      </pre>
    </div>
  );
}

export interface ColorFieldProps {
  value: string;
  onChange: (hex: string) => void;
  id?: string;
  className?: string;
}

/** Native color picker + hex text box. Value is "#rrggbb". */
export function ColorField({ value, onChange, id, className }: ColorFieldProps) {
  const safe = /^#[0-9a-f]{6}$/i.test(value) ? value : "#000000";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <input
        type="color"
        aria-label="Pick a color"
        value={safe}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-12 shrink-0 cursor-pointer rounded-[10px] border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-950"
      />
      <input
        id={id}
        type="text"
        value={value}
        spellCheck={false}
        onChange={(e) => {
          const v = e.target.value.trim();
          onChange(v.startsWith("#") ? v : `#${v}`);
        }}
        className={cn(inputClass, "font-mono uppercase")}
        maxLength={7}
      />
    </div>
  );
}
