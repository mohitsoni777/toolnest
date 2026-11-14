"use client";

import { useMemo, useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { Alert, Button, Card, CopyButton, DownloadButton, Field, Select, SimpleTable, Stat } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { useAfterMount } from "@/hooks/useClient";
import { CURRENCIES, formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { toCsv } from "@/lib/csv";
import { cn } from "@/lib/cn";
import { FieldsForm, defaultValues, fillToday, firstMissing, type FieldDef, type Values } from "./fields";
import { ResultChart, type ChartSpec } from "./result-chart";

export interface CalcOutput {
  label: string;
  value: number | string;
  /** Default "number" for numbers, "text" for strings. */
  format?: "number" | "integer" | "currency" | "percent" | "text";
  decimals?: number;
  unit?: string;
  hint?: string;
  /** The main answer; shown large. Mark exactly one. */
  highlight?: boolean;
}

export interface CalcTable {
  title?: string;
  columns: string[];
  rows: (string | number)[][];
  align?: ("left" | "right" | "center")[];
  maxHeight?: number;
}

export interface CalcResult {
  outputs?: CalcOutput[];
  table?: CalcTable;
  charts?: ChartSpec[];
  /** Short explanations of what the numbers mean. */
  notes?: string[];
  /** Worked steps (e.g. formula with the user's numbers). */
  steps?: string[];
  /** Input problem to show instead of results. */
  error?: string;
  /** Results are shown but with this caution. */
  warning?: string;
  extra?: ReactNode;
}

export interface CalculatorToolProps {
  fields: FieldDef[];
  /** Pure function of the inputs. Receives `currency` too when enabled. */
  compute: (values: Values & { currency: string }) => CalcResult;
  /** Persist inputs under this key (use the tool slug). */
  storageKey?: string;
  /** true or a default currency code ("INR") to show a currency picker. */
  currency?: boolean | string;
  /** Use the `currency` code as fixed and hide the picker (e.g. tools for one country's rules). */
  lockCurrency?: boolean;
  /** Shown in a "How it's calculated" section. */
  formula?: ReactNode;
  columns?: 1 | 2;
  resultsTitle?: string;
  /** Message while required inputs are empty. */
  placeholder?: ReactNode;
}

export function formatOutput(o: CalcOutput, currency: string): string {
  if (typeof o.value === "string") return o.value;
  const fmt = o.format ?? "number";
  if (fmt === "currency") return formatCurrency(o.value, currency, { decimals: o.decimals ?? 2 });
  if (fmt === "percent") return formatPercent(o.value, o.decimals ?? 2);
  if (fmt === "integer") return formatNumber(Math.round(o.value), { decimals: 0 });
  if (fmt === "text") return String(o.value);
  return formatNumber(o.value, { decimals: o.decimals ?? 2 });
}

export function CalculatorTool({
  fields,
  compute,
  storageKey,
  currency,
  lockCurrency,
  formula,
  columns = 2,
  resultsTitle = "Results",
  placeholder,
}: CalculatorToolProps) {
  const defaults = useMemo(() => {
    const d = defaultValues(fields);
    if (currency) d.currency = typeof currency === "string" ? currency : "USD";
    return d;
  }, [fields, currency]);

  const [stored, setStored, resetStored] = useLocalStorageState<Values>(`calc:${storageKey ?? "none"}`, defaults);
  const [local, setLocal] = useState<Values>(defaults);
  const values = storageKey ? { ...defaults, ...stored } : local;
  const setValues = (fn: (v: Values) => Values) => (storageKey ? setStored((p) => fn({ ...defaults, ...p })) : setLocal(fn));

  const hasToday = fields.some((f) => f.type === "date" && f.default === "today");
  useAfterMount(() => {
    if (hasToday) setValues((v) => fillToday(fields, v));
  });

  const cur = lockCurrency && typeof currency === "string" ? currency : String(values.currency ?? "USD");
  const missing = firstMissing(fields, values);

  const valuesKey = JSON.stringify(values);
  const result = useMemo<CalcResult | null>(() => {
    if (missing) return null;
    try {
      return compute({ ...(JSON.parse(valuesKey) as Values), currency: cur });
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Could not calculate with these inputs." };
    }
  }, [valuesKey, missing, cur, compute]);

  const outputs = result?.outputs ?? [];
  const main = outputs.find((o) => o.highlight);
  const rest = outputs.filter((o) => o !== main);

  const summary = () =>
    outputs.map((o) => `${o.label}: ${formatOutput(o, cur)}${o.unit ? ` ${o.unit}` : ""}`).join("\n");

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Card>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Inputs</h2>
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw />}
            onClick={() => {
              if (storageKey) resetStored();
              else setLocal(defaults);
              if (hasToday) setTimeout(() => setValues((v) => fillToday(fields, v)), 0);
            }}
          >
            Reset
          </Button>
        </div>
        {currency && !lockCurrency && (
          <Field label="Currency" className="mb-4">
            <Select value={cur} onChange={(c) => setValues((v) => ({ ...v, currency: c }))} options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))} />
          </Field>
        )}
        <FieldsForm fields={fields} values={values} columns={columns} onChange={(k, val) => setValues((v) => ({ ...v, [k]: val }))} />
      </Card>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{resultsTitle}</h2>
          {outputs.length > 0 && !result?.error && <CopyButton text={summary} label="Copy results" />}
        </div>

        {missing ? (
          <Alert tone="info">{placeholder ?? <>Enter <strong>{missing}</strong> to see the result.</>}</Alert>
        ) : result?.error ? (
          <Alert tone="error">{result.error}</Alert>
        ) : (
          <>
            {result?.warning && <Alert tone="warning">{result.warning}</Alert>}
            {main && <Stat highlight label={main.label} value={formatOutput(main, cur)} unit={main.unit} hint={main.hint} />}
            {rest.length > 0 && (
              <div className={cn("grid grid-cols-1 gap-3", rest.length > 1 && "sm:grid-cols-2")}>
                {rest.map((o) => (
                  <Stat key={o.label} label={o.label} value={formatOutput(o, cur)} unit={o.unit} hint={o.hint} />
                ))}
              </div>
            )}
            {result?.charts?.map((c, i) => (
              <Card key={i}>
                <ResultChart spec={c} currency={cur} />
              </Card>
            ))}
            {result?.extra}
            {result?.table && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{result.table.title ?? "Breakdown"}</p>
                  <DownloadButton
                    label="CSV"
                    filename={`${storageKey ?? "results"}.csv`}
                    mime="text/csv;charset=utf-8"
                    text={() => toCsv([result.table!.columns, ...result.table!.rows])}
                  />
                </div>
                <SimpleTable
                  headers={result.table.columns}
                  rows={result.table.rows.map((r) => r.map((c) => (typeof c === "number" ? formatNumber(c, { decimals: 2 }) : c)))}
                  align={result.table.align ?? result.table.columns.map((_, i) => (i === 0 ? "left" : "right"))}
                  maxHeight={result.table.maxHeight ?? 360}
                />
              </div>
            )}
            {result?.notes && result.notes.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
                {result.notes.map((n, i) => <li key={i}>{n}</li>)}
              </ul>
            )}
            {result?.steps && result.steps.length > 0 && (
              <Card>
                <p className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Step by step</p>
                <ol className="list-decimal space-y-1 pl-5 font-mono text-[13px] text-zinc-700 dark:text-zinc-300">
                  {result.steps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </Card>
            )}
          </>
        )}

        {formula && (
          <details className="rounded-xl border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
            <summary className="cursor-pointer font-medium text-zinc-800 dark:text-zinc-200">How it&apos;s calculated</summary>
            <div className="mt-2 space-y-2 leading-relaxed text-zinc-600 dark:text-zinc-400">{formula}</div>
          </details>
        )}
      </div>
    </div>
  );
}
