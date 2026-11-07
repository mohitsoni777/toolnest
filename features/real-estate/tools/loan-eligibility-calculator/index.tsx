"use client";

import { CalculatorTool, num, numOrNull, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatPercent } from "@/lib/format";
import { formatQuantity } from "../../_shared/real-estate-p0-1/format";
import { assessEligibility, EligibilityError, type EligibilityResult } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-income", label: "Monthly income and obligations" },
  { type: "number", key: "income", label: "Your net monthly income", default: 100_000, min: 0, width: "full", hint: "Take-home pay after tax." },
  { type: "number", key: "coIncome", label: "Co-applicant income", default: 0, min: 0, optional: true },
  { type: "number", key: "otherIncome", label: "Other regular income", default: 0, min: 0, optional: true, hint: "Rent or interest. Lenders may count only part of it." },
  { type: "number", key: "expenses", label: "Monthly living expenses", default: 45_000, min: 0, hint: "Food, bills, school fees. Leave out loan EMIs and any rent you will stop paying." },
  { type: "number", key: "existingEmi", label: "Existing EMIs and card dues", default: 10_000, min: 0, hint: "Everything you pay each month toward current loans." },
  { type: "heading", key: "h-loan", label: "The loan you want" },
  { type: "number", key: "rate", label: "Interest rate", default: 8.75, min: 0, max: 60, step: 0.05, suffix: "% / year" },
  { type: "number", key: "tenure", label: "Loan tenure", default: 20, min: 1, max: 40, suffix: "years" },
  { type: "number", key: "age", label: "Your age (optional)", default: null, min: 18, max: 100, optional: true, placeholder: "e.g. 35", suffix: "years" },
  { type: "number", key: "maxAge", label: "Loan should end by age", default: 65, min: 30, max: 100, suffix: "years", showIf: (v) => numOrNull(v, "age") !== null },
  { type: "heading", key: "h-rules", label: "Lender rules (editable)" },
  { type: "number", key: "foir", label: "EMI limit (FOIR)", default: 50, min: 10, max: 90, step: 1, suffix: "% of income", hint: "Share of income lenders allow for all EMIs, existing and new. Many use 40–60%." },
  { type: "number", key: "savings", label: "Savings to keep aside", default: 10, min: 0, max: 50, suffix: "% of income", hint: "Used for the comfortable figure." },
  { type: "number", key: "price", label: "Property price (optional)", default: null, min: 0, optional: true, hint: "Adds a loan-to-value cap and the down payment you need." },
  { type: "number", key: "ltv", label: "Maximum loan-to-value", default: 80, min: 10, max: 100, suffix: "% of price", showIf: (v) => num(v, "price") > 0 },
];

function compute(v: Values & { currency: string }): CalcResult {
  const income = num(v, "income");
  const coIncome = num(v, "coIncome");
  const otherIncome = num(v, "otherIncome");
  const expenses = num(v, "expenses");
  const existingEmi = num(v, "existingEmi");
  const rate = num(v, "rate");
  const tenureYears = num(v, "tenure");
  const age = numOrNull(v, "age");
  const maxAge = num(v, "maxAge", 65);
  const foir = num(v, "foir");
  const savings = num(v, "savings");
  const price = numOrNull(v, "price");
  const ltv = num(v, "ltv", 80);

  if (income + coIncome + otherIncome <= 0) return { error: "Enter your monthly income." };
  if (income < 0 || coIncome < 0 || otherIncome < 0 || expenses < 0 || existingEmi < 0) return { error: "Income, expenses and EMIs cannot be negative." };
  if (rate < 0 || rate > 60) return { error: "Enter an interest rate between 0% and 60% a year." };
  if (tenureYears < 1 || tenureYears > 40) return { error: "Loan tenure must be between 1 and 40 years." };
  if (foir <= 0 || foir > 100) return { error: "The EMI limit (FOIR) must be between 1% and 100% of income." };
  if (savings < 0 || savings > 100) return { error: "Savings to keep aside must be between 0% and 100% of income." };
  if (age !== null && (age < 18 || age > 100)) return { error: "Enter an age between 18 and 100, or leave it blank." };
  if (price !== null && price > 0 && (ltv <= 0 || ltv > 100)) return { error: "Loan-to-value must be between 1% and 100%." };

  let r: EligibilityResult;
  try {
    r = assessEligibility({
      income,
      coApplicantIncome: coIncome,
      otherIncome,
      expenses,
      existingEmi,
      annualRatePct: rate,
      tenureMonths: Math.round(tenureYears * 12),
      age,
      maxAgeAtEnd: maxAge,
      foirPct: foir,
      savingsPct: savings,
      propertyPrice: price,
      ltvPct: ltv,
    });
  } catch (e) {
    if (e instanceof EligibilityError) return { error: e.message };
    throw e;
  }

  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const tenureLabel = `${formatQuantity(r.tenureMonths / 12)} years`;
  const low = Math.min(r.comfortableLoan, r.maxLoan);
  const high = r.maxLoan;
  const noRoom = r.maxEmi <= 0;

  const outputs: CalcOutput[] = [
    {
      label: "Estimated loan range",
      value: noRoom ? cur(0) : `${cur(low)} – ${cur(high)}`,
      format: "text",
      highlight: true,
      hint: `at ${formatPercent(rate, 2)} for ${tenureLabel}`,
    },
    { label: "Comfortable loan", value: low, format: "currency", hint: `EMI ${cur(r.comfortableLoanEmi)}, after expenses and savings` },
    { label: "Maximum loan (lender view)", value: high, format: "currency", hint: `EMI ${cur(r.maxLoanEmi)}, within the ${formatPercent(foir, 0)} limit` },
    { label: "Monthly income counted", value: r.totalIncome, format: "currency", hint: "all applicants" },
    { label: "Free cash before the new EMI", value: r.freeCash, format: "currency", hint: "income − expenses − existing EMIs" },
  ];
  if (r.maxLoan > 0) outputs.push({ label: "Total interest at the maximum loan", value: Math.max(0, r.maxLoanEmi * r.tenureMonths - r.maxLoan), format: "currency", hint: `over ${tenureLabel}` });
  if (r.downPaymentAtMax !== null) outputs.push({ label: "Down payment needed", value: r.downPaymentAtMax, format: "currency", hint: "property price minus the maximum loan" });

  const leftover = Math.max(0, r.totalIncome - expenses - existingEmi - r.maxLoanEmi);
  const charts: ChartSpec[] = [
    {
      type: "donut",
      title: "Monthly income at the maximum EMI",
      format: "currency",
      data: [
        { label: "Living expenses", value: expenses },
        { label: "Existing EMIs", value: existingEmi },
        { label: "New EMI", value: r.maxLoanEmi },
        { label: "Left over", value: leftover },
      ],
      centerLabel: "Income",
      centerValue: cur(r.totalIncome),
    },
    {
      type: "bar",
      title: "Loan you could get at the maximum EMI, by tenure",
      format: "currency",
      data: r.byTenure.map((t) => ({ label: `${t.years} yrs`, value: t.loan })),
    },
  ];

  const warnings: string[] = [];
  if (noRoom) warnings.push("Your existing EMIs already use the whole EMI limit, so a lender is unlikely to add a new loan. Closing a loan, adding a co-applicant or raising income would help.");
  if (r.tenureCapped) warnings.push(`The tenure was shortened to ${tenureLabel} so the loan ends by age ${maxAge}, which lowers the loan you qualify for.`);
  if (r.freeCash < 0) warnings.push("Your expenses and existing EMIs are higher than your income, so there is no room for a new EMI without cutting costs.");
  else if (!noRoom && r.maxLoanEmi + expenses + existingEmi > r.totalIncome) warnings.push("At the maximum loan your expenses and EMIs would exceed your income. Treat the comfortable figure as your real budget.");

  const notes = [
    "Lenders also look at your credit score, job stability, age and the property itself, so this is an estimate of capacity, not a loan approval.",
    `The comfortable loan keeps ${formatPercent(savings, 0)} of income free for savings after expenses; the maximum is what the lender's EMI limit would allow.`,
    "A longer tenure raises the loan you qualify for, but you pay interest for more years.",
  ];
  if (r.ltvLimited && r.ltvCap !== null) notes.push(`Your income would support a loan of ${cur(r.maxLoanBeforeLtv)}, but the ${formatPercent(ltv, 0)} loan-to-value limit caps it at ${cur(r.ltvCap)}. The rest must come from your down payment.`);

  const rm = rate / 12 / 100;
  const steps = [
    `Income counted = ${cur(income)} + ${cur(coIncome)} + ${cur(otherIncome)} = ${cur(r.totalIncome)}`,
    `Maximum new EMI = ${formatPercent(foir, 0)} × ${cur(r.totalIncome)} − ${cur(existingEmi)} existing = ${cur(r.maxEmi)}`,
    `Comfortable EMI = ${cur(r.totalIncome)} − ${cur(expenses)} expenses − ${cur(existingEmi)} existing − ${formatPercent(savings, 0)} savings, limited to the maximum = ${cur(r.comfortableEmi)}`,
    rate === 0
      ? `Loan = EMI × n = ${cur(r.maxEmi)} × ${r.tenureMonths} = ${cur(r.maxLoanBeforeLtv)}`
      : `Loan = EMI × (1 − (1 + r)^−n) ÷ r with r = ${formatQuantity(rm)} and n = ${r.tenureMonths}: maximum = ${cur(r.maxLoanBeforeLtv)}`,
  ];

  return {
    outputs,
    warning: warnings.length ? warnings.join(" ") : undefined,
    charts,
    table: {
      title: "Eligible loan by EMI limit (FOIR)",
      columns: ["EMI limit", "EMI available for the new loan", "Eligible loan"],
      rows: r.bands.map((b) => [formatPercent(b.foirPct, 0), cur(b.emi), cur(b.loan)]),
      maxHeight: 260,
    },
    notes,
    steps,
  };
}

export default function LoanEligibilityCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="loan-eligibility-calculator"
      formula={
        <>
          <p>Maximum new EMI = EMI limit (FOIR) × total monthly income − existing EMIs</p>
          <p>Comfortable EMI = income − living expenses − existing EMIs − savings you want to keep, never more than the maximum</p>
          <p>
            Eligible loan = EMI × (1 − (1 + r)<sup>−n</sup>) ÷ r, where r is the monthly interest rate and n is the number of months. This is the
            loan whose EMI equals the EMI you can afford. If you enter a property price, the loan is also limited to the loan-to-value
            percentage of that price.
          </p>
        </>
      }
    />
  );
}
