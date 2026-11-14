"use client";

import type { ReactNode } from "react";
import { CopyButton, DownloadButton, Stat } from "@/components/ui";
import { cn } from "@/lib/cn";

export interface Tile {
  label: string;
  value: ReactNode;
  unit?: ReactNode;
  hint?: ReactNode;
  highlight?: boolean;
}

/** A responsive grid of result tiles. */
export function Tiles({ items, className }: { items: Tile[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4", className)}>
      {items.map((t) => (
        <Stat key={t.label} label={t.label} value={t.value} unit={t.unit} hint={t.hint} highlight={t.highlight} />
      ))}
    </div>
  );
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Copy + download buttons for a text report, with an optional CSV download. */
export function ReportActions({ report, filename, csv, csvFilename, disabled }: { report: string; filename: string; csv?: string; csvFilename?: string; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <CopyButton text={report} label="Copy report" disabled={disabled} />
      <DownloadButton filename={filename} text={report} label="Download report" disabled={disabled} />
      {csv !== undefined && csvFilename && <DownloadButton filename={csvFilename} text={csv} mime="text/csv;charset=utf-8" label="Download CSV" disabled={disabled} />}
    </div>
  );
}

/** A thin horizontal bar showing a share between 0 and 1. */
export function ShareBar({ ratio }: { ratio: number }) {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <div className="h-2 w-full min-w-16 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800" aria-hidden>
      <div className="h-full rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
    </div>
  );
}
