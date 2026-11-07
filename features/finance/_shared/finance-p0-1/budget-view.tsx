"use client";

import { useId, useState } from "react";
import { AlertTriangle, CheckCircle2, FileUp, Info, Plus, Printer, RotateCcw, Trash2 } from "lucide-react";
import { Alert, Button, Card, DownloadButton, Input, NumberInput, SimpleTable, Stat } from "@/components/ui";
import { ResultChart } from "@/components/tool-kit";
import { parseCsv, toCsv } from "@/lib/csv";
import { escapeHtml, printHtml } from "@/lib/doc-export";
import { formatNumber } from "@/lib/format";
import { randomId } from "@/lib/random";
import { cn } from "@/lib/cn";
import {
  BUDGET_GROUPS,
  budgetChecks,
  budgetToCsvRows,
  rowsToBudget,
  rule503020,
  summarizeBudget,
  type BudgetGroup,
  type BudgetGroupDef,
  type BudgetItem,
  type BudgetSummary,
} from "./ledger";
import { useBudget, useCurrency } from "./store";
import { CurrencyPicker, moneyFormatter } from "./ui";

const ROW_GRID = "grid grid-cols-[minmax(0,1fr)_2.25rem] gap-2 sm:grid-cols-[minmax(0,1fr)_8.5rem_8.5rem_2.25rem] sm:items-center";

interface RowProps {
  item: BudgetItem;
  index: number;
  group: BudgetGroupDef;
  listId: string;
  onChange: (patch: Partial<BudgetItem>) => void;
  onDelete: () => void;
}

function BudgetRow({ item, index, group, listId, onChange, onDelete }: RowProps) {
  const label = `${group.label} item ${index + 1}`;
  return (
    <div className={ROW_GRID}>
      <Input
        aria-label={`${label} name`}
        list={listId}
        value={item.name}
        placeholder="Item name"
        maxLength={60}
        onChange={(e) => onChange({ name: e.target.value })}
        className="order-1"
      />
      <Button size="sm" variant="ghost" aria-label={`Delete ${label}`} icon={<Trash2 />} onClick={onDelete} className="order-2 justify-self-end sm:order-4" />
      <div className="order-3 col-span-2 grid grid-cols-2 gap-2 sm:contents">
        <div className="sm:order-2">
          <span className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden dark:text-zinc-400">Planned</span>
          <NumberInput aria-label={`${label} planned amount`} value={item.planned} onChange={(n) => onChange({ planned: n })} placeholder="0" allowNegative={false} />
        </div>
        <div className="sm:order-3">
          <span className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden dark:text-zinc-400">Actual</span>
          <NumberInput aria-label={`${label} actual amount`} value={item.actual} onChange={(n) => onChange({ actual: n })} placeholder="optional" allowNegative={false} />
        </div>
      </div>
    </div>
  );
}

function differenceText(def: BudgetGroupDef, planned: number, actual: number, money: (n: number) => string): { text: string; tone: "good" | "bad" | "none" } {
  if (actual === 0) return { text: "—", tone: "none" };
  const diff = actual - planned;
  if (Math.abs(diff) < 0.005) return { text: "On plan", tone: "good" };
  if (def.kind === "expense") return diff > 0 ? { text: `${money(diff)} over`, tone: "bad" } : { text: `${money(-diff)} under`, tone: "good" };
  return diff > 0 ? { text: `${money(diff)} above plan`, tone: "good" } : { text: `${money(-diff)} below plan`, tone: "bad" };
}

function reportHtml(items: BudgetItem[], s: BudgetSummary, money: (n: number) => string): string {
  const groupTables = BUDGET_GROUPS.map((g) => {
    const list = items.filter((i) => i.group === g.key);
    if (list.length === 0) return "";
    const rows = list.map((i) => `<tr><td>${escapeHtml(i.name || "—")}</td><td>${i.planned === null ? "" : money(i.planned)}</td><td>${i.actual === null ? "" : money(i.actual)}</td></tr>`).join("");
    const t = s.byGroup[g.key];
    return `<h2>${escapeHtml(g.label)}</h2><table><tr><th>Item</th><th>Planned</th><th>Actual</th></tr>${rows}<tr><td><strong>Total</strong></td><td><strong>${money(t.planned)}</strong></td><td><strong>${s.hasActual ? money(t.actual) : ""}</strong></td></tr></table>`;
  }).join("");
  const summary = `<table><tr><th></th><th>Planned</th><th>Actual</th></tr>
    <tr><td>Income</td><td>${money(s.income.planned)}</td><td>${s.hasActual ? money(s.income.actual) : ""}</td></tr>
    <tr><td>Expenses</td><td>${money(s.expenses.planned)}</td><td>${s.hasActual ? money(s.expenses.actual) : ""}</td></tr>
    <tr><td>Savings</td><td>${money(s.savings.planned)}</td><td>${s.hasActual ? money(s.savings.actual) : ""}</td></tr>
    <tr><td><strong>Left to assign</strong></td><td><strong>${money(s.left.planned)}</strong></td><td><strong>${s.hasActual ? money(s.left.actual) : ""}</strong></td></tr></table>`;
  return `<h1>Monthly budget</h1>${summary}${groupTables}<p class="muted">Created with the ToolNest Budget Planner. Nothing was uploaded.</p>`;
}

/** The full budget planner. Data is saved in this browser and shared with the finance dashboard. */
export function BudgetView() {
  const [items, setItems, resetItems] = useBudget();
  const [currency, setCurrency] = useCurrency();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const listBase = useId();
  const money = moneyFormatter(currency);

  const s = summarizeBudget(items);
  const checks = budgetChecks(s, money);
  const rule = rule503020(s);
  const income = s.income.planned;

  const update = (id: string, patch: Partial<BudgetItem>) => setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const remove = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));
  const add = (group: BudgetGroup) => setItems((prev) => [...prev, { id: `i${randomId(8)}`, group, name: "", planned: null, actual: null }]);

  const importCsv = async (file: File) => {
    setNotice(null);
    try {
      const rows = await parseCsv(await file.text());
      const imported = rowsToBudget(rows, () => `i${randomId(8)}`);
      setItems((prev) => [...prev, ...imported]);
      setError(null);
      setNotice(`Added ${imported.length} ${imported.length === 1 ? "item" : "items"} from ${file.name}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that CSV file.");
    }
  };

  const donutData = [
    ...BUDGET_GROUPS.filter((g) => g.kind !== "income").map((g) => ({ label: g.label, value: s.byGroup[g.key].planned })),
    ...(s.left.planned > 0 ? [{ label: "Not assigned yet", value: s.left.planned, color: "#a1a1aa" }] : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <CurrencyPicker value={currency} onChange={setCurrency} className="w-full sm:w-64" />
        <div className="flex flex-wrap items-center gap-2">
          <DownloadButton size="md" label="CSV" filename="monthly-budget.csv" mime="text/csv;charset=utf-8" text={() => toCsv(budgetToCsvRows(items))} disabled={items.length === 0} />
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-zinc-200 px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 focus-within:ring-2 focus-within:ring-blue-500/50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900">
            <FileUp className="size-4" /> Import CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) importCsv(f);
              }}
            />
          </label>
          <Button variant="outline" icon={<Printer />} onClick={() => printHtml("Monthly budget", reportHtml(items, s, money))} disabled={items.length === 0}>
            Print
          </Button>
          <Button
            variant="ghost"
            icon={<Trash2 />}
            disabled={items.every((i) => i.planned === null && i.actual === null)}
            onClick={() => {
              setItems((prev) => prev.map((i) => ({ ...i, planned: null, actual: null })));
              setNotice("All amounts cleared. The item names are kept.");
            }}
          >
            Clear amounts
          </Button>
          <Button
            variant="ghost"
            icon={<RotateCcw />}
            onClick={() => {
              resetItems();
              setNotice("Reset to the example budget.");
            }}
          >
            Example budget
          </Button>
        </div>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {notice && !error && <Alert tone="success">{notice}</Alert>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Monthly income" value={money(income)} hint="planned" />
        <Stat label="Planned expenses" value={money(s.expenses.planned)} hint={income > 0 ? `${formatNumber((s.expenses.planned / income) * 100, { decimals: 0 })}% of income` : undefined} />
        <Stat label="Planned savings" value={money(s.savings.planned)} hint={s.savingsRatePct !== null ? `${formatNumber(s.savingsRatePct, { decimals: 0 })}% of income` : undefined} />
        <Stat
          highlight
          label={s.left.planned < 0 ? "Over budget by" : "Left to assign"}
          value={money(Math.abs(s.left.planned))}
          hint={s.left.planned < 0 ? "planned outgo is above income" : "income − expenses − savings"}
        />
      </div>
      {s.hasActual && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Actual income" value={money(s.income.actual)} />
          <Stat label="Actual expenses" value={money(s.expenses.actual)} hint={s.expenses.planned > 0 ? `${formatNumber((s.expenses.actual / s.expenses.planned) * 100, { decimals: 0 })}% of planned` : undefined} />
          <Stat label="Actual savings" value={money(s.savings.actual)} />
          <Stat label={s.left.actual < 0 ? "Overspent by" : "Left over (actual)"} value={money(Math.abs(s.left.actual))} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          {BUDGET_GROUPS.map((g) => {
            const list = items.filter((i) => i.group === g.key);
            const t = s.byGroup[g.key];
            const listId = `${listBase}-${g.key}`;
            return (
              <Card key={g.key}>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{g.label}</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{g.hint}</p>
                  </div>
                  <p className="text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                    Planned <strong className="text-zinc-900 dark:text-zinc-100">{money(t.planned)}</strong>
                    {g.kind !== "income" && income > 0 && ` · ${formatNumber((t.planned / income) * 100, { decimals: 0 })}% of income`}
                    {s.hasActual && (
                      <>
                        {" · Actual "}
                        <strong className="text-zinc-900 dark:text-zinc-100">{money(t.actual)}</strong>
                      </>
                    )}
                  </p>
                </div>
                <datalist id={listId}>
                  {g.suggestions.map((x) => (
                    <option key={x} value={x} />
                  ))}
                </datalist>
                {list.length > 0 && (
                  <div className="mb-1.5 hidden grid-cols-[minmax(0,1fr)_8.5rem_8.5rem_2.25rem] gap-2 px-0.5 text-xs font-medium text-zinc-500 sm:grid dark:text-zinc-400">
                    <span>Item</span>
                    <span>Planned</span>
                    <span>Actual</span>
                    <span />
                  </div>
                )}
                <div className="flex flex-col gap-2.5">
                  {list.length === 0 && <p className="text-sm text-zinc-500 dark:text-zinc-400">No items yet.</p>}
                  {list.map((item, idx) => (
                    <BudgetRow key={item.id} item={item} index={idx} group={g} listId={listId} onChange={(patch) => update(item.id, patch)} onDelete={() => remove(item.id)} />
                  ))}
                </div>
                <Button size="sm" variant="outline" icon={<Plus />} className="mt-3" onClick={() => add(g.key)}>
                  Add {g.kind === "income" ? "income" : g.kind === "savings" ? "savings" : "expense"} item
                </Button>
              </Card>
            );
          })}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <ResultChart
              currency={currency}
              spec={{
                type: "donut",
                title: "Where your income is planned to go",
                format: "currency",
                data: donutData,
                centerLabel: "Income",
                centerValue: money(income),
              }}
            />
            {donutData.every((d) => d.value <= 0) && <p className="mt-2 text-sm text-zinc-500">Enter planned amounts to see the chart.</p>}
          </Card>

          <Card>
            <p className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Budget check</p>
            <ul className="flex flex-col gap-2">
              {checks.map((c) => (
                <li key={c.id} className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                  {c.tone === "good" ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-label="Good" />
                  ) : c.tone === "warn" ? (
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-label="Attention" />
                  ) : (
                    <Info className="mt-0.5 size-4 shrink-0 text-blue-600" aria-label="Note" />
                  )}
                  <span>{c.text}</span>
                </li>
              ))}
            </ul>
            {rule && (
              <div className="mt-4">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">50/30/20 rule of thumb</p>
                <SimpleTable
                  headers={["Share of income", "Yours", "Guide"]}
                  align={["left", "right", "right"]}
                  rows={[
                    ["Needs (housing, food, transport, bills, health, debt)", `${formatNumber(rule.needsPct, { decimals: 0 })}%`, "50%"],
                    ["Other expenses", `${formatNumber(rule.otherPct, { decimals: 0 })}%`, "30%"],
                    ["Savings & investments", `${formatNumber(rule.savingsPct, { decimals: 0 })}%`, "20%"],
                  ]}
                />
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">A rough guideline only; your situation may call for different shares.</p>
              </div>
            )}
          </Card>

          <Card padded={false} className="overflow-hidden">
            <p className="px-4 pt-4 text-sm font-semibold text-zinc-900 sm:px-5 dark:text-zinc-100">Summary by category</p>
            <div className="p-3 sm:p-4">
              <SimpleTable
                headers={["Category", "Planned", "Actual", "Difference"]}
                align={["left", "right", "right", "right"]}
                rows={BUDGET_GROUPS.map((g) => {
                  const t = s.byGroup[g.key];
                  const d = differenceText(g, t.planned, t.actual, money);
                  return [
                    g.label,
                    money(t.planned),
                    s.hasActual ? money(t.actual) : "—",
                    <span key={g.key} className={cn(d.tone === "good" && "text-emerald-700 dark:text-emerald-400", d.tone === "bad" && "text-red-600 dark:text-red-400")}>
                      {s.hasActual ? d.text : "—"}
                    </span>,
                  ];
                })}
                footer={["Left to assign", money(s.left.planned), s.hasActual ? money(s.left.actual) : "—", ""]}
              />
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">Enter actual amounts as the month goes by to see where you are over or under plan.</p>
            </div>
          </Card>
        </div>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        The amounts shown the first time are an example budget, not advice. Replace them with your own numbers. Everything is saved automatically in this browser and nothing is uploaded.
      </p>
    </div>
  );
}
