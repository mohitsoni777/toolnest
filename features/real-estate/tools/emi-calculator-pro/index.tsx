"use client";

import { CalculatorTool, bool, num, str, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatPercent } from "@/lib/format";
import { formatQuantity, yearsMonths } from "../../_shared/real-estate-p0-1/format";
import { balanceByYear, byYear } from "../../_shared/real-estate-p0-1/loan";
import { payoffLabel, scheduleTable } from "../../_shared/real-estate-p0-1/schedule";
import { analyzeEmiPro } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-loan", label: "Loan" },
  { type: "number", key: "amount", label: "Loan amount (principal)", default: 5_000_000, min: 0, width: "full" },
  { type: "number", key: "rate", label: "Interest rate", default: 8.5, min: 0, max: 60, step: 0.05, suffix: "% / year" },
  {
    type: "number",
    key: "tenure",
    label: "Loan tenure",
    default: 20,
    min: 1,
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
    ],
  },
  { type: "date", key: "startDate", label: "First EMI date", optional: true, width: "full", hint: "Optional. Adds the loan end date and calendar months to the schedule." },
  { type: "heading", key: "h-fees", label: "Fees (optional)" },
  { type: "number", key: "feePct", label: "Processing fee", default: 0.5, min: 0, max: 10, step: 0.05, suffix: "% of loan", optional: true },
  { type: "number", key: "otherCharges", label: "Other upfront charges", default: 0, min: 0, optional: true, hint: "Legal, valuation or insurance charges paid when the loan is disbursed." },
  { type: "heading", key: "h-prepay", label: "Prepayment and step-up (optional)" },
  { type: "number", key: "lumpSum", label: "One-time prepayment", default: 0, min: 0, optional: true },
  { type: "number", key: "lumpMonth", label: "Paid after EMI number", default: 12, min: 1, suffix: "month", showIf: (v) => num(v, "lumpSum") > 0 },
  { type: "number", key: "yearlyPrepay", label: "Prepayment every year", default: 0, min: 0, optional: true, hint: "Paid at the end of every 12th month, for example from a yearly bonus." },
  { type: "number", key: "extraMonthly", label: "Extra with every EMI", default: 0, min: 0, optional: true },
  {
    type: "segmented",
    key: "mode",
    label: "After a one-time or yearly prepayment",
    default: "tenure",
    width: "full",
    options: [
      { value: "tenure", label: "Keep EMI, shorten tenure" },
      { value: "emi", label: "Keep tenure, lower EMI" },
    ],
    showIf: (v) => num(v, "lumpSum") > 0 || num(v, "yearlyPrepay") > 0,
  },
  {
    type: "number",
    key: "stepUp",
    label: "Yearly EMI increase (step-up)",
    default: 0,
    min: 0,
    max: 50,
    step: 0.5,
    suffix: "%",
    optional: true,
    width: "full",
    hint: "Your EMI rises by this percentage every 12 months, which clears the loan sooner.",
  },
  { type: "toggle", key: "monthly", label: "Show month-by-month schedule", default: false, width: "full" },
];

function compute(v: Values & { currency: string }): CalcResult {
  const P = num(v, "amount");
  const rate = num(v, "rate");
  const months = Math.round(str(v, "tenureUnit") === "months" ? num(v, "tenure") : num(v, "tenure") * 12);
  const feePct = num(v, "feePct");
  const other = num(v, "otherCharges");
  const lumpSum = num(v, "lumpSum");
  const lumpMonth = Math.round(num(v, "lumpMonth", 12));
  const yearly = num(v, "yearlyPrepay");
  const extra = num(v, "extraMonthly");
  const stepUp = num(v, "stepUp");
  const mode = str(v, "mode") === "emi" ? "emi" : "tenure";

  if (P <= 0) return { error: "Enter a loan amount greater than zero." };
  if (rate < 0 || rate > 60) return { error: "Enter an interest rate between 0% and 60% a year." };
  if (months < 1) return { error: "Tenure must be at least one month." };
  if (months > 600) return { error: "Tenure can be at most 50 years (600 months)." };
  if (feePct < 0 || other < 0 || lumpSum < 0 || yearly < 0 || extra < 0 || stepUp < 0) return { error: "Fees, prepayments and the step-up cannot be negative." };
  if (feePct * (P / 100) + other >= P) return { error: "Fees and charges must be smaller than the loan amount." };
  if (lumpSum > 0 && (lumpMonth < 1 || lumpMonth >= months)) return { error: `The one-time prepayment must be paid after an EMI number between 1 and ${months - 1}.` };

  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const cur2 = (n: number) => formatCurrency(n, v.currency, { decimals: 2 });
  const a = analyzeEmiPro({
    principal: P,
    annualRatePct: rate,
    months,
    lumpSum,
    lumpMonth,
    yearlyPrepay: yearly,
    extraMonthly: extra,
    prepayMode: mode,
    stepUpPct: stepUp,
    processingFeePct: feePct,
    otherCharges: other,
  });
  const start = str(v, "startDate") || undefined;
  const end = payoffLabel(start, a.plan.months);

  const outputs: CalcOutput[] = [
    { label: "Monthly EMI", value: a.emi, format: "currency", highlight: true, hint: `${yearsMonths(months)} at ${formatPercent(rate, 2)} a year` },
    { label: "Total interest", value: a.plan.totalInterest, format: "currency", hint: a.hasPlan ? "with your prepayments and step-up" : `${formatPercent((a.plan.totalInterest / P) * 100, 0)} of the loan amount` },
    { label: "Total payment", value: a.plan.totalPaid, format: "currency", hint: "principal + interest" },
  ];
  if (a.fees > 0) {
    outputs.push({ label: "Upfront fees and charges", value: a.fees, format: "currency", hint: "processing fee + other charges" });
    outputs.push({ label: "Total cost of borrowing", value: a.costOfBorrowing, format: "currency", hint: "interest + fees" });
    if (a.effectiveRatePct !== null) {
      outputs.push({ label: "Effective interest rate", value: a.effectiveRatePct, format: "percent", decimals: 2, hint: `including fees, against ${formatPercent(rate, 2)} quoted` });
    }
  }
  if (a.hasPlan) {
    outputs.push(
      { label: "Interest saved", value: a.interestSaved, format: "currency", hint: "compared with the standard schedule" },
      { label: "Loan closes in", value: yearsMonths(a.plan.months), format: "text", hint: a.monthsSaved > 0 ? `${yearsMonths(a.monthsSaved)} sooner than ${yearsMonths(months)}` : undefined },
    );
  }
  if (stepUp > 0) outputs.push({ label: "Highest EMI after step-ups", value: a.highestEmi, format: "currency" });
  if (end) outputs.push({ label: "Loan end date", value: end, format: "text" });

  const years = Math.ceil(a.plain.months / 12);
  const yearly2 = byYear(a.plan.rows);
  const charts: ChartSpec[] = [
    {
      type: "donut",
      title: "Total cost of the loan",
      format: "currency",
      data: [
        { label: "Principal", value: P },
        { label: "Interest", value: a.plan.totalInterest },
        { label: "Fees and charges", value: a.fees },
      ],
      centerLabel: "Total",
      centerValue: cur(P + a.plan.totalInterest + a.fees),
    },
    {
      type: "line",
      title: "Outstanding balance",
      format: "currency",
      area: true,
      labels: Array.from({ length: years + 1 }, (_, i) => `Y${i}`),
      series: [
        { name: a.hasPlan ? "With your plan" : "Balance", values: balanceByYear(P, a.plan.rows, years) },
        ...(a.hasPlan ? [{ name: "Standard schedule", values: balanceByYear(P, a.plain.rows, years) }] : []),
      ],
    },
    {
      type: "line",
      title: "Principal and interest paid each year",
      format: "currency",
      labels: yearly2.map((y) => `Y${y.year}`),
      series: [
        { name: "Principal", values: yearly2.map((y) => y.principal + y.extra) },
        { name: "Interest", values: yearly2.map((y) => y.interest) },
      ],
    },
  ];

  const monthly = bool(v, "monthly");
  const table = scheduleTable({ rows: a.plan.rows, monthly, fmt: cur, startISO: start });

  const r = rate / 12 / 100;
  const f = (1 + r) ** months;
  const steps =
    rate === 0
      ? ["The interest rate is 0%, so EMI = P ÷ n.", `EMI = ${cur(P)} ÷ ${months} = ${cur2(a.emi)}`]
      : [
          `Monthly rate r = ${rate}% ÷ 12 ÷ 100 = ${formatQuantity(r)}`,
          `Number of EMIs n = ${months}`,
          `(1 + r)^n = ${formatQuantity(f)}`,
          `EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1) = ${cur(P)} × ${formatQuantity(r)} × ${formatQuantity(f)} ÷ ${formatQuantity(f - 1)} = ${cur2(a.emi)}`,
        ];

  const notes = [
    `In the first year about ${Math.round((yearly2[0].interest / (yearly2[0].interest + yearly2[0].principal + yearly2[0].extra)) * 100)}% of what you pay goes to interest; that share falls every year.`,
  ];
  if (a.hasPlan && a.monthsSaved > 0) notes.push(`Your prepayments and step-up end the loan ${yearsMonths(a.monthsSaved)} early and save ${cur(a.interestSaved)} in interest.`);
  if (a.hasPlan && mode === "emi" && (lumpSum > 0 || yearly > 0)) notes.push("In lower-EMI mode the EMI is recalculated after each prepayment so the loan still ends on the original date. Keeping the EMI and shortening the tenure saves more interest.");
  if (a.fees > 0) notes.push("The effective rate spreads the upfront fees over the loan, so it is always a little higher than the quoted rate.");
  if (!a.hasPlan) notes.push("Add a one-time prepayment, a yearly prepayment, extra EMI or a step-up to see how much interest you can save.");

  return {
    outputs,
    charts,
    table: { title: monthly ? "Monthly schedule" : "Yearly schedule", columns: table.columns, rows: table.rows, maxHeight: monthly ? 420 : 360 },
    notes,
    steps,
  };
}

export default function EmiCalculatorPro() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="emi-calculator-pro"
      formula={
        <>
          <p>
            EMI = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1)
          </p>
          <p>
            P is the principal, r is the monthly rate (annual rate ÷ 12 ÷ 100) and n is the number of EMIs. Every month interest is charged on
            the outstanding balance, and the rest of the EMI repays principal. A prepayment reduces the balance immediately: with Keep EMI
            the loan ends sooner, with Lower EMI the EMI is recalculated as P × r × (1 + r)<sup>m</sup> ÷ ((1 + r)<sup>m</sup> − 1) on the new
            balance for the months m that remain. A step-up multiplies the EMI by (1 + step-up %) after every 12 payments.
          </p>
          <p>
            The effective rate is the monthly rate i, times 12, at which the sum of all payments discounted at i equals the loan amount minus
            the upfront fees.
          </p>
        </>
      }
    />
  );
}
