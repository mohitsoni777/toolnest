import { num, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber } from "@/lib/format";
import { describeYears, growthFactor, simpleInterest, toYears } from "../../_shared/finance-p0-1/math";
import { simpleSchedule, solvePrincipal, solveRatePct, solveYears, timeSummary, type SolveFor } from "./logic";

export const fields: FieldDef[] = [
  {
    type: "segmented",
    key: "solve",
    label: "What do you want to find?",
    default: "interest",
    width: "full",
    options: [
      { value: "interest", label: "Interest & total" },
      { value: "principal", label: "Principal" },
      { value: "rate", label: "Rate" },
      { value: "time", label: "Time" },
    ],
  },
  {
    type: "number",
    key: "principal",
    label: "Principal amount",
    default: 10_000,
    min: 0,
    width: "full",
    hint: "The amount lent, borrowed or deposited.",
    showIf: (v) => v.solve !== "principal",
  },
  {
    type: "number",
    key: "interest",
    label: "Interest amount",
    default: 1_800,
    min: 0,
    width: "full",
    hint: "The total interest earned or paid over the whole period.",
    showIf: (v) => v.solve !== "interest",
  },
  {
    type: "number",
    key: "rate",
    label: "Interest rate",
    default: 6,
    min: 0,
    step: 0.1,
    suffix: "%",
    units: [
      { value: "year", label: "per year" },
      { value: "month", label: "per month" },
    ],
    showIf: (v) => v.solve !== "rate",
  },
  {
    type: "number",
    key: "time",
    label: "Time period",
    default: 3,
    min: 0,
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
      { value: "days", label: "Days" },
    ],
    showIf: (v) => v.solve !== "time",
  },
];

export function compute(v: Values & { currency: string }): CalcResult {
  const solve = str(v, "solve", "interest") as SolveFor;
  const cur = v.currency;
  const money = (n: number) => formatCurrency(n, cur, { decimals: 2 });
  const plain = (n: number) => formatNumber(n, { decimals: 4 });
  const rateUnit = str(v, "rateUnit", "year") === "month" ? "month" : "year";
  const timeUnit = str(v, "timeUnit", "years");

  let principal = num(v, "principal");
  let interest = num(v, "interest");
  let rateYear = num(v, "rate") * (rateUnit === "month" ? 12 : 1);
  let years = toYears(num(v, "time"), timeUnit);

  if (solve !== "principal" && principal <= 0) return { error: "Enter a principal amount greater than zero." };
  if (solve !== "interest" && interest <= 0) return { error: "Enter an interest amount greater than zero." };
  if (solve !== "rate" && rateYear < 0) return { error: "The interest rate cannot be negative." };
  if ((solve === "principal" || solve === "time") && rateYear <= 0) return { error: "Enter an interest rate greater than zero." };
  if (solve !== "time" && years <= 0) return { error: "Enter a time period greater than zero." };
  if (solve !== "time" && years > 1000) return { error: "Use a time period of 1,000 years or less." };

  const steps: string[] = [];
  const rateText =
    rateUnit === "month"
      ? `${plain(num(v, "rate"))}% per month = ${plain(rateYear)}% per year`
      : `${plain(rateYear)}% per year`;

  if (solve === "principal") {
    principal = solvePrincipal(interest, rateYear, years);
    steps.push(
      `Interest = ${money(interest)}, rate = ${rateText}, time = ${timeSummary(years)}`,
      `Principal = I ÷ (R × T) = ${money(interest)} ÷ (${plain(rateYear)}% × ${plain(years)}) = ${money(principal)}`,
    );
  } else if (solve === "rate") {
    rateYear = solveRatePct(interest, principal, years);
    steps.push(
      `Principal = ${money(principal)}, interest = ${money(interest)}, time = ${timeSummary(years)}`,
      `Rate = I ÷ (P × T) × 100 = ${money(interest)} ÷ (${money(principal)} × ${plain(years)}) × 100 = ${plain(rateYear)}% per year`,
    );
  } else if (solve === "time") {
    years = solveYears(interest, principal, rateYear);
    steps.push(
      `Principal = ${money(principal)}, interest = ${money(interest)}, rate = ${rateText}`,
      `Time = I ÷ (P × R) = ${money(interest)} ÷ (${money(principal)} × ${plain(rateYear)}%) = ${plain(years)} years (${describeYears(years)})`,
    );
  } else {
    interest = simpleInterest(principal, rateYear, years);
    steps.push(
      `Principal (P) = ${money(principal)}`,
      `Rate (R) = ${rateText}`,
      `Time (T) = ${timeSummary(years)}`,
      `Interest = P × R × T = ${money(principal)} × ${plain(rateYear)}% × ${plain(years)} = ${money(interest)}`,
    );
  }
  const total = principal + interest;
  steps.push(`Total amount = P + I = ${money(principal)} + ${money(interest)} = ${money(total)}`);

  if (!Number.isFinite(total) || !Number.isFinite(years)) return { error: "These numbers are too large to calculate. Try smaller values." };

  const perYear = (principal * rateYear) / 100;
  const outputs: CalcResult["outputs"] =
    solve === "principal"
      ? [
          { label: "Principal amount", value: principal, format: "currency", highlight: true, hint: "needed to earn this interest" },
          { label: "Total amount", value: total, format: "currency", hint: "principal + interest" },
          { label: "Interest per year", value: perYear, format: "currency" },
        ]
      : solve === "rate"
        ? [
            { label: "Interest rate", value: rateYear, format: "percent", decimals: 4, unit: "per year", highlight: true },
            { label: "Rate per month", value: rateYear / 12, format: "percent", decimals: 4 },
            { label: "Total amount", value: total, format: "currency", hint: "principal + interest" },
          ]
        : solve === "time"
          ? [
              { label: "Time period", value: describeYears(years), format: "text", highlight: true, hint: `${plain(years)} years` },
              { label: "In months", value: years * 12, format: "number", decimals: 2 },
              { label: "In days", value: years * 365, format: "number", decimals: 1 },
              { label: "Total amount", value: total, format: "currency", hint: "principal + interest" },
            ]
          : [
              { label: "Interest earned", value: interest, format: "currency", highlight: true, hint: `over ${timeSummary(years)}` },
              { label: "Total amount", value: total, format: "currency", hint: "principal + interest" },
              { label: "Interest per year", value: perYear, format: "currency" },
              { label: "Interest per month", value: perYear / 12, format: "currency" },
            ];

  const notes: string[] = [
    "Simple interest is charged only on the original principal, so it grows by the same amount in every period.",
  ];
  if (years >= 1 && rateYear > 0 && years <= 200) {
    const compounded = principal * growthFactor(rateYear, years, "annually");
    notes.push(
      `With yearly compounding the same money would grow to ${money(compounded)}, which is ${money(compounded - total)} more than with simple interest.`,
    );
  }
  if (rateYear >= 100) notes.push("A rate of 100% a year or more is unusual. Double-check that the rate and its unit (per year or per month) are right.");

  if (years > 200) {
    return { outputs, notes, steps, warning: "The period is very long, so the growth table and chart are not shown." };
  }

  const rows = simpleSchedule(principal, rateYear, years);
  const labels = ["Start", ...rows.map((_, i) => (years <= 2 ? `M${i + 1}` : `Y${i + 1}`))];
  return {
    outputs,
    charts: [
      {
        type: "donut",
        title: "Principal vs interest",
        format: "currency",
        data: [
          { label: "Principal", value: principal },
          { label: "Interest", value: interest },
        ],
        centerLabel: "Total",
        centerValue: formatCurrency(total, cur, { decimals: 0 }),
      },
      {
        type: "line",
        title: "Total amount over time",
        format: "currency",
        area: true,
        labels,
        series: [{ name: "Principal + interest", values: [principal, ...rows.map((r) => r.balance)] }],
      },
    ],
    table: {
      title: years <= 2 ? "Month-by-month growth" : "Year-by-year growth",
      columns: ["Period", "Interest earned", "Total interest", "Balance"],
      rows: rows.map((r) => [r.label, money(r.interest), money(r.totalInterest), money(r.balance)]),
      maxHeight: 380,
    },
    notes,
    steps,
  };
}
