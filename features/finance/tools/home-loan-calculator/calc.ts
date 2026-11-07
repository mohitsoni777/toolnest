import { bool, num, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber } from "@/lib/format";
import { balanceSeries, loanTable } from "../../_shared/finance-p0-1/loan-view";
import { describeMonths, loanByYear, monthLabel, parseIsoDate } from "../../_shared/finance-p0-1/math";
import { downPaymentAmount, homeLoan, rbiLtvCapPct, type DownUnit } from "./logic";

export const fields: FieldDef[] = [
  { type: "number", key: "value", label: "Property value", default: 5_000_000, min: 0, width: "full" },
  {
    type: "number",
    key: "down",
    label: "Down payment",
    default: 20,
    min: 0,
    units: [
      { value: "pct", label: "% of value" },
      { value: "amt", label: "Amount" },
    ],
  },
  { type: "number", key: "rate", label: "Interest rate", default: 8.5, min: 0, max: 100, step: 0.05, suffix: "% / year" },
  {
    type: "number",
    key: "tenure",
    label: "Loan tenure",
    default: 20,
    min: 0,
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
    ],
  },
  { type: "date", key: "start", label: "Loan start date (optional)", default: "today", optional: true, hint: "Adds calendar months to the schedule." },
  { type: "heading", key: "h-upfront", label: "One-time costs (optional)" },
  { type: "number", key: "processing", label: "Loan processing fee", default: null, min: 0, optional: true, suffix: "% of loan", placeholder: "0", hint: "Enter your lender's rate; it is often under 1%." },
  { type: "number", key: "stamp", label: "Stamp duty & registration", default: null, min: 0, optional: true, suffix: "% of value", placeholder: "0", hint: "Varies by state or country." },
  { type: "number", key: "other", label: "Other one-time costs", default: null, min: 0, optional: true, placeholder: "0", width: "full", hint: "Legal fees, brokerage, furnishing and similar." },
  { type: "heading", key: "h-running", label: "Running costs (optional)" },
  { type: "number", key: "taxIns", label: "Property tax & insurance", default: null, min: 0, optional: true, suffix: "/ year", placeholder: "0" },
  { type: "number", key: "maint", label: "Maintenance / society charges", default: null, min: 0, optional: true, suffix: "/ month", placeholder: "0" },
  { type: "heading", key: "h-prepay", label: "Prepayment (optional)" },
  { type: "number", key: "extra", label: "Extra EMI each month", default: null, min: 0, optional: true, placeholder: "0", hint: "Goes straight to principal." },
  { type: "number", key: "lump", label: "Lump-sum prepayment each year", default: null, min: 0, optional: true, placeholder: "0", hint: "Paid at the end of every 12th month." },
  { type: "heading", key: "h-afford", label: "Affordability (optional)" },
  { type: "number", key: "income", label: "Monthly take-home income", default: null, min: 0, optional: true, placeholder: "0", width: "full", hint: "Used to show the EMI as a share of income." },
  { type: "toggle", key: "monthly", label: "Show month-by-month schedule", default: false, width: "full" },
];

export function compute(v: Values & { currency: string }): CalcResult {
  const cur = v.currency;
  const money = (n: number) => formatCurrency(n, cur, { decimals: cur === "INR" ? 0 : 2 });
  const plain = (n: number) => formatNumber(n, { decimals: 4 });

  const value = num(v, "value");
  const downUnit: DownUnit = str(v, "downUnit", "pct") === "amt" ? "amt" : "pct";
  const downInput = num(v, "down");
  const rate = num(v, "rate");
  const months = Math.round(str(v, "tenureUnit", "years") === "months" ? num(v, "tenure") : num(v, "tenure") * 12);
  const start = parseIsoDate(str(v, "start")) ? str(v, "start") : "";
  const processing = num(v, "processing");
  const stamp = num(v, "stamp");
  const other = num(v, "other");
  const taxIns = num(v, "taxIns");
  const maint = num(v, "maint");
  const extra = num(v, "extra");
  const lump = num(v, "lump");
  const income = num(v, "income");

  if (value <= 0) return { error: "Enter a property value greater than zero." };
  if (downInput < 0) return { error: "The down payment cannot be negative." };
  if (downUnit === "pct" && downInput >= 100) return { error: "A down payment of 100% or more means no loan is needed. Enter a smaller percentage." };
  const down = downPaymentAmount(value, downInput, downUnit);
  if (down >= value) return { error: "The down payment must be less than the property value." };
  if (rate < 0) return { error: "The interest rate cannot be negative." };
  if (rate > 100) return { error: "Enter an interest rate of 100% or less." };
  if (months < 1) return { error: "The loan tenure must be at least one month." };
  if (months > 600) return { error: "The loan tenure can be at most 50 years (600 months)." };
  if ([processing, stamp, other, taxIns, maint, extra, lump, income].some((x) => x < 0)) return { error: "Costs, prepayments and income cannot be negative." };

  const r = homeLoan({
    propertyValue: value,
    downPayment: down,
    ratePct: rate,
    months,
    processingPct: processing,
    stampPct: stamp,
    otherUpfront: other,
    yearlyRunning: taxIns,
    monthlyRunning: maint,
    extraMonthly: extra,
    lumpYearly: lump,
    income,
  });
  const rows = r.plan.rows;
  if (rows.length === 0 || !Number.isFinite(r.emi)) return { error: "These numbers could not be calculated. Check the values and try again." };

  const years = loanByYear(rows);
  const hasPrepay = extra > 0 || lump > 0;
  const oneTime = r.processingFee + r.stampDuty + other;

  const outputs: NonNullable<CalcResult["outputs"]> = [
    { label: "Monthly EMI", value: r.emi, format: "currency", highlight: true, hint: `for ${months} months` },
    { label: "Loan amount", value: r.loan, format: "currency", hint: `${formatNumber(r.ltv, { decimals: 1 })}% of the property value` },
    { label: "Total interest", value: r.interest, format: "currency" },
    { label: "Total payable to the lender", value: r.repaid, format: "currency", hint: "loan amount + interest" },
    { label: "Upfront cash needed", value: r.upfront, format: "currency", hint: oneTime > 0 ? "down payment + one-time costs" : "the down payment" },
    { label: "Total cost of the home", value: r.totalCost, format: "currency", hint: "property value + interest + one-time costs" },
  ];
  if (r.monthlyRunning > 0) outputs.push({ label: "Monthly outgo with running costs", value: r.monthlyOutgo, format: "currency", hint: "EMI + tax, insurance and maintenance" });
  if (r.emiToIncomePct !== null) outputs.push({ label: "EMI as a share of income", value: r.emiToIncomePct, format: "percent", decimals: 1 });
  if (hasPrepay) {
    outputs.push(
      { label: "Loan length with prepayments", value: describeMonths(rows.length), format: "text", hint: `${describeMonths(Math.max(0, r.monthsSaved))} sooner` },
      { label: "Interest saved", value: r.interestSaved, format: "currency" },
    );
  }
  if (start) outputs.push({ label: "Last EMI", value: monthLabel(start, rows.length) ?? "—", format: "text" });

  const warnings: string[] = [];
  if (r.ltv > 90.0001) warnings.push(`The loan is ${formatNumber(r.ltv, { decimals: 1 })}% of the property value. Most lenders will not finance more than 75–90%, so plan for a larger down payment.`);
  else if (cur === "INR" && r.ltv > rbiLtvCapPct(r.loan) + 0.0001) {
    warnings.push(
      `A loan of ${money(r.loan)} is ${formatNumber(r.ltv, { decimals: 1 })}% of the property value. RBI limits housing-loan LTV to ${rbiLtvCapPct(r.loan)}% for loans of this size, so you may need a larger down payment.`,
    );
  }
  if (r.emiToIncomePct !== null && r.emiToIncomePct > 50) {
    warnings.push(`The EMI is ${formatNumber(r.emiToIncomePct, { decimals: 0 })}% of your income. Lenders usually prefer all loan EMIs to stay below about 40–50% of income.`);
  }

  const chart = balanceSeries({ amount: r.loan, months, scheduled: r.scheduled, plan: r.plan, hasExtra: hasPrepay });
  const table = loanTable({ rows, years, start, monthly: bool(v, "monthly"), hasExtra: hasPrepay, money });

  const mr = rate / 12 / 100;
  const steps = [
    `Loan amount = property value − down payment = ${money(value)} − ${money(down)} = ${money(r.loan)} (${formatNumber(r.ltv, { decimals: 1 })}% of the value)`,
    `Monthly rate r = ${plain(rate)}% ÷ 12 = ${plain(mr)}`,
    rate === 0
      ? `EMI = loan ÷ n = ${money(r.loan)} ÷ ${months} = ${money(r.emi)}`
      : `EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1) with P = ${money(r.loan)}, n = ${months} → ${money(r.emi)}`,
    `Total interest = EMI × ${months} − loan amount = ${money(r.scheduled.totalPaid)} − ${money(r.loan)} = ${money(r.scheduled.totalInterest)}`,
  ];

  const notes: string[] = [];
  const first = years[0];
  if (first && first.payment > 0) {
    notes.push(`In the first year about ${Math.round((first.interest / first.payment) * 100)}% of your payments goes to interest; the share falls every year.`);
  }
  notes.push(`Over the full tenure you pay ${formatNumber((r.scheduled.totalInterest / r.loan) * 100, { decimals: 0 })}% of the loan amount again as interest.`);
  if (hasPrepay) {
    notes.push(`Prepayments clear the loan in ${describeMonths(rows.length)} instead of ${describeMonths(months)} and save ${money(r.interestSaved)} in interest.`);
  } else {
    notes.push("Even a small extra EMI or a yearly lump-sum prepayment cuts total interest noticeably. Try the prepayment fields to see by how much.");
  }
  if (cur === "INR") {
    notes.push("In India, interest and principal on a home loan can reduce taxable income under the old tax regime within statutory limits, while the new regime allows no such deduction for a self-occupied home. Check the current limits before relying on them.");
  }

  return {
    outputs,
    warning: warnings.length ? warnings.join(" ") : undefined,
    charts: [
      {
        type: "donut",
        title: "Total cost of the home",
        format: "currency",
        data: [
          { label: "Down payment", value: down },
          { label: "Loan principal", value: r.loan },
          { label: "Interest", value: r.interest },
          { label: "One-time costs", value: oneTime },
        ],
        centerLabel: "Total",
        centerValue: formatCurrency(r.totalCost, cur, { decimals: 0, compact: r.totalCost >= 1e7 }),
      },
      { type: "line", title: "Outstanding loan balance", format: "currency", area: true, labels: chart.labels, series: chart.series },
    ],
    table,
    notes,
    steps,
  };
}
