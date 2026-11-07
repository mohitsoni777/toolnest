import { num, str, numOrNull, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber } from "@/lib/format";
import { averageRatePct, deflate, describeYears, inflate, realReturnPct, yearsToDouble } from "../../_shared/finance-p0-1/math";
import { inflationPath, powerLossPct, type InflationMode, type InflationPoint } from "./logic";

export const fields: FieldDef[] = [
  {
    type: "segmented",
    key: "mode",
    label: "What do you want to find?",
    default: "future",
    width: "full",
    options: [
      { value: "future", label: "Future cost" },
      { value: "power", label: "Purchasing power" },
      { value: "rate", label: "Inflation rate" },
    ],
    hint: "Future cost: what an amount costs later. Purchasing power: what a future sum is worth today. Inflation rate: the yearly rate between two prices.",
  },
  { type: "number", key: "now", label: "Amount today", default: 10_000, min: 0, width: "full", showIf: (v) => v.mode !== "power" && v.mode !== "rate", hint: "What something costs today." },
  { type: "number", key: "later", label: "Future amount", default: 10_000, min: 0, width: "full", showIf: (v) => v.mode === "power", hint: "A sum you expect to have or receive in the future." },
  { type: "number", key: "start", label: "Price at the start", default: 100, min: 0, showIf: (v) => v.mode === "rate" },
  { type: "number", key: "end", label: "Price at the end", default: 160, min: 0, showIf: (v) => v.mode === "rate" },
  { type: "number", key: "rate", label: "Inflation rate", default: 3, min: -50, max: 100, step: 0.1, suffix: "% / year", showIf: (v) => v.mode !== "rate" },
  {
    type: "number",
    key: "time",
    label: "Time period",
    default: 10,
    min: 0,
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
    ],
  },
  {
    type: "number",
    key: "ret",
    label: "Return on your savings (optional)",
    default: null,
    min: -50,
    max: 100,
    optional: true,
    suffix: "% / year",
    placeholder: "0",
    width: "full",
    hint: "Enter it to see your real return after inflation.",
    showIf: (v) => v.mode !== "rate",
  },
];

const yearLabel = (t: number) => `Y${Number.isInteger(t) ? t : formatNumber(t, { decimals: 2 })}`;
const yearCell = (t: number): string | number => (t === 0 ? "0 (start)" : Number.isInteger(t) ? t : formatNumber(t, { decimals: 2 }));

export function compute(v: Values & { currency: string }): CalcResult {
  const cur = v.currency;
  const money = (n: number) => formatCurrency(n, cur, { decimals: 2 });
  const plain = (n: number) => formatNumber(n, { decimals: 4 });
  const mode: InflationMode = v.mode === "power" ? "power" : v.mode === "rate" ? "rate" : "future";
  const years = str(v, "timeUnit", "years") === "months" ? num(v, "time") / 12 : num(v, "time");
  const rate = num(v, "rate");
  const ret = numOrNull(v, "ret");

  if (years <= 0) return { error: "Enter a time period greater than zero." };
  if (years > 200) return { error: "Use a time period of 200 years or less." };
  if (mode !== "rate") {
    if (rate < -50 || rate > 100) return { error: "Enter an inflation rate between −50% and 100%." };
  }

  const period = describeYears(years);
  const outputs: NonNullable<CalcResult["outputs"]> = [];
  const steps: string[] = [];
  const notes: string[] = [];
  let effectiveRate = rate;
  let path: InflationPoint[];
  let table: NonNullable<CalcResult["table"]>;
  let chartTitle: string;
  let series: { name: string; values: number[] }[];

  if (mode === "future") {
    const amount = num(v, "now");
    if (amount <= 0) return { error: "Enter an amount greater than zero." };
    const future = inflate(amount, rate, years);
    const power = deflate(amount, rate, years);
    if (!Number.isFinite(future)) return { error: "These numbers are too large to calculate. Try smaller values." };
    path = inflationPath(amount, rate, years);
    outputs.push(
      { label: "Future cost", value: future, format: "currency", highlight: true, hint: `of what costs ${money(amount)} today, after ${period}` },
      { label: "Price increase", value: future - amount, format: "currency", hint: `${formatNumber((future / amount - 1) * 100, { decimals: 2 })}% higher` },
      { label: "Buying power of today's amount", value: power, format: "currency", hint: `${money(amount)} will buy what ${money(power)} buys today` },
      { label: "Loss of purchasing power", value: powerLossPct(rate, years), format: "percent", decimals: 2 },
    );
    steps.push(`Future cost = amount × (1 + r)^n = ${money(amount)} × (1 + ${plain(rate / 100)})^${plain(years)} = ${money(future)}`, `Buying power = amount ÷ (1 + r)^n = ${money(amount)} ÷ ${plain((1 + rate / 100) ** years)} = ${money(power)}`);
    series = [
      { name: "Cost of the same goods", values: path.map((p) => p.cost) },
      { name: "Buying power of today's amount", values: path.map((p) => p.power) },
    ];
    chartTitle = "Prices rise while buying power falls";
    table = {
      title: "Year-by-year effect",
      columns: ["Year", "Cost of the same goods", "Buying power of today's amount", "Total inflation"],
      rows: path.map((p) => [yearCell(p.t), money(p.cost), money(p.power), `${formatNumber(p.cumulativePct, { decimals: 2 })}%`]),
      maxHeight: 380,
    };
    if (ret !== null) {
      const real = realReturnPct(ret, rate);
      const grown = amount * (1 + ret / 100) ** years;
      outputs.push({ label: "Real return after inflation", value: real, format: "percent", decimals: 3, hint: `${formatNumber(ret, { decimals: 2 })}% return − ${formatNumber(rate, { decimals: 2 })}% inflation` });
      notes.push(`Invested at ${formatNumber(ret, { decimals: 2 })}%, ${money(amount)} grows to ${money(grown)} in ${period}, which is worth ${money(deflate(grown, rate, years))} in today's money.`);
    }
  } else if (mode === "power") {
    const amount = num(v, "later");
    if (amount <= 0) return { error: "Enter a future amount greater than zero." };
    const worth = deflate(amount, rate, years);
    const needed = inflate(amount, rate, years);
    if (!Number.isFinite(needed)) return { error: "These numbers are too large to calculate. Try smaller values." };
    path = inflationPath(amount, rate, years);
    outputs.push(
      { label: "Worth in today's money", value: worth, format: "currency", highlight: true, hint: `what ${money(amount)} in ${period} buys, in today's prices` },
      { label: "Purchasing power lost", value: amount - worth, format: "currency", hint: `${formatNumber(powerLossPct(rate, years), { decimals: 2 })}% of the amount` },
      { label: "Needed then to match it today", value: needed, format: "currency", hint: `to keep the buying power of ${money(amount)} today` },
    );
    steps.push(`Worth today = future amount ÷ (1 + r)^n = ${money(amount)} ÷ (1 + ${plain(rate / 100)})^${plain(years)} = ${money(worth)}`, `Needed then = amount × (1 + r)^n = ${money(amount)} × ${plain((1 + rate / 100) ** years)} = ${money(needed)}`);
    series = [
      { name: "Amount received", values: path.map(() => amount) },
      { name: "Worth in today's money", values: path.map((p) => p.power) },
    ];
    chartTitle = "What the amount is worth in today's money";
    table = {
      title: "Year-by-year effect",
      columns: ["Year", "Worth in today's money", "Lost to inflation", "Total inflation"],
      rows: path.map((p) => [yearCell(p.t), money(p.power), money(amount - p.power), `${formatNumber(p.cumulativePct, { decimals: 2 })}%`]),
      maxHeight: 380,
    };
    if (ret !== null) {
      const real = realReturnPct(ret, rate);
      outputs.push({ label: "Real return after inflation", value: real, format: "percent", decimals: 3, hint: `${formatNumber(ret, { decimals: 2 })}% return − ${formatNumber(rate, { decimals: 2 })}% inflation` });
    }
  } else {
    const start = num(v, "start");
    const end = num(v, "end");
    if (start <= 0 || end <= 0) return { error: "Enter both prices greater than zero." };
    effectiveRate = averageRatePct(start, end, years);
    if (!Number.isFinite(effectiveRate)) return { error: "These numbers are too large to calculate. Try smaller values." };
    path = inflationPath(start, effectiveRate, years);
    outputs.push(
      { label: "Average yearly inflation", value: effectiveRate, format: "percent", decimals: 3, highlight: true, hint: `over ${period}` },
      { label: "Total price change", value: (end / start - 1) * 100, format: "percent", decimals: 2 },
      { label: "Prices multiplied by", value: `${formatNumber(end / start, { decimals: 3 })}×`, format: "text" },
    );
    steps.push(`Average rate = (end ÷ start)^(1 ÷ n) − 1 = (${plain(end)} ÷ ${plain(start)})^(1 ÷ ${plain(years)}) − 1 = ${plain(effectiveRate)}%`);
    series = [{ name: "Implied price", values: path.map((p) => p.cost) }];
    chartTitle = "Price path at the average rate";
    table = {
      title: "Implied year-by-year prices",
      columns: ["Year", "Implied price", "Change in the year", "Total change"],
      rows: path.map((p, i) => [yearCell(p.t), formatNumber(p.cost, { decimals: 2 }), i === 0 ? "—" : `${formatNumber((p.cost / path[i - 1].cost - 1) * 100, { decimals: 2 })}%`, `${formatNumber(p.cumulativePct, { decimals: 2 })}%`]),
      maxHeight: 380,
    };
  }

  if (effectiveRate > 0) {
    const double = yearsToDouble(effectiveRate);
    outputs.push({ label: "Prices double in", value: `${formatNumber(double, { decimals: 1 })} years`, format: "text", hint: `rule of 72: ${formatNumber(72 / effectiveRate, { decimals: 1 })} years` });
  } else if (effectiveRate < 0) {
    notes.push("A negative rate means falling prices (deflation): money gains buying power instead of losing it.");
  }
  if (mode !== "rate" && effectiveRate > 0) {
    notes.push(`At ${formatNumber(effectiveRate, { decimals: 2 })}% a year, a sum of money loses about half of its buying power in ${formatNumber(yearsToDouble(effectiveRate), { decimals: 1 })} years.`);
  }
  notes.push("The calculator uses the rate you enter. It does not use live inflation data, so check your statistics office or central bank for current figures.");

  return {
    outputs,
    charts: [
      {
        type: "line",
        title: chartTitle,
        format: "currency",
        area: mode === "rate",
        labels: path.map((p) => yearLabel(p.t)),
        series,
      },
    ],
    table,
    notes,
    steps,
  };
}
