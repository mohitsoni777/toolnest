"use client";

import { CalculatorTool, num, str, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatPercent } from "@/lib/format";
import { yearsMonths } from "../../_shared/real-estate-p0-1/format";
import { DownPaymentError, planDownPayment, type DownPaymentMode, type DownPaymentResult } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-price", label: "Property and down payment" },
  { type: "number", key: "price", label: "Property price", default: 400_000, min: 0, width: "full" },
  {
    type: "segmented",
    key: "mode",
    label: "I know my",
    default: "percent",
    width: "full",
    options: [
      { value: "percent", label: "Down payment %" },
      { value: "amount", label: "Down payment amount" },
      { value: "loan", label: "Loan amount" },
    ],
  },
  { type: "number", key: "downPct", label: "Down payment", default: 20, min: 0, max: 100, step: 0.5, suffix: "% of price", width: "full", showIf: (v) => str(v, "mode") === "percent" },
  { type: "number", key: "downAmount", label: "Down payment amount", default: 80_000, min: 0, width: "full", showIf: (v) => str(v, "mode") === "amount" },
  { type: "number", key: "loanAmount", label: "Loan amount", default: 320_000, min: 0, width: "full", showIf: (v) => str(v, "mode") === "loan" },
  { type: "heading", key: "h-costs", label: "Other upfront costs" },
  { type: "number", key: "closingPct", label: "Closing and registration costs", default: 3, min: 0, max: 30, step: 0.1, suffix: "% of price", optional: true, hint: "Stamp duty, registration, legal fees and brokerage. Enter your local rate." },
  { type: "number", key: "otherUpfront", label: "Other upfront costs", default: 0, min: 0, optional: true, hint: "Moving, furnishing or repairs." },
  { type: "heading", key: "h-loan", label: "Loan terms" },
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
  { type: "heading", key: "h-save", label: "Savings plan (optional)", hint: "Find out how long it takes to save the initial payment." },
  { type: "number", key: "savings", label: "Saved so far", default: 0, min: 0, optional: true },
  { type: "number", key: "monthlySavings", label: "You can save per month", default: 0, min: 0, optional: true },
  { type: "number", key: "returnPct", label: "Return on your savings", default: 0, min: 0, max: 30, step: 0.1, suffix: "% / year", optional: true, showIf: (v) => num(v, "monthlySavings") > 0 },
];

function compute(v: Values & { currency: string }): CalcResult {
  const price = num(v, "price");
  const rate = num(v, "rate");
  const months = Math.round(str(v, "tenureUnit") === "months" ? num(v, "tenure") : num(v, "tenure") * 12);
  const closingPct = num(v, "closingPct");
  const otherUpfront = num(v, "otherUpfront");
  const savings = num(v, "savings");
  const monthlySavings = num(v, "monthlySavings");
  const mode = (["percent", "amount", "loan"].includes(str(v, "mode")) ? str(v, "mode") : "percent") as DownPaymentMode;

  if (price <= 0) return { error: "Enter a property price greater than zero." };
  if (rate < 0 || rate > 60) return { error: "Enter an interest rate between 0% and 60% a year." };
  if (months < 1) return { error: "The loan duration must be at least one month." };
  if (months > 600) return { error: "The loan duration can be at most 50 years (600 months)." };
  if (closingPct < 0 || otherUpfront < 0 || savings < 0 || monthlySavings < 0) return { error: "Costs and savings cannot be negative." };

  let r: DownPaymentResult;
  try {
    r = planDownPayment({
      price,
      mode,
      downPct: num(v, "downPct"),
      downAmount: num(v, "downAmount"),
      loanAmount: num(v, "loanAmount"),
      closingCostPct: closingPct,
      otherUpfront,
      annualRatePct: rate,
      months,
      savings,
      monthlySavings,
      savingsReturnPct: num(v, "returnPct"),
    });
  } catch (e) {
    if (e instanceof DownPaymentError) return { error: e.message };
    throw e;
  }

  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const hasLoan = r.loan > 0;

  const outputs: CalcOutput[] = [
    { label: "Down payment", value: r.downPayment, format: "currency", highlight: true, hint: `${formatPercent(r.downPct, 1)} of the price` },
    { label: "Loan amount", value: r.loan, format: "currency", hint: `loan-to-value ${formatPercent(r.ltvPct, 1)}` },
    { label: "Initial payment (cash at purchase)", value: r.initialPayment, format: "currency", hint: "down payment + closing and other costs" },
  ];
  if (hasLoan) {
    outputs.push(
      { label: "Monthly EMI", value: r.emi, format: "currency", hint: `${yearsMonths(months)} at ${formatPercent(rate, 2)} a year` },
      { label: "Total interest", value: r.totalInterest, format: "currency", hint: `${formatPercent((r.totalInterest / r.loan) * 100, 0)} of the loan` },
    );
  }
  if (savings > 0 || monthlySavings > 0) {
    outputs.push({ label: "Savings gap", value: r.shortfall, format: "currency", hint: "initial payment minus what you have saved" });
    if (r.monthsToGoal !== null) {
      outputs.push({ label: "Time to reach it", value: r.monthsToGoal === 0 ? "You have enough" : yearsMonths(r.monthsToGoal), format: "text", hint: r.monthsToGoal === 0 ? undefined : `saving ${cur(monthlySavings)} a month` });
    } else if (r.shortfall > 0) {
      outputs.push({ label: "Time to reach it", value: "Enter a monthly saving", format: "text" });
    }
  }

  const charts: ChartSpec[] = [
    {
      type: "donut",
      title: "How the price is paid",
      format: "currency",
      data: [
        { label: "Down payment", value: r.downPayment },
        { label: "Loan", value: r.loan },
      ],
      centerLabel: "Price",
      centerValue: cur(price),
    },
  ];
  if (r.closingCosts + r.otherUpfront > 0) {
    charts.push({
      type: "donut",
      title: "What the initial payment covers",
      format: "currency",
      data: [
        { label: "Down payment", value: r.downPayment },
        { label: "Closing and registration", value: r.closingCosts },
        { label: "Other costs", value: r.otherUpfront },
      ],
      centerLabel: "Cash needed",
      centerValue: cur(r.initialPayment),
    });
  }
  if (hasLoan || r.options.length > 0) {
    charts.push({
      type: "bar",
      title: "Monthly EMI at different down payments",
      format: "currency",
      data: r.options.map((o) => ({ label: `${formatPercent(o.pct, o.pct % 1 === 0 ? 0 : 1)}`, value: o.emi })),
    });
  }

  const notes = [
    "A bigger down payment means a smaller loan, a lower EMI and less total interest. The table shows the trade-off, but keep an emergency fund after paying.",
  ];
  if (r.lowDownPayment && hasLoan) notes.push("With under 20% down, lenders in some countries, such as the US, ask for mortgage insurance (PMI), which adds to the monthly cost. Ask your lender about the rule that applies to you.");
  if (r.closingCosts + r.otherUpfront === 0) notes.push("You entered no closing or registration costs. Stamp duty, registration and brokerage are usually due at purchase on top of the down payment.");

  return {
    outputs,
    charts,
    table: {
      title: "What different down payments mean for the loan",
      columns: ["Down payment", "Amount", "Loan", "Monthly EMI", "Total interest"],
      rows: r.options.map((o) => {
        const mine = Math.abs(o.pct - r.downPct) < 0.005;
        return [`${formatPercent(o.pct, o.pct % 1 === 0 ? 0 : 1)}${mine ? " (your plan)" : ""}`, cur(o.downPayment), cur(o.loan), cur(o.emi), cur(o.totalInterest)];
      }),
      maxHeight: 360,
    },
    notes,
    steps: [
      `Down payment = ${mode === "percent" ? `${formatPercent(num(v, "downPct"), 1)} × ${cur(price)}` : mode === "amount" ? "the amount you entered" : `${cur(price)} − loan of ${cur(r.loan)}`} = ${cur(r.downPayment)}`,
      `Loan = ${cur(price)} − ${cur(r.downPayment)} = ${cur(r.loan)}`,
      `Closing costs = ${formatPercent(closingPct, 1)} × ${cur(price)} = ${cur(r.closingCosts)}`,
      `Initial payment = ${cur(r.downPayment)} + ${cur(r.closingCosts)} + ${cur(r.otherUpfront)} other = ${cur(r.initialPayment)}`,
    ],
  };
}

export default function DownPaymentCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="USD"
      storageKey="down-payment-calculator"
      formula={
        <>
          <p>Down payment = property price × down payment %, or property price − loan amount when you start from the loan.</p>
          <p>Initial payment = down payment + closing and registration costs (% of price) + other upfront costs.</p>
          <p>
            The EMI on the remaining loan uses EMI = L × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1), where L is the loan, r the monthly
            rate and n the number of months. Time to save solves for the months n in saved + monthly × n (plus any return on savings) =
            initial payment.
          </p>
        </>
      }
    />
  );
}
