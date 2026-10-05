"use client";

import { CalculatorTool, num, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency } from "@/lib/format";
import { amortization, byYear, emi } from "./logic";

const fields: FieldDef[] = [
  { type: "number", key: "amount", label: "Loan amount", default: 1_000_000, min: 0, width: "full" },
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
  { type: "toggle", key: "monthly", label: "Show month-by-month schedule", default: false, width: "full" },
];

function compute(v: Values & { currency: string }): CalcResult {
  const P = num(v, "amount");
  const rate = num(v, "rate");
  const months = Math.round(str(v, "tenureUnit") === "months" ? num(v, "tenure") : num(v, "tenure") * 12);
  if (P <= 0) return { error: "Enter a loan amount greater than zero." };
  if (months < 1) return { error: "Tenure must be at least one month." };
  if (months > 600) return { error: "Tenure can be at most 50 years (600 months)." };

  const pay = emi(P, rate, months);
  const rows = amortization(P, rate, months);
  const totalInterest = rows.reduce((s, r) => s + r.interest, 0);
  const total = P + totalInterest;
  const years = byYear(rows);
  const fmt = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });

  return {
    outputs: [
      { label: "Monthly EMI", value: pay, format: "currency", highlight: true, hint: `for ${months} months` },
      { label: "Total interest", value: totalInterest, format: "currency" },
      { label: "Total amount payable", value: total, format: "currency" },
      { label: "Interest share of total", value: (totalInterest / total) * 100, format: "percent", decimals: 1 },
    ],
    charts: [
      {
        type: "donut",
        title: "Principal vs interest",
        format: "currency",
        data: [
          { label: "Principal", value: P },
          { label: "Interest", value: totalInterest },
        ],
        centerLabel: "Total",
        centerValue: fmt(total),
      },
      {
        type: "line",
        title: "Outstanding balance",
        format: "currency",
        area: true,
        labels: years.map((y) => `Y${y.year}`),
        series: [{ name: "Balance", values: years.map((y) => y.balance) }],
      },
    ],
    table: v.monthly
      ? {
          title: "Monthly schedule",
          columns: ["Month", "EMI", "Principal", "Interest", "Balance"],
          rows: rows.map((r) => [r.month, fmt(r.payment), fmt(r.principal), fmt(r.interest), fmt(r.balance)]),
          maxHeight: 420,
        }
      : {
          title: "Yearly schedule",
          columns: ["Year", "Principal paid", "Interest paid", "Balance"],
          rows: years.map((y) => [y.year, fmt(y.principal), fmt(y.interest), fmt(y.balance)]),
        },
    notes: [
      `In the first year about ${Math.round((years[0].interest / (years[0].interest + years[0].principal)) * 100)}% of what you pay goes to interest; that share falls every year.`,
      "Prepaying part of the principal early cuts total interest the most.",
    ],
  };
}

export default function EmiCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="emi-calculator"
      formula={
        <>
          <p>
            EMI = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1)
          </p>
          <p>
            P is the loan amount, r is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly
            installments. Each month, interest is charged on the outstanding balance and the rest of the EMI repays principal.
          </p>
        </>
      }
    />
  );
}
