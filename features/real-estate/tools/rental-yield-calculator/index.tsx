"use client";

import { CalculatorTool, bool, num, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { analyzeYield, incomeStatement } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-property", label: "Property and rent" },
  { type: "number", key: "value", label: "Property value or purchase price", default: 7_500_000, min: 0, width: "full" },
  { type: "number", key: "rent", label: "Monthly rent", default: 25_000, min: 0, width: "full" },
  { type: "heading", key: "h-costs", label: "Vacancy and running costs" },
  { type: "number", key: "vacancy", label: "Vacancy", default: 5, min: 0, max: 100, step: 0.5, suffix: "% of year", optional: true, hint: "Time the property sits empty. 5% is about 2.5 weeks a year." },
  { type: "number", key: "mgmt", label: "Management fee", default: 0, min: 0, max: 50, step: 0.5, suffix: "% of rent", optional: true },
  { type: "number", key: "tax", label: "Property tax and insurance", default: 10_000, min: 0, suffix: "/ year", optional: true },
  { type: "number", key: "maintenance", label: "Maintenance and repairs", default: 20_000, min: 0, suffix: "/ year", optional: true, hint: "Costs you pay as the owner, not the tenant." },
  { type: "number", key: "purchaseCost", label: "Purchase costs", default: 5, min: 0, max: 50, step: 0.1, suffix: "% of price", optional: true, width: "full", hint: "Stamp duty, registration, brokerage and legal fees paid when buying." },
  { type: "heading", key: "h-loan", label: "Financing (optional)" },
  { type: "toggle", key: "financed", label: "I am buying with a loan", default: false, width: "full", hint: "Adds cash-on-cash return, loan payments and cash flow after debt." },
  { type: "number", key: "downPct", label: "Down payment", default: 30, min: 0, max: 100, step: 1, suffix: "% of price", showIf: (v) => bool(v, "financed") },
  { type: "number", key: "rate", label: "Interest rate", default: 8.5, min: 0, max: 60, step: 0.05, suffix: "% / year", showIf: (v) => bool(v, "financed") },
  { type: "number", key: "years", label: "Loan term", default: 20, min: 1, max: 50, suffix: "years", showIf: (v) => bool(v, "financed"), width: "full" },
];

function compute(v: Values & { currency: string }): CalcResult {
  const value = num(v, "value");
  const rent = num(v, "rent");
  const vacancy = num(v, "vacancy");
  const mgmt = num(v, "mgmt");
  const tax = num(v, "tax");
  const maintenance = num(v, "maintenance");
  const purchaseCost = num(v, "purchaseCost");
  const financed = bool(v, "financed");
  const downPct = num(v, "downPct", 30);
  const rate = num(v, "rate", 8.5);
  const years = num(v, "years", 20);

  if (value <= 0) return { error: "Enter a property value greater than zero." };
  if (rent <= 0) return { error: "Enter a monthly rent greater than zero." };
  if (vacancy < 0 || vacancy > 100) return { error: "Vacancy must be between 0% and 100% of the year." };
  if (mgmt < 0 || mgmt > 100 || purchaseCost < 0 || tax < 0 || maintenance < 0) return { error: "Fees and costs cannot be negative, and percentages cannot exceed 100%." };
  if (financed && (downPct < 0 || downPct > 100)) return { error: "The down payment must be between 0% and 100% of the price." };
  if (financed && (rate < 0 || rate > 60)) return { error: "Enter an interest rate between 0% and 60% a year." };
  if (financed && (years < 1 || years > 50)) return { error: "The loan term must be between 1 and 50 years." };

  const hasLoan = financed && downPct < 100;
  const r = analyzeYield({
    value,
    monthlyRent: rent,
    vacancyPct: vacancy,
    managementPct: mgmt,
    taxInsurance: tax,
    maintenance,
    purchaseCostPct: purchaseCost,
    loan: hasLoan ? { downPaymentPct: downPct, ratePct: rate, years } : null,
  });
  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });

  const outputs: CalcOutput[] = [
    { label: "Gross rental yield", value: r.grossYieldPct, format: "percent", highlight: true, hint: `annual rent ${cur(r.annualRent)} ÷ property value ${cur(value)}` },
    { label: "Net rental yield", value: r.netYieldPct, format: "percent", hint: "income after vacancy and costs ÷ total purchase cost" },
    { label: "Cap rate", value: r.capRatePct, format: "percent", hint: "net operating income ÷ property value" },
  ];
  if (r.cashOnCashPct !== null) outputs.push({ label: "Cash-on-cash return", value: r.cashOnCashPct, format: "percent", hint: `cash flow after loan ÷ ${cur(r.cashInvested)} invested` });
  outputs.push(
    { label: "Net operating income", value: r.noi, format: "currency", decimals: 0, hint: "per year, before loan payments" },
    { label: "Gross rent multiplier", value: r.grossRentMultiplier, format: "number", decimals: 1, unit: "years", hint: "price ÷ annual rent" },
  );
  if (r.paybackYears !== null) outputs.push({ label: "Payback on total cost", value: r.paybackYears, format: "number", decimals: 1, unit: "years", hint: "total purchase cost ÷ net operating income" });
  if (hasLoan) {
    outputs.push(
      { label: "Monthly cash flow after loan", value: r.monthlyCashFlow, format: "currency", decimals: 0, hint: `loan payment ${cur(r.monthlyEmi)} a month` },
      { label: "Debt service coverage", value: r.dscr ?? 0, format: "number", decimals: 2, unit: "×", hint: "net operating income ÷ loan payments" },
      { label: "Break-even occupancy", value: Math.min(r.breakEvenOccupancyPct, 999), format: "percent", decimals: 0, hint: "share of the year rented to cover costs and the loan" },
    );
  }

  const bars: { label: string; value: number }[] = [
    { label: "Gross yield", value: r.grossYieldPct },
    { label: "Net yield", value: r.netYieldPct },
    { label: "Cap rate", value: r.capRatePct },
  ];
  if (r.cashOnCashPct !== null) bars.push({ label: "Cash-on-cash", value: r.cashOnCashPct });
  const charts: ChartSpec[] = [
    { type: "bar", title: "Return measures", format: "percent", data: bars },
    {
      type: "donut",
      title: "Where a year of rent goes",
      format: "currency",
      data: [
        { label: "Vacancy", value: r.vacancyLoss },
        { label: "Management fee", value: r.managementFee },
        { label: "Tax and insurance", value: r.taxInsurance },
        { label: "Maintenance", value: r.maintenance },
        { label: "Loan payments", value: r.annualDebtService },
        { label: "Left for you", value: Math.max(0, hasLoan ? r.annualCashFlow : r.noi) },
      ],
      centerLabel: "Potential rent",
      centerValue: cur(r.annualRent),
    },
  ];

  const lines = incomeStatement(r, hasLoan);
  const money = (n: number) => `${n < 0 ? "−" : ""}${cur(Math.abs(n))}`;

  const notes = [
    "Gross yield ignores every cost, so it flatters the property. Net yield and cap rate count vacancy and running costs, and net yield also counts the purchase costs you pay up front, so it is the fairer way to compare properties.",
    "Cap rate measures the property itself, before any loan. Cash-on-cash return measures what you earn on the cash you actually put in, so it moves with your financing.",
  ];
  if (hasLoan && r.capRatePct < rate) notes.push(`The cap rate (${formatPercent(r.capRatePct, 2)}) is below the loan rate (${formatPercent(rate, 2)}), so borrowing lowers your return on cash: each extra unit of debt costs more than the property earns.`);
  if (hasLoan && r.annualCashFlow < 0) notes.push("Rent does not cover the loan payments and costs, so you would top up the shortfall from your own pocket each month and rely on price growth for a return.");
  if (r.noi <= 0) notes.push("Rent after vacancy does not cover the running costs you entered, so the net yield is zero or negative.");

  const steps = [
    `Annual rent = ${cur(rent)} × 12 = ${cur(r.annualRent)}`,
    `Gross yield = annual rent ÷ property value = ${cur(r.annualRent)} ÷ ${cur(value)} = ${formatPercent(r.grossYieldPct, 2)}`,
    `Net operating income = rent collected ${cur(r.collectedRent)} − management ${cur(r.managementFee)} − tax and insurance ${cur(r.taxInsurance)} − maintenance ${cur(r.maintenance)} = ${money(r.noi)}`,
    `Net yield = NOI ÷ (price + purchase costs) = ${money(r.noi)} ÷ ${cur(r.totalCost)} = ${formatPercent(r.netYieldPct, 2)}; cap rate = NOI ÷ price = ${formatPercent(r.capRatePct, 2)}`,
  ];
  if (r.cashOnCashPct !== null) steps.push(`Cash-on-cash = (NOI − loan payments) ÷ cash invested = (${money(r.noi)} − ${cur(r.annualDebtService)}) ÷ ${cur(r.cashInvested)} = ${formatNumber(r.cashOnCashPct, { decimals: 2 })}%`);

  return {
    outputs,
    charts,
    table: {
      title: "Yearly income statement",
      columns: ["Line", "Per year", "Per month"],
      rows: lines.map((l) => [l.label, money(l.yearly), money(l.yearly / 12)]),
      maxHeight: 400,
    },
    notes,
    steps,
  };
}

export default function RentalYieldCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="rental-yield-calculator"
      formula={
        <>
          <p>Gross rental yield = annual rent ÷ property value × 100</p>
          <p>
            Net operating income (NOI) = rent collected after vacancy − management fee − property tax and insurance − maintenance. Net yield =
            NOI ÷ (price + purchase costs). Cap rate = NOI ÷ price.
          </p>
          <p>
            With a loan, cash-on-cash return = (NOI − yearly loan payments) ÷ cash invested, where cash invested is the down payment plus
            purchase costs. Gross rent multiplier = price ÷ annual rent, and debt service coverage = NOI ÷ yearly loan payments.
          </p>
        </>
      }
    />
  );
}
