import { num, str, bool, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber } from "@/lib/format";
import {
  COMPOUNDING_NAMES,
  COMPOUNDING_OPTIONS,
  describeMonths,
  effectiveAnnualRatePct,
  isCompounding,
  periodsPerYear,
  yearsToDouble,
  type Compounding,
} from "../../_shared/finance-p0-1/math";
import { growthChart } from "../../_shared/finance-p0-1/growth-view";
import { compareFrequencies, compound, type CompoundInput } from "./logic";

const EVERY_OPTIONS = [
  { value: "1", label: "Every month" },
  { value: "3", label: "Every quarter" },
  { value: "6", label: "Every half-year" },
  { value: "12", label: "Every year" },
];

export const fields: FieldDef[] = [
  { type: "number", key: "principal", label: "Initial amount (principal)", default: 10_000, min: 0, width: "full" },
  { type: "number", key: "rate", label: "Annual interest rate", default: 7, min: 0, max: 100, step: 0.1, suffix: "%" },
  {
    type: "number",
    key: "time",
    label: "Duration",
    default: 10,
    min: 0,
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
    ],
  },
  {
    type: "select",
    key: "compounding",
    label: "Compounding frequency",
    default: "annually",
    options: COMPOUNDING_OPTIONS,
    width: "full",
    hint: "How often interest is added to the balance.",
  },
  { type: "heading", key: "h-deposit", label: "Regular deposits (optional)" },
  { type: "number", key: "deposit", label: "Deposit amount", default: null, min: 0, optional: true, placeholder: "0" },
  { type: "select", key: "every", label: "Deposit frequency", default: "1", options: EVERY_OPTIONS, showIf: (v) => num(v, "deposit") > 0 },
  {
    type: "segmented",
    key: "at",
    label: "Deposits are made at the",
    default: "end",
    width: "full",
    options: [
      { value: "start", label: "Start of each period" },
      { value: "end", label: "End of each period" },
    ],
    showIf: (v) => num(v, "deposit") > 0,
  },
  { type: "toggle", key: "monthly", label: "Show month-by-month schedule", default: false, width: "full" },
];

export function compute(v: Values & { currency: string }): CalcResult {
  const cur = v.currency;
  const money = (n: number) => formatCurrency(n, cur, { decimals: 2 });
  const plain = (n: number) => formatNumber(n, { decimals: 4 });

  const principal = num(v, "principal");
  const ratePct = num(v, "rate");
  const rawTime = num(v, "time");
  const months = Math.round(str(v, "timeUnit", "years") === "months" ? rawTime : rawTime * 12);
  const cRaw = str(v, "compounding", "annually");
  const compounding: Compounding = isCompounding(cRaw) ? cRaw : "annually";
  const deposit = num(v, "deposit");
  const every = [1, 3, 6, 12].includes(Number(str(v, "every", "1"))) ? Number(str(v, "every", "1")) : 1;
  const at = str(v, "at") === "start" ? "start" : "end";

  if (principal < 0 || deposit < 0) return { error: "Amounts cannot be negative." };
  if (principal <= 0 && deposit <= 0) return { error: "Enter an initial amount or a regular deposit greater than zero." };
  if (ratePct < 0) return { error: "The interest rate cannot be negative." };
  if (ratePct > 100) return { error: "Enter an annual rate of 100% or less." };
  if (months < 1) return { error: "The duration must be at least one month." };
  if (months > 1200) return { error: "The duration can be at most 100 years." };

  const input: CompoundInput = { principal, ratePct, months, compounding, deposit, depositEvery: every, depositAt: at };
  const r = compound(input);
  if (!Number.isFinite(r.finalValue)) return { error: "These numbers are too large to calculate. Try smaller values." };

  const years = months / 12;
  const ear = effectiveAnnualRatePct(ratePct, compounding);
  const double = yearsToDouble(ear);
  const hasDeposit = deposit > 0;

  const outputs: NonNullable<CalcResult["outputs"]> = [
    { label: "Future value", value: r.finalValue, format: "currency", highlight: true, hint: `after ${describeMonths(months)}` },
    { label: "Total interest earned", value: r.interest, format: "currency" },
    { label: hasDeposit ? "Total invested (principal + deposits)" : "Principal", value: r.invested, format: "currency" },
    { label: "Effective annual rate", value: ear, format: "percent", decimals: 3, hint: `${COMPOUNDING_NAMES[compounding]} compounding at ${plain(ratePct)}%` },
  ];
  if (Number.isFinite(double) && double < 1000) {
    outputs.push({ label: "Time to double", value: `${formatNumber(double, { decimals: 1 })} years`, format: "text", hint: "at the effective rate" });
  }

  const chart = growthChart(r.points, r.years, months);

  const showMonthly = bool(v, "monthly");
  const table: NonNullable<CalcResult["table"]> = showMonthly
    ? {
        title: "Month-by-month schedule",
        columns: hasDeposit ? ["Month", "Deposit", "Interest earned", "Balance"] : ["Month", "Interest earned", "Balance"],
        rows: r.points.slice(1).map((p, i) => {
          const prev = r.points[i];
          const row: (string | number)[] = [p.month];
          if (hasDeposit) row.push(money(p.deposited - prev.deposited));
          row.push(money(p.interest - prev.interest), money(p.balance));
          return row;
        }),
        maxHeight: 420,
      }
    : {
        title: "Year-by-year schedule",
        columns: hasDeposit ? ["Year", "Deposits", "Interest earned", "Balance"] : ["Year", "Interest earned", "Balance"],
        rows: r.years.map((y) => {
          const partial = y.year * 12 > months;
          const row: (string | number)[] = [partial ? `${y.year} (partial)` : y.year];
          if (hasDeposit) row.push(money(y.deposits));
          row.push(money(y.interest), money(y.balance));
          return row;
        }),
      };

  const steps: string[] = [];
  const n = periodsPerYear(compounding);
  if (!hasDeposit) {
    steps.push(
      compounding === "continuous"
        ? `A = P × e^(r × t) = ${money(principal)} × e^(${plain(ratePct / 100)} × ${plain(years)}) = ${money(r.finalValue)}`
        : `A = P × (1 + r/n)^(n × t) = ${money(principal)} × (1 + ${plain(ratePct / 100)}/${n})^(${n} × ${plain(years)}) = ${money(r.finalValue)}`,
    );
  } else {
    const count = Math.round(r.deposits / deposit);
    steps.push(
      `Starting amount ${money(principal)} grows to ${money(r.principalGrown)}`,
      `${count} deposits of ${money(deposit)} add up to ${money(r.deposits)} and grow to ${money(r.finalValue - r.principalGrown)}`,
      `Future value = ${money(r.principalGrown)} + ${money(r.finalValue - r.principalGrown)} = ${money(r.finalValue)}`,
    );
  }
  steps.push(`Interest = future value − money invested = ${money(r.finalValue)} − ${money(r.invested)} = ${money(r.interest)}`);

  const notes: string[] = [];
  const cmp = compareFrequencies(input);
  const label = (c: Compounding) => COMPOUNDING_NAMES[c];
  const pick = cmp.filter((x) => ["annually", "quarterly", "monthly", "daily"].includes(x.compounding));
  notes.push(`Same inputs with other compounding: ${pick.map((x) => `${label(x.compounding)} ${money(x.finalValue)}`).join(" · ")}.`);
  if (Number.isFinite(double) && ratePct > 0) {
    notes.push(`By the rule of 72, money doubles in about ${formatNumber(72 / ratePct, { decimals: 1 })} years at ${plain(ratePct)}%; at the effective rate of ${formatNumber(ear, { decimals: 2 })}% the exact figure is ${formatNumber(double, { decimals: 1 })} years.`);
  }
  notes.push("This is a projection with a constant rate. It ignores taxes, fees and inflation, which reduce real growth.");

  return {
    outputs,
    charts: [
      {
        type: "donut",
        title: hasDeposit ? "Where the future value comes from" : "Principal vs interest",
        format: "currency",
        data: [
          { label: "Initial amount", value: principal },
          { label: "Deposits", value: r.deposits },
          { label: "Interest", value: r.interest },
        ],
        centerLabel: "Future value",
        centerValue: formatCurrency(r.finalValue, cur, { decimals: 0 }),
      },
      {
        type: "line",
        title: "Growth over time",
        format: "currency",
        area: true,
        labels: chart.labels,
        series: [
          { name: "Balance", values: chart.points.map((p) => p.balance) },
          { name: "Total invested", values: chart.points.map((p) => p.deposited) },
        ],
      },
    ],
    table,
    notes,
    steps,
  };
}
