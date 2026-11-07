"use client";

import { CalculatorTool, bool, num, str, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatPercent } from "@/lib/format";
import { formatQuantity, yearsMonths } from "../../_shared/real-estate-p0-1/format";
import { balanceByYear } from "../../_shared/real-estate-p0-1/loan";
import { payoffLabel, scheduleTable } from "../../_shared/real-estate-p0-1/schedule";
import { analyzeMortgage } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-loan", label: "Loan" },
  { type: "number", key: "amount", label: "Loan amount", default: 350_000, min: 0, width: "full", hint: "The home price minus your down payment." },
  { type: "number", key: "rate", label: "Interest rate", default: 6.5, min: 0, max: 60, step: 0.05, suffix: "% / year" },
  {
    type: "number",
    key: "tenure",
    label: "Loan duration",
    default: 30,
    min: 1,
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
    ],
  },
  { type: "date", key: "startDate", label: "First payment date", optional: true, width: "full", hint: "Optional. Adds the payoff date and calendar months to the schedule." },
  { type: "heading", key: "h-extra", label: "Pay it off faster (optional)" },
  { type: "number", key: "extra", label: "Extra payment every month", default: 0, min: 0, optional: true, width: "full", hint: "Goes straight to principal, so interest is charged on a smaller balance." },
  { type: "heading", key: "h-costs", label: "Other housing costs (optional)", hint: "Added to the total monthly payment. They do not change the loan." },
  { type: "number", key: "tax", label: "Property tax per year", default: 0, min: 0, optional: true },
  { type: "number", key: "insurance", label: "Home insurance per year", default: 0, min: 0, optional: true },
  { type: "number", key: "hoa", label: "HOA or maintenance per month", default: 0, min: 0, optional: true, width: "full" },
  { type: "toggle", key: "monthly", label: "Show month-by-month schedule", default: false, width: "full" },
];

function compute(v: Values & { currency: string }): CalcResult {
  const P = num(v, "amount");
  const rate = num(v, "rate");
  const months = Math.round(str(v, "tenureUnit") === "months" ? num(v, "tenure") : num(v, "tenure") * 12);
  const extra = num(v, "extra");
  const tax = num(v, "tax");
  const insurance = num(v, "insurance");
  const hoa = num(v, "hoa");
  if (P <= 0) return { error: "Enter a loan amount greater than zero." };
  if (rate < 0 || rate > 60) return { error: "Enter an interest rate between 0% and 60% a year." };
  if (months < 1) return { error: "The loan duration must be at least one month." };
  if (months > 600) return { error: "The loan duration can be at most 50 years (600 months)." };
  if (extra < 0 || tax < 0 || insurance < 0 || hoa < 0) return { error: "Extra payment and housing costs cannot be negative." };

  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const cur2 = (n: number) => formatCurrency(n, v.currency, { decimals: 2 });
  const a = analyzeMortgage({ principal: P, annualRatePct: rate, months, extraMonthly: extra, propertyTaxYear: tax, insuranceYear: insurance, hoaMonth: hoa });
  const start = str(v, "startDate") || undefined;
  const payoff = payoffLabel(start, a.plan.months);
  const hasCosts = tax + insurance + hoa > 0;

  const outputs: CalcOutput[] = [
    { label: "Monthly EMI (principal + interest)", value: a.emi, format: "currency", highlight: true, hint: `${yearsMonths(months)} at ${formatPercent(rate, 2)} a year` },
    { label: "Total interest", value: a.plan.totalInterest, format: "currency", hint: extra > 0 ? "with your extra payments" : `${formatPercent((a.plan.totalInterest / P) * 100, 0)} of the loan amount` },
    { label: "Total payment", value: a.plan.totalPaid, format: "currency", hint: "principal + interest" },
  ];
  if (extra > 0) {
    outputs.push(
      { label: "Interest saved", value: a.interestSaved, format: "currency", hint: "compared with no extra payment" },
      { label: "Loan paid off in", value: yearsMonths(a.plan.months), format: "text", hint: a.monthsSaved > 0 ? `${yearsMonths(a.monthsSaved)} sooner` : undefined },
    );
  }
  if (extra > 0 || hasCosts) {
    outputs.push({
      label: "Total monthly payment",
      value: a.monthlyOutgo,
      format: "currency",
      hint: hasCosts ? "EMI + extra payment + tax, insurance and HOA" : "EMI + extra payment",
    });
  }
  if (payoff) outputs.push({ label: "Payoff date", value: payoff, format: "text" });

  const r = rate / 12 / 100;
  const firstInterest = P * r;
  const charts: ChartSpec[] = [
    {
      type: "donut",
      title: "Principal vs interest",
      format: "currency",
      data: [
        { label: "Principal", value: P },
        { label: "Interest", value: a.plan.totalInterest },
      ],
      centerLabel: "Total paid",
      centerValue: cur(a.plan.totalPaid),
    },
  ];
  if (extra > 0 || hasCosts) {
    charts.push({
      type: "donut",
      title: "Where each monthly payment goes (first month)",
      format: "currency",
      data: [
        { label: "Principal", value: a.emi - firstInterest },
        { label: "Interest", value: firstInterest },
        { label: "Extra payment", value: extra },
        { label: "Property tax", value: a.monthlyTax },
        { label: "Insurance", value: a.monthlyInsurance },
        { label: "HOA / maintenance", value: a.monthlyHoa },
      ],
      centerLabel: "Per month",
      centerValue: cur(a.monthlyOutgo),
    });
  }
  const years = Math.ceil(a.plain.months / 12);
  charts.push({
    type: "line",
    title: "Loan balance over time",
    format: "currency",
    area: true,
    labels: Array.from({ length: years + 1 }, (_, i) => `Y${i}`),
    series: [
      { name: extra > 0 ? "With extra payments" : "Balance", values: balanceByYear(P, a.plan.rows, years) },
      ...(extra > 0 ? [{ name: "Standard schedule", values: balanceByYear(P, a.plain.rows, years) }] : []),
    ],
  });

  const monthly = bool(v, "monthly");
  const table = scheduleTable({ rows: a.plan.rows, monthly, fmt: cur, startISO: start });

  const notes = [
    `In the first year about ${Math.round(a.firstYearInterestPct)}% of what you pay goes to interest; that share falls every year as the balance shrinks.`,
    `Over the life of the loan you repay ${cur(a.plan.totalPaid)} for ${cur(P)} borrowed, so interest adds ${formatPercent((a.plan.totalInterest / P) * 100, 0)} to the price.`,
  ];
  if (extra > 0) notes.push(`Paying ${cur(extra)} extra every month clears the loan ${yearsMonths(a.monthsSaved)} sooner and saves ${cur(a.interestSaved)} in interest.`);
  else notes.push("Even a small extra monthly payment shortens the loan noticeably. Enter one above to see how much interest it saves.");

  const steps =
    rate === 0
      ? ["The interest rate is 0%, so EMI = P ÷ n.", `EMI = ${cur(P)} ÷ ${months} = ${cur2(a.emi)}`]
      : (() => {
          const f = (1 + r) ** months;
          return [
            `Monthly rate r = ${rate}% ÷ 12 ÷ 100 = ${formatQuantity(r)}`,
            `Number of payments n = ${months}`,
            `(1 + r)^n = ${formatQuantity(f)}`,
            `EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1) = ${cur(P)} × ${formatQuantity(r)} × ${formatQuantity(f)} ÷ ${formatQuantity(f - 1)} = ${cur2(a.emi)}`,
          ];
        })();

  return {
    outputs,
    charts,
    table: { title: monthly ? "Monthly schedule" : "Yearly schedule", columns: table.columns, rows: table.rows, maxHeight: monthly ? 420 : 360 },
    notes,
    steps,
  };
}

export default function MortgageCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="USD"
      storageKey="mortgage-calculator"
      formula={
        <>
          <p>
            EMI = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1)
          </p>
          <p>
            P is the loan amount, r is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly payments.
            Each month interest is charged on the outstanding balance and the rest of the payment reduces the principal. An extra monthly
            payment is applied entirely to principal, which is why the loan ends sooner.
          </p>
          <p>
            Property tax, insurance and HOA or maintenance are not part of the loan. They are added to the EMI only to show your total monthly
            housing payment.
          </p>
        </>
      }
    />
  );
}
