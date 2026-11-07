"use client";

import { CalculatorTool, num, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatPercent } from "@/lib/format";
import { plural } from "../../_shared/real-estate-p0-1/format";
import { RentVsBuyError, compareRentVsBuy, type RentVsBuyResult } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-home", label: "Buying the home" },
  { type: "number", key: "price", label: "Home price", default: 400_000, min: 0, width: "full" },
  { type: "number", key: "downPct", label: "Down payment", default: 20, min: 0, max: 100, step: 1, suffix: "% of price" },
  { type: "number", key: "closing", label: "Buying costs", default: 3, min: 0, max: 30, step: 0.1, suffix: "% of price", optional: true, hint: "Closing costs, stamp duty and registration, paid once." },
  { type: "number", key: "rate", label: "Mortgage rate", default: 6.5, min: 0, max: 60, step: 0.05, suffix: "% / year" },
  { type: "number", key: "term", label: "Mortgage term", default: 30, min: 1, max: 50, suffix: "years" },
  { type: "heading", key: "h-own", label: "Costs and growth of owning" },
  { type: "number", key: "ownership", label: "Property tax, insurance and upkeep", default: 2.2, min: 0, max: 15, step: 0.1, suffix: "% of value / year", optional: true, width: "full", hint: "Charged on the home's current value each year. Include maintenance and any society or HOA charges." },
  { type: "number", key: "appreciation", label: "Home price growth", default: 3.5, min: -20, max: 30, step: 0.1, suffix: "% / year" },
  { type: "number", key: "selling", label: "Selling costs", default: 6, min: 0, max: 30, step: 0.1, suffix: "% of price", optional: true },
  { type: "number", key: "taxBenefit", label: "Yearly tax benefit on the loan", default: 0, min: 0, optional: true, width: "full", hint: "Tax you save on loan interest or principal, if your country allows it. Counted while the loan runs." },
  { type: "heading", key: "h-rent", label: "Renting instead" },
  { type: "number", key: "rent", label: "Monthly rent", default: 2_200, min: 0 },
  { type: "number", key: "rentGrowth", label: "Yearly rent increase", default: 3.5, min: -20, max: 30, step: 0.1, suffix: "%", optional: true },
  { type: "number", key: "invest", label: "Return on money you invest instead", default: 6, min: -20, max: 40, step: 0.1, suffix: "% / year", width: "full", hint: "The opportunity cost. The down payment, buying costs and any monthly savings earn this, after tax." },
  { type: "heading", key: "h-time", label: "Time" },
  { type: "number", key: "years", label: "How long you will stay", default: 10, min: 1, max: 40, suffix: "years", width: "full" },
];

const GREEN = "#10b981";
const BLUE = "#2563eb";
const AMBER = "#f59e0b";

function compute(v: Values & { currency: string }): CalcResult {
  const price = num(v, "price");
  const rent = num(v, "rent");
  const years = Math.round(num(v, "years", 10));
  const downPct = num(v, "downPct", 20);
  const rate = num(v, "rate");
  const term = num(v, "term", 30);

  if (price <= 0) return { error: "Enter a home price greater than zero." };
  if (rent < 0) return { error: "Rent cannot be negative." };
  if (downPct < 0 || downPct > 100) return { error: "The down payment must be between 0% and 100% of the price." };
  if (downPct < 100 && (rate < 0 || rate > 60)) return { error: "Enter a mortgage rate between 0% and 60% a year." };
  if (downPct < 100 && (term < 1 || term > 50)) return { error: "The mortgage term must be between 1 and 50 years." };
  if (years < 1 || years > 40) return { error: "The time horizon must be between 1 and 40 years." };
  if (num(v, "selling") >= 100) return { error: "Selling costs must be less than 100% of the sale price." };

  let r: RentVsBuyResult;
  try {
    r = compareRentVsBuy({
      homePrice: price,
      downPct,
      loanRatePct: rate,
      loanYears: term,
      closingPct: num(v, "closing"),
      ownershipPct: num(v, "ownership"),
      appreciationPct: num(v, "appreciation"),
      monthlyRent: rent,
      rentGrowthPct: num(v, "rentGrowth"),
      investReturnPct: num(v, "invest"),
      sellingPct: num(v, "selling"),
      horizonYears: years,
      taxBenefitYear: num(v, "taxBenefit"),
    });
  } catch (e) {
    if (e instanceof RentVsBuyError) return { error: e.message };
    throw e;
  }

  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const money = (n: number) => `${n < 0 ? "−" : ""}${cur(Math.abs(n))}`;
  const period = plural(years, "year");
  const winnerText = r.winner === "buy" ? "Buying" : r.winner === "rent" ? "Renting" : "About equal";

  const outputs: CalcOutput[] = [
    {
      label: `Better option over ${period}`,
      value: winnerText,
      format: "text",
      highlight: true,
      hint: r.winner === "tie" ? "net worth is the same either way" : `${cur(Math.abs(r.advantage))} more net worth`,
    },
    { label: "Net worth if you buy", value: r.buyNetWorth, format: "currency", decimals: 0, hint: "home equity after selling costs, plus any savings invested" },
    { label: "Net worth if you rent", value: r.rentNetWorth, format: "currency", decimals: 0, hint: "down payment, buying costs and monthly savings, invested" },
    {
      label: "Buying is ahead from",
      value: r.breakEvenYear === null ? `Not within ${period}` : r.breakEvenYear === 1 ? "Year 1" : `Year ${r.breakEvenYear}`,
      format: "text",
      hint: "stays ahead of renting from then on",
    },
    { label: "Monthly cost to own (year 1)", value: r.monthlyOwnYear1, format: "currency", decimals: 0, hint: `EMI ${cur(r.emi)} + upkeep and taxes${num(v, "taxBenefit") > 0 ? ", less tax benefit" : ""}` },
    { label: "Monthly rent (year 1)", value: rent, format: "currency", decimals: 0, hint: `rising ${formatPercent(num(v, "rentGrowth"), 1)} a year` },
    { label: "Cash needed to buy", value: r.upfront, format: "currency", decimals: 0, hint: "down payment + buying costs" },
    { label: "Total rent paid", value: r.totalRent, format: "currency", decimals: 0, hint: `over ${period}` },
    { label: "Net cost of buying", value: r.netCostBuy, format: "currency", decimals: 0, hint: "interest + upkeep + fees − price growth, before opportunity cost" },
    { label: "Home value at the end", value: r.homeValueAtEnd, format: "currency", decimals: 0, hint: `${money(r.priceGain)} from price growth` },
  ];

  const labels = r.years.map((y) => `Y${y.year}`);
  const charts: ChartSpec[] = [
    {
      type: "line",
      title: "Net worth if you buy vs if you rent",
      format: "currency",
      labels,
      series: [
        { name: "Buy", values: r.years.map((y) => y.buyNetWorth) },
        { name: "Rent and invest", values: r.years.map((y) => y.rentNetWorth) },
      ],
    },
    {
      type: "bar",
      title: `Where the money goes over ${period}`,
      format: "currency",
      data: [
        { label: "Rent paid", value: r.totalRent, color: BLUE },
        { label: "Interest", value: r.interestPaid, color: AMBER },
        { label: "Upkeep and taxes", value: r.ownershipCosts, color: AMBER },
        { label: "Buy and sell fees", value: r.closingCosts + r.sellingCosts, color: AMBER },
        { label: "Price growth", value: -r.priceGain, color: GREEN },
      ],
    },
  ];

  const notes = [
    "Both paths start with the same money. The renter invests the down payment and buying costs, and each month invests whatever owning would have cost above the rent. If rent is higher than the cost of owning, the buyer invests the difference instead. Net worth compares the two at the end.",
    "Not included: income tax and capital gains tax, moving costs, rent deposits, rent control, and the value of owning for stability or for renovating freely. Enter an after-tax return for the money you would invest.",
  ];
  if (r.winner === "buy" && r.breakEvenYear !== null && r.breakEvenYear > 1) notes.push(`Buying only pulls ahead from year ${r.breakEvenYear}. If you might move before then, renting is likely to leave you better off.`);
  if (r.winner === "rent") notes.push("Renting wins on these numbers mainly because the cash tied up in a home, plus its upkeep and the interest, could earn more elsewhere than the home grows. Higher price growth, longer stays or lower rates favour buying.");
  if (num(v, "invest") >= num(v, "appreciation") + 3) notes.push("Your investment return is well above price growth, which favours renting. Check that it is realistic after tax and for the risk you would take.");

  const steps = [
    `Buy: down payment ${cur(r.downPayment)} + buying costs ${cur(r.closingCosts)} = ${cur(r.upfront)} up front; loan ${cur(r.loan)} at ${formatPercent(rate, 2)} for ${plural(term, "year")} gives an EMI of ${cur(r.emi)}`,
    `Each month owning costs the EMI plus ${formatPercent(num(v, "ownership"), 1)} a year of the home's value for tax, insurance and upkeep`,
    `Rent: ${cur(rent)} a month rising ${formatPercent(num(v, "rentGrowth"), 1)} a year. The renter invests ${cur(r.upfront)} now and the monthly gap, earning ${formatPercent(num(v, "invest"), 1)} a year`,
    `After ${period}: buy = ${cur(r.homeValueAtEnd)} − ${formatPercent(num(v, "selling"), 1)} selling costs − loan ${cur(r.years[r.years.length - 1].loanBalance)} + savings = ${cur(r.buyNetWorth)}; rent = ${cur(r.rentNetWorth)}`,
  ];

  return {
    outputs,
    charts,
    table: {
      title: "Year by year",
      columns: ["Year", "Rent paid", "Cost of owning", "Home value", "Loan balance", "Net worth: buy", "Net worth: rent", "Buying ahead by"],
      rows: r.years.map((y) => [String(y.year), cur(y.rentPaid), cur(y.ownCost), cur(y.homeValue), cur(y.loanBalance), cur(y.buyNetWorth), cur(y.rentNetWorth), money(y.advantage)]),
      maxHeight: 420,
    },
    notes,
    steps,
  };
}

export default function RentVsBuyCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="USD"
      storageKey="rent-vs-buy-calculator"
      resultsTitle="Comparison"
      formula={
        <>
          <p>
            The model runs month by month. Buying: EMI = L × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1) for the loan L, plus
            upkeep, tax and insurance of the yearly percentage × the home&apos;s current value ÷ 12, minus any tax benefit while the loan runs.
            Renting: rent grows once a year by the rent increase.
          </p>
          <p>
            Opportunity cost: the renter starts with the down payment plus buying costs invested at the yearly return, and each month adds the
            amount by which owning costs more than renting. When renting costs more, the buyer invests that difference instead.
          </p>
          <p>
            Net worth if you buy = home value × (1 − selling costs) − remaining loan + the buyer&apos;s invested savings. Net worth if you
            rent = the renter&apos;s invested money. The better option is the one with the higher net worth at your time horizon.
          </p>
        </>
      }
    />
  );
}
