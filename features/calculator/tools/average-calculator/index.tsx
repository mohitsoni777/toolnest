"use client";

import { useState, type ReactNode } from "react";
import { RotateCcw, Save, Trash2, Undo2 } from "lucide-react";
import { Alert, Button, Card, CopyButton, DownloadButton, SectionTitle, SimpleTable, Stat } from "@/components/ui";
import { FieldsForm, defaultValues, str, type FieldDef, type Values } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { toCsv } from "@/lib/csv";
import { formatValue, parseNumberList, parseWeightedPairs, simpleStats, weightedStats, type SimpleStats, type WeightedStats } from "./logic";

type Mode = "simple" | "weighted";

const fields: FieldDef[] = [
  {
    type: "segmented",
    key: "mode",
    label: "Type of average",
    default: "simple",
    width: "full",
    options: [
      { value: "simple", label: "Simple average" },
      { value: "weighted", label: "Weighted average" },
    ],
  },
  {
    type: "textarea",
    key: "numbers",
    label: "Numbers",
    default: "12, 15, 18, 22, 30",
    rows: 7,
    mono: true,
    width: "full",
    placeholder: "12, 15, 18, 22, 30",
    hint: "Separate numbers with commas, spaces or new lines, and use a dot for decimals. You can paste a column from a spreadsheet.",
    showIf: (v) => str(v, "mode") !== "weighted",
  },
  {
    type: "textarea",
    key: "pairs",
    label: "Values and weights, one pair per line",
    default: "85, 30\n92, 20\n78, 50",
    rows: 7,
    mono: true,
    width: "full",
    placeholder: "85, 30",
    hint: "Write each line as value, weight. Weights can be percentages, credits or hours; they don't have to add up to 100.",
    showIf: (v) => str(v, "mode") === "weighted",
  },
  {
    type: "select",
    key: "decimals",
    label: "Round results to",
    default: "auto",
    width: "full",
    options: [
      { value: "auto", label: "Automatic (up to 6 decimal places)" },
      { value: "0", label: "Whole numbers" },
      { value: "1", label: "1 decimal place" },
      { value: "2", label: "2 decimal places" },
      { value: "3", label: "3 decimal places" },
      { value: "4", label: "4 decimal places" },
    ],
  },
];

const DEFAULTS = defaultValues(fields);

interface HistoryEntry {
  id: string;
  mode: Mode;
  count: number;
  result: number;
  /** Decimal places chosen when it was saved, or null for automatic. */
  decimals: number | null;
  input: string;
  at: string;
}

/** Saved data comes from the browser, so check its shape before trusting it. */
function isHistoryEntry(x: unknown): x is HistoryEntry {
  if (typeof x !== "object" || x === null) return false;
  const e = x as HistoryEntry;
  return (
    typeof e.id === "string" &&
    (e.mode === "simple" || e.mode === "weighted") &&
    typeof e.count === "number" &&
    typeof e.result === "number" &&
    (e.decimals === null || typeof e.decimals === "number") &&
    typeof e.input === "string" &&
    typeof e.at === "string"
  );
}

type Analysis =
  | { kind: "error"; message: string }
  | { kind: "simple"; stats: SimpleStats; warnings: string[]; numbers: number[] }
  | { kind: "weighted"; stats: WeightedStats; warnings: string[] };

function analyze(mode: Mode, text: string): Analysis {
  if (mode === "weighted") {
    const parsed = parseWeightedPairs(text);
    if (!parsed.ok) return { kind: "error", message: parsed.error };
    try {
      return { kind: "weighted", stats: weightedStats(parsed.items), warnings: parsed.warnings };
    } catch (e) {
      return { kind: "error", message: e instanceof Error ? e.message : "These values can't be averaged." };
    }
  }
  const parsed = parseNumberList(text);
  if (!parsed.ok) return { kind: "error", message: parsed.error };
  return { kind: "simple", stats: simpleStats(parsed.items), warnings: parsed.warnings, numbers: parsed.items };
}

const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

export default function AverageCalculator() {
  const [stored, setStored, resetInputs] = useLocalStorageState<Values>("calculator-average-calculator:inputs", DEFAULTS);
  const [storedHistory, setHistory, clearHistory] = useLocalStorageState<HistoryEntry[]>("calculator-average-calculator:history", []);
  const [saved, setSaved] = useState(false);

  const history = Array.isArray(storedHistory) ? storedHistory.filter(isHistoryEntry) : [];
  const v: Values = { ...DEFAULTS, ...stored };
  const mode: Mode = str(v, "mode") === "weighted" ? "weighted" : "simple";
  const text = mode === "weighted" ? str(v, "pairs") : str(v, "numbers");
  const decimals = str(v, "decimals", "auto") === "auto" ? undefined : Number(str(v, "decimals"));
  const fmt = (x: number) => formatValue(x, decimals);
  const auto = (x: number) => formatValue(x);
  const analysis = analyze(mode, text);

  const resultValue = analysis.kind === "simple" ? analysis.stats.mean : analysis.kind === "weighted" ? analysis.stats.weightedMean : null;

  function save() {
    if (analysis.kind === "error" || resultValue === null) return;
    const at = new Date().toISOString();
    const entry: HistoryEntry = {
      id: `${at}-${history.length}`,
      mode,
      count: analysis.stats.count,
      result: resultValue,
      decimals: decimals ?? null,
      input: text.slice(0, 5000),
      at,
    };
    setHistory((saved) => {
      const h = Array.isArray(saved) ? saved.filter(isHistoryEntry) : [];
      return h[0] && h[0].mode === entry.mode && h[0].input === entry.input && h[0].decimals === entry.decimals ? h : [entry, ...h].slice(0, 30);
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  }

  function load(entry: HistoryEntry) {
    setStored((p) => ({ ...DEFAULTS, ...p, mode: entry.mode, [entry.mode === "weighted" ? "pairs" : "numbers"]: entry.input, decimals: entry.decimals === null ? "auto" : String(entry.decimals) }));
  }

  const summary = () => {
    if (analysis.kind === "simple") {
      const s = analysis.stats;
      return [
        `Average (mean): ${fmt(s.mean)}`,
        `Count: ${s.count}`,
        `Sum: ${fmt(s.sum)}`,
        `Median: ${fmt(s.median)}`,
        `Mode: ${s.modes.length ? s.modes.map(fmt).join(", ") : "none"}`,
        `Minimum: ${fmt(s.min)}`,
        `Maximum: ${fmt(s.max)}`,
        `Range: ${fmt(s.range)}`,
      ].join("\n");
    }
    if (analysis.kind === "weighted") {
      const s = analysis.stats;
      return [`Weighted average: ${fmt(s.weightedMean)}`, `Total weight: ${fmt(s.totalWeight)}`, `Sum of value × weight: ${fmt(s.weightedSum)}`, `Simple average (ignoring weights): ${fmt(s.simpleMean)}`].join("\n");
    }
    return "";
  };

  let results: ReactNode = null;
  if (analysis.kind === "error") {
    results = <Alert tone="error">{analysis.message}</Alert>;
  } else if (analysis.kind === "simple") {
    const s = analysis.stats;
    const listed = analysis.numbers.length <= 10 ? analysis.numbers.map((n) => auto(n)).join(" + ") : null;
    results = (
      <>
        <Stat highlight label="Average (mean)" value={fmt(s.mean)} hint={`of ${plural(s.count, "number")}`} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Stat label="Sum" value={fmt(s.sum)} />
          <Stat label="Count" value={s.count.toLocaleString("en-US")} />
          <Stat label="Median" value={fmt(s.median)} hint="the middle value when sorted" />
          <Stat
            label="Mode"
            value={s.modes.length ? s.modes.slice(0, 5).map(fmt).join(", ") + (s.modes.length > 5 ? "…" : "") : "None"}
            hint={s.modes.length ? `appears ${s.modeCount} times` : "every value is different"}
          />
          <Stat label="Minimum" value={fmt(s.min)} />
          <Stat label="Maximum" value={fmt(s.max)} />
          <Stat label="Range" value={fmt(s.range)} hint="maximum minus minimum" className="sm:col-span-2" />
        </div>
        <Card>
          <p className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Step by step</p>
          <ol className="list-decimal space-y-1 pl-5 font-mono text-[13px] text-zinc-700 dark:text-zinc-300">
            <li>{listed ? `Sum = ${listed} = ${auto(s.sum)}` : `Sum of all ${s.count.toLocaleString("en-US")} numbers = ${auto(s.sum)}`}</li>
            <li>Count = {s.count.toLocaleString("en-US")}</li>
            <li>
              Average = {auto(s.sum)} ÷ {s.count.toLocaleString("en-US")} = {auto(s.mean)}
            </li>
          </ol>
        </Card>
      </>
    );
  } else {
    const s = analysis.stats;
    const parts = s.rows.length <= 8 ? s.rows.map((r) => `${auto(r.value)}×${auto(r.weight)}`).join(" + ") : null;
    results = (
      <>
        <Stat highlight label="Weighted average" value={fmt(s.weightedMean)} hint={`of ${plural(s.count, "value")}`} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Stat label="Total weight" value={fmt(s.totalWeight)} />
          <Stat label="Sum of value × weight" value={fmt(s.weightedSum)} />
          <Stat label="Simple average" value={fmt(s.simpleMean)} hint="if every value counted equally" className="sm:col-span-2" />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">How each value contributes</p>
            <DownloadButton
              label="CSV"
              filename="weighted-average.csv"
              mime="text/csv;charset=utf-8"
              text={() => toCsv([["Value", "Weight", "Share of weight (%)", "Value x weight"], ...s.rows.map((r) => [r.value, r.weight, r.share, r.product])])}
            />
          </div>
          <SimpleTable
            headers={["Value", "Weight", "Share of weight", "Value × weight"]}
            rows={s.rows.map((r) => [auto(r.value), auto(r.weight), `${formatValue(r.share, 2)}%`, auto(r.product)])}
            footer={["Total", auto(s.totalWeight), "100%", auto(s.weightedSum)]}
            align={["right", "right", "right", "right"]}
            maxHeight={320}
          />
        </div>
        <Card>
          <p className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Step by step</p>
          <ol className="list-decimal space-y-1 pl-5 font-mono text-[13px] text-zinc-700 dark:text-zinc-300">
            <li>{parts ? `Σ(value × weight) = ${parts} = ${auto(s.weightedSum)}` : `Σ(value × weight) over ${s.count.toLocaleString("en-US")} lines = ${auto(s.weightedSum)}`}</li>
            <li>Σ(weight) = {auto(s.totalWeight)}</li>
            <li>
              Weighted average = {auto(s.weightedSum)} ÷ {auto(s.totalWeight)} = {auto(s.weightedMean)}
            </li>
          </ol>
        </Card>
      </>
    );
  }

  const warnings = analysis.kind === "error" ? [] : analysis.warnings;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Card>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Inputs</h2>
            <Button size="sm" variant="ghost" icon={<RotateCcw />} onClick={() => resetInputs()}>
              Reset
            </Button>
          </div>
          <FieldsForm fields={fields} values={v} columns={1} onChange={(k, val) => setStored((p) => ({ ...DEFAULTS, ...p, [k]: val }))} />
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Results</h2>
            {analysis.kind !== "error" && (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" icon={<Save />} onClick={save}>
                  {saved ? "Saved" : "Save to history"}
                </Button>
                <CopyButton text={summary} label="Copy results" />
              </div>
            )}
          </div>
          {warnings.map((w) => (
            <Alert key={w} tone="warning">
              {w}
            </Alert>
          ))}
          {results}
          <details className="rounded-xl border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
            <summary className="cursor-pointer font-medium text-zinc-800 dark:text-zinc-200">How it&apos;s calculated</summary>
            <div className="mt-2 space-y-2 leading-relaxed text-zinc-600 dark:text-zinc-400">
              <p>
                <strong>Average (mean)</strong> = sum of the numbers ÷ how many numbers there are. The <strong>median</strong> is the middle value of the sorted list (the
                mean of the two middle values when the count is even), and the <strong>mode</strong> is the value that appears most often.
              </p>
              <p>
                <strong>Weighted average</strong> = Σ(value × weight) ÷ Σ(weight). Values with a bigger weight pull the result towards them, as with course grades or
                portfolio returns.
              </p>
            </div>
          </details>
        </div>
      </div>

      <Card>
        <SectionTitle
          aside={
            <div className="flex flex-wrap items-center justify-end gap-1">
              <CopyButton
                text={() => history.map((h) => `${h.mode === "weighted" ? "Weighted average" : "Average"} of ${plural(h.count, h.mode === "weighted" ? "value" : "number")}: ${formatValue(h.result, h.decimals ?? undefined)}`).join("\n")}
                label="Copy"
                disabled={history.length === 0}
              />
              <Button size="sm" variant="ghost" icon={<Trash2 />} disabled={history.length === 0} onClick={() => clearHistory()}>
                Clear
              </Button>
            </div>
          }
        >
          Result history
        </SectionTitle>
        {history.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Press <strong>Save to history</strong> to keep a result. Saved results stay on this device only, and you can load their numbers back into the calculator.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {h.mode === "weighted" ? "Weighted average" : "Average"} of {plural(h.count, h.mode === "weighted" ? "value" : "number")}
                  </p>
                  <p className="truncate font-mono text-xs text-zinc-500 dark:text-zinc-400">{h.input.replace(/\s+/g, " ").slice(0, 80)}</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500">{new Date(h.at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">{formatValue(h.result, h.decimals ?? undefined)}</span>
                  <Button size="sm" variant="outline" icon={<Undo2 />} onClick={() => load(h)} aria-label={`Load the numbers for this result: ${formatValue(h.result, h.decimals ?? undefined)}`}>
                    Load
                  </Button>
                  <Button size="sm" variant="ghost" aria-label="Delete this result" onClick={() => setHistory((all) => all.filter((x) => x.id !== h.id))}>
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
