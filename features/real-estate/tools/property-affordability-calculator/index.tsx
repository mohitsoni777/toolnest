"use client";

import { CalculatorTool, num, str, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { formatQuantity, yearsMonths } from "../../_shared/real-estate-p0-1/format";
import { emiFactor } from "../../_shared/real-estate-p0-1/loan";
import { assessAffordability, type LevelResult } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-income", label: "Monthly income and spending" },
  { type: "number", key: "income", label: "Household income (after tax)", default: 7_000, min: 0, width: "full" },
  { type: "number", key: "expenses", label: "Living expenses", default: 2_800, min: 0, hint: "Food, transport, bills. Leave out loan EMIs and any rent you will stop paying." },
  { type: "number", key: "debts", label: "Existing EMIs and debts", default: 400, min: 0, optional: true, hint: "Car loan, personal loan, card payments." },
  { type: "heading", key: "h-savings", label: "Savings" },
  { type: "number", key: "savings", label: "Cash available for the purchase", default: 80_000, min: 0, width: "full", hint: "Covers the down payment and closing costs. Keep your emergency fund out of this number." },
  { type: "heading", key: "h-loan", label: "Loan and costs" },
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
  { type: "number", key: "minDown", label: "Minimum down payment", default: 10, min: 0, max: 100, step: 0.5, suffix: "% of price", hint: "Set by the lender. Use 0 if there is none." },
  { type: "number", key: "closing", label: "Closing and registration costs", default: 3, min: 0, max: 30, step: 0.1, suffix: "% of price", hint: "Stamp duty, registration, legal fees, brokerage." },
  { type: "number", key: "running", label: "Yearly running costs", default: 1.2, min: 0, max: 10, step: 0.1, suffix: "% of price", width: "full", hint: "Property tax, insurance and maintenance." },
  { type: "number", key: "limit", label: "Share of income for all loan payments", default: 40, min: 10, max: 80, step: 1, suffix: "%", width: "full", hint: "Your comfort level for the balanced case. Conservative uses 10 points less and stretch 10 points more." },
];

const LIMIT_TEXT: Record<LevelResult["limitedBy"], string> = {
  income: "Your income",
  "free cash": "Free cash after expenses",
  savings: "Your savings",
};

function compute(v: Values & { currency: string }): CalcResult {
  const income = num(v, "income");
  const expenses = num(v, "expenses");
  const debts = num(v, "debts");
  const savings = num(v, "savings");
  const rate = num(v, "rate");
  const months = Math.round(str(v, "tenureUnit") === "months" ? num(v, "tenure") : num(v, "tenure") * 12);
  const minDown = num(v, "minDown");
  const closing = num(v, "closing");
  const running = num(v, "running");
  const limit = num(v, "limit", 40);

  if (income <= 0) return { error: "Enter your monthly household income." };
  if (expenses < 0 || debts < 0 || savings < 0) return { error: "Expenses, debts and savings cannot be negative." };
  if (rate < 0 || rate > 60) return { error: "Enter an interest rate between 0% and 60% a year." };
  if (months < 1) return { error: "The loan duration must be at least one month." };
  if (months > 600) return { error: "The loan duration can be at most 50 years (600 months)." };
  if (minDown < 0 || minDown > 100 || closing < 0 || running < 0) return { error: "Percentages must be between 0 and 100 and cannot be negative." };
  if (limit <= 0 || limit > 100) return { error: "The share of income for loan payments must be between 1% and 100%." };

  const levels = assessAffordability({
    income,
    expenses,
    debts,
    savings,
    annualRatePct: rate,
    months,
    minDownPct: minDown,
    closingCostPct: closing,
    runningCostPct: running,
    limitPct: limit,
  });
  const [cons, bal, stretch] = levels;
  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });

  if (stretch.price <= 0) {
    return {
      error:
        savings <= 0
          ? "With no savings available, the minimum down payment and closing costs cannot be covered. Enter the cash you can put toward a purchase."
          : "With these numbers nothing is affordable: your expenses and debts leave no room for a housing payment. Lower the expenses or debts, or raise the income.",
    };
  }

  const outputs: CalcOutput[] = [
    { label: "Affordable property range", value: `${cur(cons.price)} – ${cur(stretch.price)}`, format: "text", highlight: true, hint: "conservative to stretch" },
    { label: "Balanced price", value: bal.price, format: "currency", hint: `${formatNumber(bal.priceToIncome, { decimals: 1 })}× yearly income` },
    { label: "Down payment (balanced)", value: bal.downPayment, format: "currency", hint: `${formatPercent(bal.downPct, 1)} of the price, after ${cur(bal.closingCosts)} closing costs` },
    { label: "Loan (balanced)", value: bal.loan, format: "currency", hint: `${yearsMonths(months)} at ${formatPercent(rate, 2)} a year` },
    { label: "Monthly housing payment (balanced)", value: bal.monthlyTotal, format: "currency", hint: `EMI ${cur(bal.emi)} + running costs ${cur(bal.runningCosts)}` },
    { label: "Money left each month (balanced)", value: bal.leftover, format: "currency", hint: "after expenses, debts and housing" },
    { label: "What limits the balanced price", value: LIMIT_TEXT[bal.limitedBy], format: "text" },
  ];

  const charts: ChartSpec[] = [
    {
      type: "bar",
      title: "Affordable price at each comfort level",
      format: "currency",
      data: levels.map((l) => ({ label: l.label, value: l.price })),
    },
    {
      type: "donut",
      title: "Your monthly income at the balanced price",
      format: "currency",
      data: [
        { label: "Loan EMI", value: bal.emi },
        { label: "Running costs", value: bal.runningCosts },
        { label: "Existing debts", value: debts },
        { label: "Living expenses", value: expenses },
        { label: "Left over", value: Math.max(0, bal.leftover) },
      ],
      centerLabel: "Income",
      centerValue: cur(income),
    },
  ];

  const notes = [
    "Conservative, balanced and stretch differ only in the share of income allowed for all loan payments. Staying near the conservative end leaves room for surprises such as rate rises or a job change.",
    "The price is the most you can pay with these numbers. You also need cash left over for moving, furnishing and an emergency fund.",
  ];
  if (levels.some((l) => l.limitedBy === "savings")) notes.push("At some comfort levels your savings, not your income, set the limit because the minimum down payment and closing costs use up all your cash. Saving more raises the range.");
  if (levels.some((l) => l.leftover < 0)) notes.push("At the stretch level the payment would exceed the money you have left after expenses, so only consider it if you can cut spending.");

  const f = emiFactor(rate, months);
  const k = closing / 100;
  const c = running / 100 / 12;
  const steps = [
    `Housing payment cap = ${formatPercent(limit, 0)} × ${cur(income)} − ${cur(debts)} debts = ${cur(limit / 100 * income - debts)}, limited to the free cash ${cur(income - expenses - debts)} after expenses → ${cur(bal.housingCap)}`,
    `EMI per 1 of loan f = ${formatQuantity(f)}; running costs per 1 of price per month c = ${formatQuantity(c)}; closing costs k = ${formatQuantity(k)} of price`,
    `Price = (cap + f × savings) ÷ (f × (1 + k) + c) = (${cur(bal.housingCap)} + ${formatQuantity(f)} × ${cur(savings)}) ÷ ${formatQuantity(f * (1 + k) + c)} = ${cur(bal.price)}`,
    `Down payment = savings − closing costs = ${cur(savings)} − ${cur(bal.closingCosts)} = ${cur(bal.downPayment)}; loan = ${cur(bal.price)} − ${cur(bal.downPayment)} = ${cur(bal.loan)}`,
  ];

  return {
    outputs,
    charts,
    table: {
      title: "Comfort levels compared",
      columns: ["Level", "Max price", "Down payment", "Loan", "Housing payment", "Loan payments ÷ income", "Limited by"],
      rows: levels.map((l) => [
        l.label,
        cur(l.price),
        cur(l.downPayment),
        cur(l.loan),
        cur(l.monthlyTotal),
        formatPercent(((l.emi + debts) / income) * 100, 0),
        LIMIT_TEXT[l.limitedBy],
      ]),
      align: ["left", "right", "right", "right", "right", "right", "left"],
      maxHeight: 260,
    },
    notes,
    steps,
  };
}

export default function PropertyAffordabilityCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="USD"
      storageKey="property-affordability-calculator"
      formula={
        <>
          <p>Housing payment cap = share of income × income − existing debts, limited to income − expenses − existing debts.</p>
          <p>
            The housing payment is the loan EMI plus running costs. If you spend all your cash S on the down payment and on closing costs
            (k × price P), the loan is P × (1 + k) − S, so the payment is f × (P × (1 + k) − S) + c × P, where f is the EMI per 1 of loan and c
            is the monthly running cost per 1 of price. Solving for the cap gives P = (cap + f × S) ÷ (f × (1 + k) + c).
          </p>
          <p>
            The price is also limited by the minimum down payment m: P ≤ S ÷ (m + k). The lowest of the two is the affordable price. It is a
            planning estimate, not a lender&apos;s decision.
          </p>
        </>
      }
    />
  );
}
