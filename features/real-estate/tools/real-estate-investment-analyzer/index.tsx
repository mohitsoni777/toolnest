"use client";

import { Badge, Card } from "@/components/ui";
import { CalculatorTool, num, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { plural } from "../../_shared/real-estate-p0-1/format";
import { projectInvestment, type InvestResult } from "../../_shared/real-estate-p0-1/invest";
import { equitySeries, scorecard, type Check } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-buy", label: "Property and purchase" },
  { type: "number", key: "price", label: "Purchase price", default: 300_000, min: 0, width: "full" },
  { type: "number", key: "closing", label: "Buying costs", default: 3, min: 0, max: 30, step: 0.1, suffix: "% of price", optional: true },
  { type: "number", key: "upfront", label: "Renovation and upfront costs", default: 5_000, min: 0, optional: true },
  { type: "heading", key: "h-loan", label: "Financing" },
  { type: "number", key: "downPct", label: "Down payment", default: 25, min: 0, max: 100, step: 1, suffix: "% of price", hint: "Use 100% for an all-cash purchase." },
  { type: "number", key: "rate", label: "Loan interest rate", default: 6.75, min: 0, max: 60, step: 0.05, suffix: "% / year" },
  { type: "number", key: "term", label: "Loan term", default: 30, min: 1, max: 50, suffix: "years", width: "full" },
  { type: "heading", key: "h-rent", label: "Rental income" },
  { type: "number", key: "rent", label: "Monthly rent (year 1)", default: 2_200, min: 0 },
  { type: "number", key: "vacancy", label: "Vacancy", default: 5, min: 0, max: 100, step: 0.5, suffix: "% of year", optional: true },
  { type: "number", key: "mgmt", label: "Property management", default: 8, min: 0, max: 50, step: 0.5, suffix: "% of rent", optional: true },
  { type: "number", key: "rentGrowth", label: "Yearly rent increase", default: 3, min: -20, max: 30, step: 0.5, suffix: "%", optional: true },
  { type: "heading", key: "h-costs", label: "Operating costs per year (year 1)" },
  { type: "number", key: "tax", label: "Property tax", default: 3_600, min: 0, optional: true },
  { type: "number", key: "insurance", label: "Insurance", default: 1_200, min: 0, optional: true },
  { type: "number", key: "maintenance", label: "Maintenance and repairs", default: 2_400, min: 0, optional: true },
  { type: "number", key: "otherCosts", label: "HOA, utilities and other", default: 0, min: 0, optional: true },
  { type: "number", key: "costGrowth", label: "Yearly cost increase", default: 3, min: -20, max: 30, step: 0.5, suffix: "%", optional: true, width: "full" },
  { type: "heading", key: "h-growth", label: "Growth and exit" },
  { type: "number", key: "appreciation", label: "Yearly price growth", default: 4, min: -30, max: 50, step: 0.5, suffix: "%" },
  { type: "number", key: "years", label: "Holding period", default: 10, min: 1, max: 40, suffix: "years" },
  { type: "number", key: "selling", label: "Selling costs", default: 5, min: 0, max: 30, step: 0.1, suffix: "% of sale price", optional: true, width: "full" },
  { type: "heading", key: "h-targets", label: "Your targets", hint: "Used for the scorecard only." },
  { type: "number", key: "targetCoc", label: "Target cash-on-cash return", default: 8, min: 0, max: 100, step: 0.5, suffix: "%" },
  { type: "number", key: "targetIrr", label: "Target IRR", default: 10, min: 0, max: 100, step: 0.5, suffix: "%" },
];

const GREEN = "#10b981";
const RED = "#ef4444";

function checkValue(c: Check, currency: string): string {
  if (c.value === null) return "not available";
  if (c.unit === "money") return formatCurrency(c.value, currency, { decimals: 0 });
  if (c.unit === "times") return `${formatNumber(c.value, { decimals: 2 })}×`;
  return `${formatNumber(c.value, { decimals: 1 })}%`;
}

function checkTarget(c: Check, currency: string): string {
  if (c.target === null) return "";
  const word = c.direction === "min" ? "needs at least" : "needs at most";
  if (c.unit === "money") return `${word} ${formatCurrency(c.target, currency, { decimals: 0 })}`;
  if (c.unit === "times") return `${word} ${formatNumber(c.target, { decimals: 2 })}×`;
  return `${word} ${formatNumber(c.target, { decimals: 1 })}%`;
}

function Scorecard({ checks, currency }: { checks: Check[]; currency: string }) {
  const passed = checks.filter((c) => c.status === "pass").length;
  const scored = checks.filter((c) => c.status !== "info").length;
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Investment scorecard</p>
        <Badge tone={passed === scored ? "green" : passed >= scored / 2 ? "amber" : "red"}>
          {passed} of {scored} checks passed
        </Badge>
      </div>
      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {checks.map((c) => (
          <li key={c.id} className="flex items-start justify-between gap-3 py-2 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-zinc-800 dark:text-zinc-200">{c.label}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                This property: {checkValue(c, currency)}
                {c.target !== null && c.id !== "cashflow" ? `, ${checkTarget(c, currency)}` : ""}
              </p>
            </div>
            <Badge tone={c.status === "pass" ? "green" : c.status === "fail" ? "red" : "neutral"}>{c.status === "pass" ? "Pass" : c.status === "fail" ? "Below" : "n/a"}</Badge>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        The checks use your targets and common investor rules of thumb to screen a deal quickly. They are not a recommendation to buy or to pass.
      </p>
    </Card>
  );
}

function compute(v: Values & { currency: string }): CalcResult {
  const price = num(v, "price");
  const downPct = num(v, "downPct", 25);
  const rate = num(v, "rate");
  const term = num(v, "term", 30);
  const rent = num(v, "rent");
  const vacancy = num(v, "vacancy");
  const mgmt = num(v, "mgmt");
  const years = Math.round(num(v, "years", 10));
  const selling = num(v, "selling");
  const costs = [num(v, "tax"), num(v, "insurance"), num(v, "maintenance"), num(v, "otherCosts")];
  const hasLoan = downPct < 100;

  if (price <= 0) return { error: "Enter a purchase price greater than zero." };
  if (downPct < 0 || downPct > 100) return { error: "The down payment must be between 0% and 100% of the price." };
  if (hasLoan && (rate < 0 || rate > 60)) return { error: "Enter an interest rate between 0% and 60% a year." };
  if (hasLoan && (term < 1 || term > 50)) return { error: "The loan term must be between 1 and 50 years." };
  if (rent < 0 || costs.some((c) => c < 0) || num(v, "closing") < 0 || num(v, "upfront") < 0 || selling < 0) return { error: "Rent, costs and fees cannot be negative." };
  if (vacancy < 0 || vacancy > 100 || mgmt < 0 || mgmt > 100) return { error: "Vacancy and management fee must be between 0% and 100%." };
  if (years < 1 || years > 40) return { error: "The holding period must be between 1 and 40 years." };
  if (selling >= 100) return { error: "Selling costs must be less than 100% of the sale price." };

  const annualCosts = costs.reduce((s, c) => s + c, 0);
  const r: InvestResult = projectInvestment({
    price,
    closingCostPct: num(v, "closing"),
    upfrontCosts: num(v, "upfront"),
    downPaymentPct: downPct,
    loanRatePct: rate,
    loanYears: term,
    monthlyRent: rent,
    rentGrowthPct: num(v, "rentGrowth"),
    vacancyPct: vacancy,
    managementPct: mgmt,
    annualExpenses: annualCosts,
    expenseGrowthPct: num(v, "costGrowth"),
    appreciationPct: num(v, "appreciation"),
    sellingCostPct: selling,
    holdYears: years,
  });
  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const money = (n: number) => `${n < 0 ? "−" : ""}${cur(Math.abs(n))}`;
  const period = plural(years, "year");
  const y1 = r.years[0];

  const outputs: CalcOutput[] = [
    r.irrPct !== null
      ? { label: "IRR", value: r.irrPct, format: "percent", highlight: true, hint: `yearly return on your cash over ${period}` }
      : { label: "IRR", value: "Not defined", format: "text", highlight: true, hint: "the cash flows never turn positive" },
    { label: `Total ROI (${period})`, value: r.roiPct, format: "percent", hint: "net profit ÷ cash invested" },
    { label: "Net profit", value: r.totalProfit, format: "currency", decimals: 0 },
    { label: "Equity multiple", value: r.equityMultiple, format: "number", decimals: 2, unit: "×" },
    { label: "Monthly cash flow (year 1)", value: y1.cashFlow / 12, format: "currency", decimals: 0, hint: "after operating costs and loan payments" },
    { label: "Annual cash flow (year 1)", value: y1.cashFlow, format: "currency", decimals: 0 },
    { label: "Cash-on-cash return (year 1)", value: r.cashOnCashPct, format: "percent", hint: `cash flow ÷ ${cur(r.cashInvested)} invested` },
    { label: "Cap rate", value: r.capRatePct, format: "percent", hint: "year-1 NOI ÷ price" },
    { label: "Gross yield", value: r.grossYieldPct, format: "percent", hint: "year-1 rent ÷ price" },
    { label: "Net yield", value: r.netYieldPct, format: "percent", hint: "year-1 NOI ÷ total cost" },
  ];
  if (r.dscr !== null) outputs.push({ label: "Debt service coverage", value: r.dscr, format: "number", decimals: 2, unit: "×", hint: "NOI ÷ loan payments" });
  outputs.push({ label: "Break-even occupancy", value: Math.min(r.breakEvenOccupancyPct, 999), format: "percent", decimals: 0, hint: "share of the year rented to cover costs and the loan" });
  outputs.push(
    { label: "Cash invested", value: r.cashInvested, format: "currency", decimals: 0, hint: hasLoan ? "down payment + buying costs + upfront" : "price + buying costs + upfront" },
    { label: "Property value at exit", value: r.exitValue, format: "currency", decimals: 0, hint: `${formatPercent(num(v, "appreciation"), 1)} growth a year, ${cur(r.exitValue - price)} gain` },
    { label: "Net sale proceeds", value: r.netSaleProceeds, format: "currency", decimals: 0, hint: hasLoan ? "after selling costs and the loan balance" : "after selling costs" },
  );
  if (r.breakEvenYear !== null) outputs.push({ label: "Break-even year", value: `Year ${r.breakEvenYear}`, format: "text", hint: "first year a sale returns your cash" });

  const eq = equitySeries(r, price);
  const charts: ChartSpec[] = [
    {
      type: "line",
      title: "Property value, loan balance and equity",
      format: "currency",
      labels: eq.labels,
      series: hasLoan
        ? [
            { name: "Property value", values: eq.value },
            { name: "Loan balance", values: eq.loan },
            { name: "Equity", values: eq.equity },
          ]
        : [{ name: "Property value", values: eq.value }],
    },
    {
      type: "bar",
      title: "Cash flow after loan payments, by year",
      format: "currency",
      data: r.years.map((y) => ({ label: `Y${y.year}`, value: y.cashFlow, color: y.cashFlow >= 0 ? GREEN : RED })),
    },
    {
      type: "donut",
      title: "Where year-1 rent goes",
      format: "currency",
      data: [
        { label: "Vacancy", value: y1.vacancyLoss },
        { label: "Management", value: y1.managementFee },
        { label: "Operating costs", value: y1.expenses },
        { label: "Loan payments", value: y1.debtService },
        { label: "Cash flow", value: Math.max(0, y1.cashFlow) },
      ],
      centerLabel: "Potential rent",
      centerValue: cur(y1.potentialRent),
    },
  ];

  const checks = scorecard(r, {
    targetCashOnCashPct: num(v, "targetCoc"),
    targetIrrPct: num(v, "targetIrr"),
    loanRatePct: rate,
    hasLoan,
    monthlyRent: rent,
    price,
  });

  const columns = ["Year", "Rent collected", "Operating costs", "NOI", ...(hasLoan ? ["Loan payments"] : []), "Cash flow", "Property value", ...(hasLoan ? ["Loan balance"] : []), "Equity", "Profit if sold"];
  const rows = r.years.map((y) => [
    String(y.year),
    cur(y.collectedRent),
    cur(y.expenses + y.managementFee),
    money(y.noi),
    ...(hasLoan ? [cur(y.debtService)] : []),
    money(y.cashFlow),
    cur(y.propertyValue),
    ...(hasLoan ? [cur(y.loanBalance)] : []),
    cur(y.equity),
    money(y.profitIfSold),
  ]);

  const notes = [
    "Everything is before income tax and capital gains tax. Depreciation allowances, interest deductions and local tax rules can change the real return a lot.",
    "Rent, costs and price growth are assumptions that compound for years, so small changes matter. Try a lower price growth and a higher vacancy to see how the result holds up.",
  ];
  if (hasLoan && r.capRatePct < rate) notes.push(`The cap rate (${formatPercent(r.capRatePct, 2)}) is below the loan rate (${formatPercent(rate, 2)}), so borrowing lowers the cash-on-cash return compared with paying in cash. Most of the return then comes from price growth.`);
  if (y1.cashFlow < 0) notes.push(`The property loses ${cur(Math.abs(y1.cashFlow))} a year in year 1 after loan payments, which you would fund from other income.`);

  const steps = [
    `Year-1 NOI = rent collected ${cur(y1.collectedRent)} − management ${cur(y1.managementFee)} − operating costs ${cur(y1.expenses)} = ${money(y1.noi)}`,
    `Year-1 cash flow = NOI − loan payments = ${money(y1.noi)} − ${cur(y1.debtService)} = ${money(y1.cashFlow)}`,
    `Cash invested = ${cur(r.downPayment)} down + ${cur(r.closingCosts)} buying costs + ${cur(num(v, "upfront"))} upfront = ${cur(r.cashInvested)}`,
    `Sale in year ${years}: ${cur(r.exitValue)} − selling costs ${cur(r.sellingCosts)} − loan ${cur(r.loanPayoff)} = ${cur(r.netSaleProceeds)}`,
    `Net profit = cash flow over ${period} ${money(r.totalCashFlow)} + sale proceeds ${cur(r.netSaleProceeds)} − cash invested ${cur(r.cashInvested)} = ${money(r.totalProfit)}`,
  ];

  return {
    outputs,
    charts,
    extra: <Scorecard checks={checks} currency={v.currency} />,
    table: { title: "Year-by-year projection", columns, rows, maxHeight: 420 },
    notes,
    steps,
  };
}

export default function RealEstateInvestmentAnalyzer() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="USD"
      storageKey="real-estate-investment-analyzer"
      resultsTitle="Analysis"
      formula={
        <>
          <p>
            Each year: rent collected = potential rent × (1 − vacancy); NOI = rent collected − management fee − operating costs; cash flow = NOI −
            loan payments. Rent and costs grow at the yearly rates you set, and the property value grows at the price growth rate.
          </p>
          <p>
            At the end of the holding period: net sale proceeds = value − selling costs − remaining loan. Net profit = total cash flow + net sale
            proceeds − cash invested. ROI = net profit ÷ cash invested. IRR is the yearly rate that makes the cash invested equal to the
            discounted cash flows and sale proceeds.
          </p>
          <p>
            Cap rate = year-1 NOI ÷ price. Cash-on-cash = year-1 cash flow ÷ cash invested. Debt service coverage = NOI ÷ yearly loan payments.
            Break-even occupancy = (operating costs + loan payments) ÷ (potential rent × (1 − management fee)).
          </p>
        </>
      }
    />
  );
}
