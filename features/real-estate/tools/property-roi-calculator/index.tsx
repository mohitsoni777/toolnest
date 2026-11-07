"use client";

import { CalculatorTool, bool, num, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatPercent } from "@/lib/format";
import { plural } from "../../_shared/real-estate-p0-1/format";
import { profitBreakdown, runRoi } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-buy", label: "Purchase" },
  { type: "number", key: "price", label: "Purchase price", default: 300_000, min: 0, width: "full" },
  { type: "number", key: "closing", label: "Buying costs", default: 3, min: 0, max: 30, step: 0.1, suffix: "% of price", optional: true, hint: "Closing costs, stamp duty, registration, brokerage." },
  { type: "number", key: "renovation", label: "Renovation and other upfront costs", default: 10_000, min: 0, optional: true },
  { type: "heading", key: "h-income", label: "Income and expenses while you own it" },
  { type: "number", key: "rent", label: "Monthly rent", default: 1_900, min: 0, optional: true, hint: "Leave at 0 for a flip with no rent." },
  { type: "number", key: "vacancy", label: "Vacancy", default: 5, min: 0, max: 100, step: 0.5, suffix: "% of year", optional: true },
  { type: "number", key: "expenses", label: "Running costs per year", default: 5_500, min: 0, optional: true, width: "full", hint: "Property tax, insurance, maintenance and repairs." },
  { type: "number", key: "rentGrowth", label: "Yearly rent increase", default: 3, min: -20, max: 30, step: 0.5, suffix: "%", optional: true },
  { type: "number", key: "costGrowth", label: "Yearly cost increase", default: 3, min: -20, max: 30, step: 0.5, suffix: "%", optional: true },
  { type: "heading", key: "h-sale", label: "Sale" },
  { type: "number", key: "years", label: "Holding period", default: 5, min: 1, max: 40, suffix: "years" },
  { type: "number", key: "appreciation", label: "Yearly price growth", default: 4, min: -30, max: 50, step: 0.5, suffix: "%" },
  { type: "number", key: "selling", label: "Selling costs", default: 3, min: 0, max: 30, step: 0.1, suffix: "% of sale price", optional: true, width: "full", hint: "Agent fees, legal costs and taxes you pay when selling." },
  { type: "heading", key: "h-loan", label: "Financing (optional)" },
  { type: "toggle", key: "financed", label: "I am buying with a loan", default: false, width: "full", hint: "ROI is then measured on the cash you put in, so a loan magnifies gains and losses." },
  { type: "number", key: "downPct", label: "Down payment", default: 25, min: 0, max: 100, step: 1, suffix: "% of price", showIf: (v) => bool(v, "financed") },
  { type: "number", key: "rate", label: "Interest rate", default: 6.5, min: 0, max: 60, step: 0.05, suffix: "% / year", showIf: (v) => bool(v, "financed") },
  { type: "number", key: "term", label: "Loan term", default: 30, min: 1, max: 50, suffix: "years", width: "full", showIf: (v) => bool(v, "financed") },
];

const GREEN = "#10b981";
const RED = "#ef4444";
const BLUE = "#2563eb";

function compute(v: Values & { currency: string }): CalcResult {
  const price = num(v, "price");
  const closing = num(v, "closing");
  const renovation = num(v, "renovation");
  const rent = num(v, "rent");
  const vacancy = num(v, "vacancy");
  const expenses = num(v, "expenses");
  const years = Math.round(num(v, "years", 5));
  const selling = num(v, "selling");
  const financed = bool(v, "financed");
  const downPct = num(v, "downPct", 25);
  const rate = num(v, "rate", 6.5);
  const term = num(v, "term", 30);

  if (price <= 0) return { error: "Enter a purchase price greater than zero." };
  if (closing < 0 || renovation < 0 || rent < 0 || expenses < 0 || selling < 0) return { error: "Costs, rent and fees cannot be negative." };
  if (vacancy < 0 || vacancy > 100) return { error: "Vacancy must be between 0% and 100% of the year." };
  if (years < 1 || years > 40) return { error: "The holding period must be between 1 and 40 years." };
  if (selling >= 100) return { error: "Selling costs must be less than 100% of the sale price." };
  if (financed && (downPct < 0 || downPct > 100)) return { error: "The down payment must be between 0% and 100% of the price." };
  if (financed && (rate < 0 || rate > 60)) return { error: "Enter an interest rate between 0% and 60% a year." };
  if (financed && (term < 1 || term > 50)) return { error: "The loan term must be between 1 and 50 years." };

  const hasLoan = financed && downPct < 100;
  const r = runRoi({
    price,
    closingPct: closing,
    renovation,
    monthlyRent: rent,
    vacancyPct: vacancy,
    annualExpenses: expenses,
    rentGrowthPct: num(v, "rentGrowth"),
    expenseGrowthPct: num(v, "costGrowth"),
    holdYears: years,
    appreciationPct: num(v, "appreciation"),
    sellingPct: selling,
    loan: hasLoan ? { downPaymentPct: downPct, ratePct: rate, years: term } : null,
  });
  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const money = (n: number) => `${n < 0 ? "−" : ""}${cur(Math.abs(n))}`;
  const period = plural(years, "year");

  const outputs: CalcOutput[] = [
    { label: `ROI over ${period}`, value: r.roiPct, format: "percent", highlight: true, hint: "net profit ÷ cash invested" },
    { label: "Net profit", value: r.totalProfit, format: "currency", decimals: 0, hint: "rent + sale − all costs − cash invested" },
    { label: "Average ROI per year", value: r.annualRoiPct, format: "percent", hint: `ROI ÷ ${years}` },
  ];
  if (r.irrPct !== null) outputs.push({ label: "IRR", value: r.irrPct, format: "percent", hint: "yearly return, counting when cash comes in" });
  outputs.push(
    { label: "Cash invested", value: r.cashInvested, format: "currency", decimals: 0, hint: hasLoan ? "down payment + buying costs + renovation" : "price + buying costs + renovation" },
    { label: "Equity multiple", value: r.equityMultiple, format: "number", decimals: 2, unit: "×", hint: "cash back for every 1 invested" },
    { label: "Rent collected", value: r.totalRent, format: "currency", decimals: 0, hint: `over ${period}, after vacancy` },
    { label: "Running costs", value: r.totalExpenses, format: "currency", decimals: 0, hint: `over ${period}` },
  );
  if (hasLoan) outputs.push({ label: "Loan payments", value: r.totalDebtService, format: "currency", decimals: 0, hint: `${cur(r.monthlyEmi)} a month` });
  outputs.push(
    { label: "Sale price", value: r.exitValue, format: "currency", decimals: 0, hint: `after ${formatPercent(num(v, "appreciation"), 1)} a year growth` },
    { label: "Net sale proceeds", value: r.netSaleProceeds, format: "currency", decimals: 0, hint: hasLoan ? "after selling costs and repaying the loan" : "after selling costs" },
    { label: "Break-even sale price", value: r.breakEvenSalePrice, format: "currency", decimals: 0, hint: "sale price that returns your cash invested" },
    { label: "Break-even year", value: r.breakEvenYear === null ? "Not within the period" : `Year ${r.breakEvenYear}`, format: "text", hint: "first year a sale returns your cash" },
  );

  const parts = profitBreakdown(r);
  const charts: ChartSpec[] = [
    {
      type: "bar",
      title: "How the profit is made",
      format: "currency",
      data: [
        ...parts.map((p) => ({ label: p.label, value: p.value, color: p.value >= 0 ? GREEN : RED })),
        { label: "Net profit", value: r.totalProfit, color: BLUE },
      ],
    },
    {
      type: "line",
      title: "Profit if you sold at the end of each year",
      format: "currency",
      area: true,
      labels: r.years.map((y) => `Y${y.year}`),
      series: [{ name: "Profit if sold", values: r.years.map((y) => y.profitIfSold) }],
    },
  ];

  const columns = ["Year", "Rent collected", "Running costs", ...(hasLoan ? ["Loan payments"] : []), "Net cash flow", "Property value", ...(hasLoan ? ["Loan balance"] : []), "Profit if sold"];
  const rows = r.years.map((y) => [
    String(y.year),
    cur(y.collectedRent),
    cur(y.expenses + y.managementFee),
    ...(hasLoan ? [cur(y.debtService)] : []),
    money(y.cashFlow),
    cur(y.propertyValue),
    ...(hasLoan ? [cur(y.loanBalance)] : []),
    money(y.profitIfSold),
  ]);

  const notes = [
    "ROI here is net profit divided by the cash you actually invested. It is before income tax and capital gains tax, which depend on where you live.",
    "IRR is the single yearly rate that makes your cash in and cash out balance. It is lower than average ROI per year when most of the profit arrives at the sale, and it is the better way to compare investments held for different lengths of time.",
  ];
  if (hasLoan) notes.push("With a loan the ROI is measured on your down payment, so gains and losses are both amplified. If the property earns less than the interest you pay, borrowing lowers your return.");
  if (r.totalProfit < 0) notes.push("These assumptions lose money. Check the sale price assumption first, because price growth usually decides the outcome.");

  const steps = [
    `Cash invested = ${hasLoan ? `down payment ${cur(r.downPayment)}` : `price ${cur(price)}`} + buying costs ${cur(r.closingCosts)} + renovation ${cur(renovation)} = ${cur(r.cashInvested)}`,
    `Net cash flow over ${period} = rent ${cur(r.totalRent)} − running costs ${cur(r.totalExpenses)}${hasLoan ? ` − loan payments ${cur(r.totalDebtService)}` : ""} = ${money(r.totalCashFlow)}`,
    `Net sale proceeds = sale price ${cur(r.exitValue)} − selling costs ${cur(r.sellingCosts)}${hasLoan ? ` − loan balance ${cur(r.loanPayoff)}` : ""} = ${cur(r.netSaleProceeds)}`,
    `Net profit = cash flow + sale proceeds − cash invested = ${money(r.totalCashFlow)} + ${cur(r.netSaleProceeds)} − ${cur(r.cashInvested)} = ${money(r.totalProfit)}`,
    `ROI = ${money(r.totalProfit)} ÷ ${cur(r.cashInvested)} = ${formatPercent(r.roiPct, 2)}`,
  ];

  return {
    outputs,
    charts,
    table: { title: "Year by year", columns, rows, maxHeight: 420 },
    notes,
    steps,
  };
}

export default function PropertyRoiCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="USD"
      storageKey="property-roi-calculator"
      formula={
        <>
          <p>ROI = net profit ÷ cash invested × 100</p>
          <p>
            Cash invested = down payment (or the full price) + buying costs + renovation. Net profit = rent collected − running costs − loan
            payments + net sale proceeds − cash invested. Net sale proceeds = sale price − selling costs − remaining loan balance, where the
            sale price is the purchase price grown at the yearly price growth rate.
          </p>
          <p>
            Rent grows and costs grow at the yearly rates you enter. IRR is the rate at which the cash flows, with the sale proceeds in the
            final year, have a net present value of zero.
          </p>
        </>
      }
    />
  );
}
