"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Copy as CopyIcon, FileUp, Plus, Printer, Trash2 } from "lucide-react";
import { Alert, Button, Card, DownloadButton, Field, Select, Stat } from "@/components/ui";
import { inputClass } from "@/components/ui/input";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { CURRENCIES, formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { parseCsv, toCsv } from "@/lib/csv";
import { escapeHtml, printHtml } from "@/lib/doc-export";
import { cn } from "@/lib/cn";
import { randomId } from "@/lib/random";
import { formatOutput, type CalcOutput } from "./calculator";
import { ResultChart, type ChartSpec } from "./result-chart";

export type CellValue = string | number | boolean | null;
export type Row = { id: string } & Record<string, CellValue>;

export interface ColumnDef {
  key: string;
  label: string;
  type: "text" | "number" | "currency" | "percent" | "select" | "date" | "checkbox" | "computed";
  options?: string[];
  decimals?: number;
  /** Show a total in the footer. */
  sum?: boolean;
  /** CSS width, e.g. "8rem". */
  width?: string;
  placeholder?: string;
  default?: CellValue;
  /** For type "computed". */
  compute?: (row: Row) => number | string;
  computedFormat?: "number" | "currency" | "percent" | "text";
}

export interface TableToolProps {
  columns: ColumnDef[];
  /** Starting rows for first-time visitors (no ids needed). */
  initialRows?: Record<string, CellValue>[];
  storageKey: string;
  /** true or default code to show a currency picker. */
  currency?: boolean | string;
  /** Totals/insights shown above the table. */
  summary?: (rows: Row[], currency: string) => CalcOutput[];
  charts?: (rows: Row[]) => ChartSpec[];
  addLabel?: string;
  exportName?: string;
  emptyText?: string;
  /** Content under the table, given the rows. */
  renderExtra?: (rows: Row[], currency: string) => ReactNode;
}

function seedRows(initial: Record<string, CellValue>[] | undefined): Row[] {
  return (initial ?? []).map((r, i) => ({ id: `r${i + 1}`, ...r }));
}

function emptyRow(columns: ColumnDef[], id: string): Row {
  const r: Row = { id };
  for (const c of columns) {
    if (c.type === "computed") continue;
    r[c.key] = c.default ?? (c.type === "checkbox" ? false : c.type === "select" ? c.options?.[0] ?? "" : c.type === "text" || c.type === "date" ? "" : null);
  }
  return r;
}

function cellNumber(v: CellValue): number {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.replace(/[,\s]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export function TableTool({
  columns,
  initialRows,
  storageKey,
  currency,
  summary,
  charts,
  addLabel = "Add row",
  exportName,
  emptyText = "No rows yet. Add one to get started.",
  renderExtra,
}: TableToolProps) {
  const seeded = useMemo(() => seedRows(initialRows), [initialRows]);
  const [rows, setRows] = useLocalStorageState<Row[]>(`table:${storageKey}:rows`, seeded);
  const [cur, setCur] = useLocalStorageState<string>(`table:${storageKey}:currency`, typeof currency === "string" ? currency : "USD");
  const [importError, setImportError] = useState<string | null>(null);
  const newId = () => `n${randomId(12)}`;

  const update = (id: string, key: string, value: CellValue) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [key]: value } : r)));

  const fmt = (c: ColumnDef, v: number | string): string => {
    if (typeof v === "string") return v;
    const kind = c.type === "computed" ? c.computedFormat ?? "number" : c.type;
    if (kind === "currency") return formatCurrency(v, cur, { decimals: c.decimals ?? 2 });
    if (kind === "percent") return formatPercent(v, c.decimals ?? 2);
    return formatNumber(v, { decimals: c.decimals ?? 2 });
  };

  const valueOf = (c: ColumnDef, r: Row): number | string | boolean | null => (c.type === "computed" && c.compute ? c.compute(r) : r[c.key]);

  const totals = columns.map((c) => (c.sum ? rows.reduce((s, r) => s + cellNumber(valueOf(c, r) as CellValue), 0) : null));
  const stats = summary?.(rows, cur) ?? [];
  const chartSpecs = charts?.(rows) ?? [];
  const name = exportName ?? storageKey;

  const csv = () =>
    toCsv([
      columns.map((c) => c.label),
      ...rows.map((r) => columns.map((c) => {
        const v = valueOf(c, r);
        return typeof v === "boolean" ? (v ? "yes" : "no") : v;
      })),
    ]);

  const importCsv = async (file: File) => {
    try {
      const data = await parseCsv(await file.text());
      if (data.length < 2) throw new Error("The CSV needs a header row and at least one data row.");
      const header = data[0].map((h) => h.trim().toLowerCase());
      const idx = columns.map((c) => header.findIndex((h) => h === c.label.toLowerCase() || h === c.key.toLowerCase()));
      if (idx.every((i) => i < 0)) throw new Error(`No matching columns. Use these headers: ${columns.filter((c) => c.type !== "computed").map((c) => c.label).join(", ")}.`);
      const imported: Row[] = data.slice(1).map((line) => {
        const r = emptyRow(columns, newId());
        columns.forEach((c, ci) => {
          if (c.type === "computed" || idx[ci] < 0) return;
          const raw = (line[idx[ci]] ?? "").trim();
          r[c.key] =
            c.type === "checkbox" ? /^(1|true|yes|y|x|done)$/i.test(raw)
            : c.type === "number" || c.type === "currency" || c.type === "percent" ? (raw === "" ? null : cellNumber(raw))
            : raw;
        });
        return r;
      });
      setRows((rs) => [...rs, ...imported]);
      setImportError(null);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Could not read that CSV file.");
    }
  };

  const print = () => {
    const head = `<tr>${columns.map((c) => `<th>${escapeHtml(c.label)}</th>`).join("")}</tr>`;
    const body = rows
      .map((r) => `<tr>${columns.map((c) => {
        const v = valueOf(c, r);
        const text = typeof v === "boolean" ? (v ? "✓" : "") : v === null || v === "" ? "" : typeof v === "number" ? fmt(c, v) : String(v);
        return `<td>${escapeHtml(text)}</td>`;
      }).join("")}</tr>`)
      .join("");
    const foot = totals.some((t) => t !== null)
      ? `<tr>${columns.map((c, i) => `<td><strong>${totals[i] !== null ? escapeHtml(fmt(c, totals[i]!)) : i === 0 ? "Total" : ""}</strong></td>`).join("")}</tr>`
      : "";
    printHtml(name, `<h1>${escapeHtml(name)}</h1><table>${head}${body}${foot}</table>`);
  };

  return (
    <div className="flex flex-col gap-4">
      {(currency || stats.length > 0) && (
        <div className="flex flex-col gap-3">
          {currency && (
            <Field label="Currency" className="max-w-xs">
              <Select value={cur} onChange={setCur} options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))} />
            </Field>
          )}
          {stats.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((s) => (
                <Stat key={s.label} label={s.label} value={formatOutput(s, cur)} unit={s.unit} hint={s.hint} highlight={s.highlight} />
              ))}
            </div>
          )}
        </div>
      )}

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead className="bg-zinc-50 dark:bg-zinc-900">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} scope="col" style={c.width ? { width: c.width } : undefined} className="border-b border-zinc-200 px-2 py-2 text-left text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
                    {c.label}
                  </th>
                ))}
                <th className="w-[1%] border-b border-zinc-200 px-2 py-2 dark:border-zinc-800"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 1} className="px-3 py-8 text-center text-sm text-zinc-500">{emptyText}</td>
                </tr>
              )}
              {rows.map((r, ri) => (
                <tr key={r.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/70">
                  {columns.map((c) => {
                    const v = r[c.key];
                    const label = `${c.label}, row ${ri + 1}`;
                    let cell: ReactNode;
                    if (c.type === "computed") {
                      const out = c.compute ? c.compute(r) : "";
                      cell = <span className="block px-1 text-right tabular-nums font-medium text-zinc-900 dark:text-zinc-100">{typeof out === "number" ? fmt(c, out) : out}</span>;
                    } else if (c.type === "checkbox") {
                      cell = <input aria-label={label} type="checkbox" checked={Boolean(v)} onChange={(e) => update(r.id, c.key, e.target.checked)} className="size-4 accent-zinc-900 dark:accent-white" />;
                    } else if (c.type === "select") {
                      cell = (
                        <select aria-label={label} value={String(v ?? "")} onChange={(e) => update(r.id, c.key, e.target.value)} className={cn(inputClass, "h-9 px-2")}>
                          {(c.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                        </select>
                      );
                    } else if (c.type === "text" || c.type === "date") {
                      cell = <input aria-label={label} type={c.type === "date" ? "date" : "text"} value={String(v ?? "")} placeholder={c.placeholder} onChange={(e) => update(r.id, c.key, e.target.value)} className={cn(inputClass, "h-9 px-2")} />;
                    } else {
                      cell = (
                        <input
                          aria-label={label}
                          type="number"
                          step="any"
                          inputMode="decimal"
                          value={v === null || v === undefined ? "" : String(v)}
                          placeholder={c.placeholder}
                          onChange={(e) => update(r.id, c.key, e.target.value === "" ? null : Number(e.target.value))}
                          className={cn(inputClass, "h-9 px-2 text-right tabular-nums")}
                        />
                      );
                    }
                    return <td key={c.key} className="px-2 py-1.5 align-middle">{cell}</td>;
                  })}
                  <td className="whitespace-nowrap px-1 py-1.5">
                    <div className="flex">
                      <Button size="sm" variant="ghost" aria-label="Move up" icon={<ArrowUp />} disabled={ri === 0} onClick={() => setRows((rs) => { const n = [...rs]; [n[ri - 1], n[ri]] = [n[ri], n[ri - 1]]; return n; })} />
                      <Button size="sm" variant="ghost" aria-label="Move down" icon={<ArrowDown />} disabled={ri === rows.length - 1} onClick={() => setRows((rs) => { const n = [...rs]; [n[ri + 1], n[ri]] = [n[ri], n[ri + 1]]; return n; })} />
                      <Button size="sm" variant="ghost" aria-label="Duplicate row" icon={<CopyIcon />} onClick={() => setRows((rs) => { const n = [...rs]; n.splice(ri + 1, 0, { ...r, id: newId() }); return n; })} />
                      <Button size="sm" variant="ghost" aria-label="Delete row" icon={<Trash2 />} onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            {totals.some((t) => t !== null) && rows.length > 0 && (
              <tfoot className="bg-zinc-50 dark:bg-zinc-900">
                <tr>
                  {columns.map((c, i) => (
                    <td key={c.key} className="border-t border-zinc-200 px-3 py-2 text-right text-sm font-semibold tabular-nums dark:border-zinc-800">
                      {totals[i] !== null ? fmt(c, totals[i]!) : i === 0 ? <span className="block text-left">Total</span> : ""}
                    </td>
                  ))}
                  <td className="border-t border-zinc-200 dark:border-zinc-800" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Button icon={<Plus />} onClick={() => setRows((rs) => [...rs, emptyRow(columns, newId())])}>
          {addLabel}
        </Button>
        <DownloadButton size="md" label="CSV" filename={`${name}.csv`} mime="text/csv;charset=utf-8" text={csv} disabled={rows.length === 0} />
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-zinc-200 px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900">
          <FileUp className="size-4" /> Import CSV
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) importCsv(f); }} />
        </label>
        <Button variant="outline" icon={<Printer />} onClick={print} disabled={rows.length === 0}>
          Print
        </Button>
        <Button
          variant="ghost"
          icon={<Trash2 />}
          disabled={rows.length === 0}
          onClick={() => {
            if (window.confirm("Delete all rows? This cannot be undone.")) setRows([]);
          }}
        >
          Clear all
        </Button>
      </div>
      {importError && <Alert tone="error">{importError}</Alert>}

      {chartSpecs.map((spec, i) => (
        <Card key={i}>
          <ResultChart spec={spec} currency={cur} />
        </Card>
      ))}
      {renderExtra?.(rows, cur)}
      <p className="text-xs text-zinc-500 dark:text-zinc-400">Saved automatically in this browser. Nothing is uploaded.</p>
    </div>
  );
}
