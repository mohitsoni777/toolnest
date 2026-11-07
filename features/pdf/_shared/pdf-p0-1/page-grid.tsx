"use client";

import { useState, type ReactNode } from "react";
import { Check, Trash2, ZoomIn } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { cn } from "@/lib/cn";
import { thumbFitScale } from "./geometry";
import { applySelectionPreset, clickSelection, formatIndexRanges, parsePageSelection, type SelectionPreset } from "./ranges";
import type { PdfPageSize } from "./use-pdf-file";

/** A page thumbnail that can be shown rotated (clockwise degrees) without overflowing its cell. */
export function PageThumb({ src, size, rotation = 0 }: { src: string | null; size: PdfPageSize | null; rotation?: number }) {
  if (!src) return <span className="h-3/4 w-1/2 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" aria-hidden />;
  const aspect = size ? size.width / size.height : 0.75;
  const scale = thumbFitScale(aspect, rotation);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      className="max-h-full max-w-full select-none object-contain shadow-sm ring-1 ring-black/5 transition-transform duration-200"
      style={rotation ? { transform: `rotate(${rotation}deg) scale(${scale})` } : undefined}
    />
  );
}

export interface PageCardProps {
  index: number;
  thumb: string | null;
  size: PdfPageSize | null;
  rotation?: number;
  selected?: boolean;
  /** "check" shows a tick; "delete" shows the page as marked for removal. */
  mark?: "check" | "delete";
  label?: ReactNode;
  badge?: ReactNode;
  ariaLabel?: string;
  onClick?: (e: { shiftKey: boolean }) => void;
  onPreview?: () => void;
  /** Small buttons shown over the bottom of the thumbnail (kept outside the select button). */
  actions?: ReactNode;
  disabled?: boolean;
}

export function PageCard({ index, thumb, size, rotation, selected, mark = "check", label, badge, ariaLabel, onClick, onPreview, actions, disabled }: PageCardProps) {
  const del = mark === "delete" && selected;
  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled || !onClick}
        aria-pressed={onClick ? Boolean(selected) : undefined}
        aria-label={ariaLabel ?? `Page ${index + 1}`}
        onClick={(e) => onClick?.({ shiftKey: e.shiftKey })}
        className={cn(
          "flex w-full flex-col gap-1.5 rounded-xl border bg-white p-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 disabled:cursor-default dark:bg-zinc-900",
          !selected && "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600",
          selected && !del && "border-zinc-900 ring-1 ring-zinc-900 dark:border-white dark:ring-white",
          del && "border-red-500 ring-1 ring-red-500 dark:border-red-500",
        )}
      >
        <span className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800/70">
          <PageThumb src={thumb} size={size} rotation={rotation} />
          {del && (
            <span className="absolute inset-0 flex items-center justify-center bg-red-500/25 text-red-700 dark:bg-red-500/30 dark:text-red-200">
              <Trash2 className="size-6" aria-hidden />
            </span>
          )}
          {selected && !del && (
            <span className="absolute left-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-zinc-900 text-white shadow dark:bg-white dark:text-zinc-900">
              <Check className="size-3.5" aria-hidden />
            </span>
          )}
          {badge}
        </span>
        <span className={cn("flex min-h-4 items-center justify-between gap-1 px-0.5 text-[11px] font-medium tabular-nums text-zinc-600 dark:text-zinc-400", del && "text-red-600 line-through dark:text-red-400")}>
          {label ?? `Page ${index + 1}`}
        </span>
      </button>
      {onPreview && (
        <button
          type="button"
          onClick={onPreview}
          aria-label={`Preview page ${index + 1}`}
          className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-md bg-white/90 text-zinc-700 shadow-sm ring-1 ring-black/5 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:bg-zinc-900"
        >
          <ZoomIn className="size-4" aria-hidden />
        </button>
      )}
      {actions ? <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-1">{actions}</div> : null}
    </div>
  );
}

/** Small round icon button for PageCard actions. */
export function CardAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-7 items-center justify-center rounded-md bg-white/90 text-zinc-700 shadow-sm ring-1 ring-black/5 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:bg-zinc-900 [&_svg]:size-4"
    >
      {children}
    </button>
  );
}

export const GRID_CLASS = "grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6";

export interface PageGridProps {
  count: number;
  thumbs: (string | null)[];
  sizes: (PdfPageSize | null)[];
  selected?: ReadonlySet<number>;
  /** Called with the new selection after a click or shift-click. Omit for a read-only grid. */
  onSelect?: (next: Set<number>) => void;
  mark?: "check" | "delete";
  rotation?: (i: number) => number;
  label?: (i: number) => ReactNode;
  badge?: (i: number) => ReactNode;
  onPreview?: (i: number) => void;
  actions?: (i: number) => ReactNode;
  /** Overrides plain clicks (e.g. "split before this page"). */
  onPageClick?: (i: number) => void;
  ariaLabel?: (i: number, selected: boolean) => string;
  className?: string;
}

/** Responsive grid of page thumbnails; click to select, shift-click to select a run of pages. */
export function PageGrid({ count, thumbs, sizes, selected, onSelect, mark, rotation, label, badge, onPreview, actions, onPageClick, ariaLabel, className }: PageGridProps) {
  const [anchor, setAnchor] = useState<number | null>(null);
  const sel = selected ?? new Set<number>();
  return (
    <div className={cn("max-h-[min(72vh,760px)] overflow-y-auto overscroll-contain rounded-xl border border-zinc-200 bg-zinc-50/60 p-2 dark:border-zinc-800 dark:bg-zinc-950/40", className)}>
      <ul className={GRID_CLASS} aria-label="Pages">
        {Array.from({ length: count }, (_, i) => {
          const isSel = sel.has(i);
          return (
            <li key={i}>
              <PageCard
                index={i}
                thumb={thumbs[i] ?? null}
                size={sizes[i] ?? null}
                rotation={rotation?.(i)}
                selected={isSel}
                mark={mark}
                label={label?.(i)}
                badge={badge?.(i)}
                ariaLabel={ariaLabel?.(i, isSel)}
                onPreview={onPreview ? () => onPreview(i) : undefined}
                actions={actions?.(i)}
                onClick={
                  onPageClick
                    ? () => onPageClick(i)
                    : onSelect
                      ? (e) => {
                          onSelect(clickSelection(sel, i, e.shiftKey, anchor));
                          setAnchor(i);
                        }
                      : undefined
                }
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const PRESETS: { value: SelectionPreset; label: string }[] = [
  { value: "all", label: "All" },
  { value: "none", label: "None" },
  { value: "odd", label: "Odd" },
  { value: "even", label: "Even" },
  { value: "invert", label: "Invert" },
];

/** Quick selection buttons plus a "3 of 12 selected" count. */
export function SelectionBar({
  total,
  selected,
  onChange,
  noun = "selected",
  children,
}: {
  total: number;
  selected: ReadonlySet<number>;
  onChange: (next: Set<number>) => void;
  noun?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-medium tabular-nums text-zinc-600 dark:text-zinc-400">
        {selected.size} of {total} {noun}
      </span>
      {PRESETS.map((p) => (
        <Button key={p.value} size="sm" variant="outline" onClick={() => onChange(applySelectionPreset(p.value, total, selected))}>
          {p.label}
        </Button>
      ))}
      {children}
    </div>
  );
}

/** Text box that shows the selection as ranges and accepts typed ranges ("1-3, 5, 8-"). */
export function PageRangeInput({
  id,
  total,
  selected,
  onChange,
  label = "Pages",
  hint = "Click thumbnails or type ranges like 1-3, 5, 8- (also odd, even, last).",
  placeholder = "e.g. 1-3, 5, 8-",
}: {
  id: string;
  total: number;
  selected: ReadonlySet<number>;
  onChange: (next: Set<number>) => void;
  label?: string;
  hint?: string;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shown = draft ?? formatIndexRanges(selected);
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error}>
      <Input
        id={id}
        value={shown}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          try {
            const pages = parsePageSelection(text, total);
            setError(null);
            onChange(new Set(pages.map((p) => p - 1)));
          } catch (err) {
            setError(err instanceof Error ? err.message : "Check the page numbers.");
          }
        }}
        onBlur={() => {
          if (!error) setDraft(null);
        }}
      />
    </Field>
  );
}
