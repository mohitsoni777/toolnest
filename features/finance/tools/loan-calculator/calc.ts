import { bool, num, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber } from "@/lib/format";
import { balanceSeries, loanTable } from "../../_shared/finance-p0-1/loan-view";
import { describeMonths, loanByYear, monthLabel, parseIsoDate } from "../../_shared/finance-p0-1/math";
import { feeAmount, summarizeLoan, type FeeUnit } from "./logic";

export const fields: FieldDef[] = [
  { type: "number", key: "amount", label: "Loan amount", default: 25_000, min: 0, width: "full" },
  { type: "number", key: "rate", label: "Interest rate", default: 8, min: 0, max: 100, step: 0.05, suffix: "% / year" },
  {
    type: "number",
    key: "term",
    label: "Loan term",
    default: 5,
    min: 0,
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
    ],
  },
  { type: "date", key: "start", label: "Start date (optional)", default: "today", optional: true, hint: "Adds calendar months to the schedule." },
  { type: "heading", key: "h-extras", label: "Fees and extra payments (optional)" },
  {
    type: "number",
    key: "fee",
    label: "Upfront fee",
    default: 1,
    min: 0,
    optional: true,
    units: [
      { value: "pct", label: "% of loan" },
      { value: "flat", label: "Flat amount" },
    ],
    hint: "Processing or origination fee, paid upfront or deducted from the loan.",
  },
  { type: "number", key: "extra", label: "Extra payment each month", default: null, min: 0, optional: true, placeholder: "0", hint: "Goes straight to principal." },
  { type: "toggle", key: "monthly", label: "Show month-by-month schedule", default: false, width: "full" },
];

export function compute(v: Values & { currency: string }): CalcResult {
  const cur = v.currency;
  const money = (n: number) => formatCurrency(n, cur, { decimals: 2 });
  const plain = (n: number) => formatNumber(n, { decimals: 4 });

  const amount = num(v, "amount");
  const rate = num(v, "rate");
  const months = Math.round(str(v, "termUnit", "years") === "months" ? num(v, "term") : num(v, "term") * 12);
  const feeUnit: FeeUnit = str(v, "feeUnit", "pct") === "flat" ? "flat" : "pct";
  const feeInput = num(v, "fee");
  const extra = num(v, "extra");
  const start = parseIsoDate(str(v, "start")) ? str(v, "start") : "";

  if (amount <= 0) return { error: "Enter a loan amount greater than zero." };
  if (rate < 0) return { error: "The interest rate cannot be negative." };
  if (rate > 100) return { error: "Enter an interest rate of 100% or less." };
  if (months < 1) return { error: "The loan term must be at least one month." };
  if (months > 600) return { error: "The loan term can be at most 50 years (600 months)." };
  if (feeInput < 0 || extra < 0) return { error: "Fees and extra payments cannot be negative." };
  const fee = feeAmount(amount, feeInput, feeUnit);
  if (fee >= amount) return { error: "The upfront fee must be smaller than the loan amount." };

  const s = summarizeLoan({ amount, ratePct: rate, months, fee, extraMonthly: extra });
  const rows = s.plan.rows;
  if (rows.length === 0 || !Number.isFinite(s.plan.payment)) return { error: "These numbers could not be calculated. Check the amount, rate and term." };
  const years = loanByYear(rows);
  const hasExtra = extra > 0;
  const payoffMonths = rows.length;

  const outputs: NonNullable<CalcResult["outputs"]> = [
    {
      label: "Monthly payment",
      value: s.scheduled.payment,
      format: "currency",
      highlight: true,
      hint: hasExtra ? `plus ${money(extra)} extra, for up to ${months} months` : `for ${months} months`,
    },
    { label: "Total interest", value: s.interest, format: "currency" },
    { label: "Total repaid (principal + interest)", value: s.repaid, format: "currency" },
  ];
  if (fee > 0) {
    outputs.push(
      { label: "Total cost of borrowing", value: s.cost, format: "currency", hint: "interest + upfront fee" },
      { label: "APR including fee", value: s.apr, format: "percent", decimals: 2, hint: `vs ${formatNumber(rate, { decimals: 2 })}% interest rate` },
    );
  }
  outputs.push({ label: "Loan length", value: describeMonths(payoffMonths), format: "text", hint: hasExtra ? `${describeMonths(Math.max(0, s.monthsSaved))} sooner than scheduled` : undefined });
  if (start) outputs.push({ label: "Last payment", value: monthLabel(start, payoffMonths) ?? "—", format: "text" });
  if (hasExtra) outputs.push({ label: "Interest saved", value: s.interestSaved, format: "currency", hint: `${s.monthsSaved} fewer ${s.monthsSaved === 1 ? "payment" : "payments"}` });

  const chart = balanceSeries({ amount, months, scheduled: s.scheduled, plan: s.plan, hasExtra });
  const table = loanTable({ rows, years, start, monthly: bool(v, "monthly"), hasExtra, money });

  const r = rate / 12 / 100;
  const steps = [
    `Monthly rate r = ${plain(rate)}% ÷ 12 = ${plain(r * 100)}% (${plain(r)})`,
    rate === 0
      ? `Payment = P ÷ n = ${money(amount)} ÷ ${months} = ${money(s.scheduled.payment)}`
      : `Payment = P × r × (1 + r)^n ÷ ((1 + r)^n − 1) = ${money(amount)} × ${plain(r)} × ${plain((1 + r) ** months)} ÷ (${plain((1 + r) ** months)} − 1) = ${money(s.scheduled.payment)}`,
    `Total of ${months} payments = ${money(s.scheduled.payment)} × ${months} = ${money(s.scheduled.payment * months)}`,
    `Interest = total paid − loan amount = ${money(s.scheduled.totalPaid)} − ${money(amount)} = ${money(s.scheduled.totalInterest)}`,
  ];
  if (fee > 0) steps.push(`You receive ${money(amount - fee)} after the ${money(fee)} fee; the APR is the rate that discounts all payments to that amount.`);

  const first = years[0];
  const notes: string[] = [];
  if (first && first.payment > 0) {
    notes.push(`In the first year about ${Math.round((first.interest / first.payment) * 100)}% of what you pay goes to interest; that share falls every year.`);
  }
  if (hasExtra) {
    notes.push(
      `Paying ${money(extra)} extra each month clears the loan in ${describeMonths(payoffMonths)} instead of ${describeMonths(months)} and saves ${money(s.interestSaved)} in interest.`,
    );
  }
  notes.push("The result covers principal, interest and the fee you entered. Insurance, taxes and late charges are not included.");

  return {
    outputs,
    charts: [
      {
        type: "donut",
        title: "Where your money goes",
        format: "currency",
        data: [
          { label: "Principal", value: amount },
          { label: "Interest", value: s.interest },
          { label: "Upfront fee", value: fee },
        ],
        centerLabel: "Total cost",
        centerValue: formatCurrency(s.repaid + fee, cur, { decimals: 0 }),
      },
      {
        type: "line",
        title: "Remaining balance",
        format: "currency",
        area: true,
        labels: chart.labels,
        series: chart.series,
      },
    ],
    table,
    notes,
    steps,
  };
}
