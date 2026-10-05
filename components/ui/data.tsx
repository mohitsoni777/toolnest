import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  hint?: ReactNode;
  highlight?: boolean;
  className?: string;
}

/** One labeled result value. `highlight` makes it the primary answer. */
export function Stat({ label, value, unit, hint, highlight = false, className }: StatProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-xl border px-4 py-3",
        highlight
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
          : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60",
        className,
      )}
    >
      <span className={cn("text-xs font-medium", highlight ? "text-zinc-300 dark:text-zinc-600" : "text-zinc-500 dark:text-zinc-400")}>
        {label}
      </span>
      <span className={cn("break-words font-semibold tabular-nums", highlight ? "text-2xl sm:text-3xl" : "text-lg text-zinc-900 dark:text-zinc-50")}>
        {value}
        {unit && <span className={cn("ml-1 text-sm font-medium", highlight ? "opacity-80" : "text-zinc-500 dark:text-zinc-400")}>{unit}</span>}
      </span>
      {hint && <span className={cn("text-xs", highlight ? "text-zinc-300 dark:text-zinc-600" : "text-zinc-500 dark:text-zinc-400")}>{hint}</span>}
    </div>
  );
}

export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3", className)}>{children}</div>;
}

export interface SimpleTableProps {
  headers: ReactNode[];
  rows: ReactNode[][];
  /** Per-column alignment; numbers usually "right". */
  align?: ("left" | "right" | "center")[];
  footer?: ReactNode[];
  maxHeight?: number;
  caption?: ReactNode;
  className?: string;
  emptyText?: ReactNode;
}

export function SimpleTable({ headers, rows, align = [], footer, maxHeight, caption, className, emptyText = "No rows yet." }: SimpleTableProps) {
  const alignClass = (i: number) => (align[i] === "right" ? "text-right" : align[i] === "center" ? "text-center" : "text-left");
  return (
    <div className={cn("overflow-auto rounded-xl border border-zinc-200 dark:border-zinc-800", className)} style={maxHeight ? { maxHeight } : undefined}>
      <table className="w-full border-collapse text-sm">
        {caption && <caption className="px-3 py-2 text-left text-xs text-zinc-500">{caption}</caption>}
        <thead className="sticky top-0 z-10 bg-zinc-50 dark:bg-zinc-900">
          <tr>
            {headers.map((h, i) => (
              <th key={i} scope="col" className={cn("whitespace-nowrap border-b border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:text-zinc-300", alignClass(i))}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="px-3 py-6 text-center text-sm text-zinc-500">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((r, ri) => (
              <tr key={ri} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50/60 dark:border-zinc-800/70 dark:hover:bg-zinc-900/50">
                {r.map((c, ci) => (
                  <td key={ci} className={cn("px-3 py-2 tabular-nums text-zinc-800 dark:text-zinc-200", alignClass(ci))}>
                    {c}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
        {footer && (
          <tfoot className="bg-zinc-50 font-semibold dark:bg-zinc-900">
            <tr>
              {footer.map((f, i) => (
                <td key={i} className={cn("border-t border-zinc-200 px-3 py-2 tabular-nums dark:border-zinc-800", alignClass(i))}>
                  {f}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/** Two-column key/value list, e.g. file details or parsed fields. */
export function KeyValueList({ items, className }: { items: { label: ReactNode; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800", className)}>
      {items.map((it, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-3.5 py-2 text-sm">
          <dt className="text-zinc-500 dark:text-zinc-400">{it.label}</dt>
          <dd className="break-words font-medium text-zinc-900 dark:text-zinc-100">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
