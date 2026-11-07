import { bool, num, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber } from "@/lib/format";
import { growthChart } from "../../_shared/finance-p0-1/growth-view";
import { describeMonths } from "../../_shared/finance-p0-1/math";
import { sip } from "./logic";

export const fields: FieldDef[] = [
  { type: "number", key: "monthly", label: "Monthly investment", default: 5_000, min: 0, width: "full" },
  { type: "number", key: "rate", label: "Expected annual return", default: 12, min: 0, max: 100, step: 0.1, suffix: "%", hint: "A long-term assumption, not a guarantee." },
  {
    type: "number",
    key: "time",
    label: "Investment period",
    default: 10,
    min: 0,
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
    ],
  },
  { type: "heading", key: "h-opt", label: "Optional" },
  { type: "number", key: "stepUp", label: "Yearly step-up in SIP", default: null, min: 0, max: 100, optional: true, suffix: "% / year", placeholder: "0", hint: "Raises the monthly amount every 12 months." },
  { type: "number", key: "lump", label: "Initial lump sum", default: null, min: 0, optional: true, placeholder: "0" },
  { type: "number", key: "inflation", label: "Expected inflation", default: 6, min: 0, max: 50, step: 0.1, optional: true, suffix: "% / year", width: "full", hint: "Used to show the value in today's money. Clear it to hide that figure." },
  { type: "toggle", key: "monthlyTable", label: "Show month-by-month schedule", default: false, width: "full" },
];

export function compute(v: Values & { currency: string }): CalcResult {
  const cur = v.currency;
  const money = (n: number) => formatCurrency(n, cur, { decimals: cur === "INR" ? 0 : 2 });
  const plain = (n: number) => formatNumber(n, { decimals: 4 });

  const monthly = num(v, "monthly");
  const rate = num(v, "rate");
  const rawTime = num(v, "time");
  const months = Math.round(str(v, "timeUnit", "years") === "months" ? rawTime : rawTime * 12);
  const stepUp = num(v, "stepUp");
  const lump = num(v, "lump");
  const inflation = num(v, "inflation");

  if (monthly < 0 || lump < 0) return { error: "Amounts cannot be negative." };
  if (monthly <= 0 && lump <= 0) return { error: "Enter a monthly investment (or an initial lump sum) greater than zero." };
  if (rate < 0) return { error: "The expected return cannot be negative." };
  if (rate > 100) return { error: "Enter an expected return of 100% or less." };
  if (stepUp < 0 || stepUp > 100) return { error: "The yearly step-up must be between 0% and 100%." };
  if (inflation < 0 || inflation > 50) return { error: "Enter an inflation rate between 0% and 50%." };
  if (months < 1) return { error: "The investment period must be at least one month." };
  if (months > 1200) return { error: "The investment period can be at most 100 years." };

  const r = sip({ monthly, ratePct: rate, months, stepUpPct: stepUp, lump, inflationPct: inflation });
  if (!Number.isFinite(r.futureValue)) return { error: "These numbers are too large to calculate. Try smaller values." };

  const hasStepUp = stepUp > 0 && monthly > 0;
  const multiple = r.invested > 0 ? r.futureValue / r.invested : 0;

  const outputs: NonNullable<CalcResult["outputs"]> = [
    { label: "Future value", value: r.futureValue, format: "currency", highlight: true, hint: `after ${describeMonths(months)}` },
    {
      label: "Invested amount",
      value: r.invested,
      format: "currency",
      hint: lump > 0 ? "installments + lump sum" : hasStepUp ? "with the yearly step-up" : `${money(monthly)} × ${months} months`,
    },
    { label: "Estimated returns", value: r.returns, format: "currency" },
  ];
  if (inflation > 0) outputs.push({ label: "Value in today's money", value: r.realValue, format: "currency", hint: `at ${formatNumber(inflation, { decimals: 2 })}% inflation` });
  if (multiple > 0) outputs.push({ label: "Growth multiple", value: `${formatNumber(multiple, { decimals: 2 })}× the money invested`, format: "text" });

  const chart = growthChart(r.points, r.years, months);

  const table: NonNullable<CalcResult["table"]> = bool(v, "monthlyTable")
    ? {
        title: "Month-by-month schedule",
        columns: ["Month", "Installment", "Invested", "Returns", "Value"],
        rows: r.points.slice(1).map((p, i) => [p.month, money(p.deposited - r.points[i].deposited), money(p.deposited), money(p.interest), money(p.balance)]),
        maxHeight: 420,
      }
    : {
        title: "Year-by-year schedule",
        columns: hasStepUp ? ["Year", "Monthly SIP", "Invested", "Returns", "Value"] : ["Year", "Invested", "Returns", "Value"],
        rows: r.years.map((y) => {
          const partial = y.year * 12 > months;
          const row: (string | number)[] = [partial ? `${y.year} (partial)` : y.year];
          if (hasStepUp) row.push(money(monthly * (1 + stepUp / 100) ** (y.year - 1)));
          row.push(money(y.deposited), money(y.totalInterest), money(y.balance));
          return row;
        }),
      };

  const i = rate / 12 / 100;
  const steps: string[] = [`Monthly return i = ${plain(rate)}% ÷ 12 = ${plain(i * 100)}%`];
  if (!hasStepUp && lump === 0) {
    steps.push(
      i === 0
        ? `FV = P × n = ${money(monthly)} × ${months} = ${money(r.futureValue)}`
        : `FV = P × ((1 + i)^n − 1) ÷ i × (1 + i) = ${money(monthly)} × ((1 + ${plain(i)})^${months} − 1) ÷ ${plain(i)} × ${plain(1 + i)} = ${money(r.futureValue)}`,
    );
  } else {
    steps.push(
      `Each month the installment is added at the start of the month and the balance grows by i = ${plain(i)}.`,
      ...(hasStepUp ? [`The installment rises by ${plain(stepUp)}% every 12 months, from ${money(monthly)} to ${money(r.lastMonthly)} in the last year.`] : []),
      ...(lump > 0 ? [`The lump sum of ${money(lump)} is invested at the start and grows at the same rate.`] : []),
      `After ${months} months: future value = ${money(r.futureValue)}`,
    );
  }
  steps.push(`Estimated returns = future value − invested amount = ${money(r.futureValue)} − ${money(r.invested)} = ${money(r.returns)}`);
  if (inflation > 0) steps.push(`Value in today's money = ${money(r.futureValue)} ÷ (1 + ${plain(inflation / 100)})^${plain(months / 12)} = ${money(r.realValue)}`);

  const notes = [
    "The result assumes the same return every year and an installment at the start of every month. Real returns change from year to year.",
    "Mutual fund investments are subject to market risk, and past performance does not guarantee future returns.",
  ];
  if (hasStepUp) notes.unshift(`With the step-up, your installment grows from ${money(monthly)} to ${money(r.lastMonthly)} a month by the last year.`);
  if (r.returns > 0 && r.invested > 0) notes.unshift(`About ${Math.round((r.returns / r.futureValue) * 100)}% of the final value comes from returns rather than from your own money.`);

  return {
    outputs,
    charts: [
      {
        type: "donut",
        title: "Invested amount vs returns",
        format: "currency",
        data:
          lump > 0
            ? [
                { label: "Lump sum", value: lump },
                { label: "SIP installments", value: r.invested - lump },
                { label: "Estimated returns", value: r.returns },
              ]
            : [
                { label: "Invested amount", value: r.invested },
                { label: "Estimated returns", value: r.returns },
              ],
        centerLabel: "Future value",
        centerValue: formatCurrency(r.futureValue, cur, { decimals: 0, compact: r.futureValue >= 1e7 }),
      },
      {
        type: "line",
        title: "Growth of your investment",
        format: "currency",
        area: true,
        labels: chart.labels,
        series: [
          { name: "Value", values: chart.points.map((p) => p.balance) },
          { name: "Invested", values: chart.points.map((p) => p.deposited) },
        ],
      },
    ],
    table,
    notes,
    steps,
  };
}
