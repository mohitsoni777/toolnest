import { bool, num, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber } from "@/lib/format";
import { describeYears, parseIsoDate } from "../../_shared/finance-p0-1/math";
import { annualYieldPct, FD_PERIODS, fdMaturity, fdPayout, fdRows, formatIsoDate, maturityDate, tenureYears } from "./logic";

const PAYOUT_NAMES: Record<string, string> = { monthly: "Monthly", quarterly: "Quarterly", halfyearly: "Half-yearly", yearly: "Yearly" };

export const fields: FieldDef[] = [
  { type: "number", key: "amount", label: "Deposit amount", default: 100_000, min: 0, width: "full" },
  { type: "number", key: "rate", label: "Interest rate", default: 7, min: 0, max: 100, step: 0.05, suffix: "% / year" },
  {
    type: "number",
    key: "tenure",
    label: "Tenure",
    default: 5,
    min: 0,
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
      { value: "days", label: "Days" },
    ],
  },
  {
    type: "select",
    key: "payout",
    label: "Interest payout",
    default: "cumulative",
    width: "full",
    hint: "Cumulative adds the interest to the deposit and pays everything at maturity.",
    options: [
      { value: "cumulative", label: "At maturity (cumulative)" },
      { value: "monthly", label: "Paid out every month" },
      { value: "quarterly", label: "Paid out every quarter" },
      { value: "halfyearly", label: "Paid out every half-year" },
      { value: "yearly", label: "Paid out every year" },
    ],
  },
  {
    type: "select",
    key: "compounding",
    label: "Compounding",
    default: "quarterly",
    width: "full",
    hint: "Banks in India usually compound FD interest quarterly; check your bank's terms.",
    options: [
      { value: "quarterly", label: "Quarterly" },
      { value: "monthly", label: "Monthly" },
      { value: "halfyearly", label: "Half-yearly" },
      { value: "yearly", label: "Yearly" },
      { value: "simple", label: "None (simple interest at maturity)" },
    ],
    showIf: (v) => v.payout === "cumulative" || v.payout === undefined,
  },
  { type: "date", key: "start", label: "Deposit date (optional)", default: "today", optional: true, hint: "Shows the maturity date." },
  { type: "toggle", key: "senior", label: "Senior citizen (extra interest)", default: false },
  {
    type: "number",
    key: "seniorExtra",
    label: "Extra rate for senior citizens",
    default: 0.5,
    min: 0,
    max: 5,
    step: 0.05,
    suffix: "%",
    hint: "Many banks add 0.50%; enter your bank's figure.",
    showIf: (v) => Boolean(v.senior),
  },
  { type: "number", key: "tax", label: "Your tax rate on interest (optional)", default: null, min: 0, max: 100, optional: true, suffix: "%", placeholder: "0", width: "full", hint: "Enter your income-tax slab rate to see the post-tax return." },
  { type: "toggle", key: "detail", label: "Show period-by-period schedule", default: false, width: "full" },
];

function tenureText(value: number, unit: string): string {
  const n = formatNumber(value, { decimals: 2 });
  if (unit === "days") return `${n} ${value === 1 ? "day" : "days"}`;
  if (unit === "months") return `${n} ${value === 1 ? "month" : "months"}`;
  return `${n} ${value === 1 ? "year" : "years"}`;
}

export function compute(v: Values & { currency: string }): CalcResult {
  const cur = v.currency;
  const money = (n: number) => formatCurrency(n, cur, { decimals: cur === "INR" ? 0 : 2 });
  const plain = (n: number) => formatNumber(n, { decimals: 4 });

  const amount = num(v, "amount");
  const baseRate = num(v, "rate");
  const senior = bool(v, "senior");
  const extraRate = senior ? num(v, "seniorExtra") : 0;
  const rate = baseRate + extraRate;
  const tenureValue = num(v, "tenure");
  const tenureUnit = str(v, "tenureUnit", "years");
  const years = tenureYears(tenureValue, tenureUnit);
  const payoutKey = str(v, "payout", "cumulative");
  const isPayout = payoutKey !== "cumulative" && payoutKey in PAYOUT_NAMES;
  const compKey = str(v, "compounding", "quarterly") in FD_PERIODS ? str(v, "compounding", "quarterly") : "quarterly";
  const perYear = isPayout ? FD_PERIODS[payoutKey] : FD_PERIODS[compKey];
  const taxPct = num(v, "tax");
  const start = parseIsoDate(str(v, "start")) ? str(v, "start") : "";

  if (amount <= 0) return { error: "Enter a deposit amount greater than zero." };
  if (baseRate < 0 || extraRate < 0) return { error: "The interest rate cannot be negative." };
  if (rate > 100) return { error: "Enter an interest rate of 100% or less." };
  if (tenureValue <= 0 || years <= 0) return { error: "Enter a tenure greater than zero." };
  if (years > 50) return { error: "The tenure can be at most 50 years." };
  if (taxPct < 0 || taxPct > 100) return { error: "Enter a tax rate between 0% and 100%." };

  const maturity = isPayout ? amount : fdMaturity(amount, rate, years, perYear);
  const interest = isPayout ? amount * (rate / 100) * years : maturity - amount;
  if (!Number.isFinite(maturity) || !Number.isFinite(interest)) return { error: "These numbers are too large to calculate. Try smaller values." };
  const received = amount + interest;
  const tax = (interest * taxPct) / 100;
  const maturityOn = start ? maturityDate(start, tenureValue, tenureUnit) : null;
  const tenureLabel = tenureText(tenureValue, tenureUnit);

  const outputs: NonNullable<CalcResult["outputs"]> = [];
  if (isPayout) {
    outputs.push(
      { label: `${PAYOUT_NAMES[payoutKey]} interest payout`, value: fdPayout(amount, rate, perYear), format: "currency", highlight: true, hint: `${formatNumber(rate, { decimals: 2 })}% a year on ${money(amount)}` },
      { label: "Total interest received", value: interest, format: "currency", hint: `over ${tenureLabel}` },
      { label: "Deposit returned at maturity", value: amount, format: "currency" },
      { label: "Total received", value: received, format: "currency", hint: "deposit + all interest payouts" },
    );
  } else {
    outputs.push(
      { label: "Maturity amount", value: maturity, format: "currency", highlight: true, hint: `after ${tenureLabel}` },
      { label: "Total interest earned", value: interest, format: "currency" },
      { label: "Deposit amount", value: amount, format: "currency" },
      { label: "Effective annual yield", value: annualYieldPct(amount, maturity, years), format: "percent", decimals: 3, hint: perYear === 0 ? "simple interest" : "includes compounding" },
    );
  }
  if (maturityOn) outputs.push({ label: "Maturity date", value: formatIsoDate(maturityOn), format: "text" });
  if (taxPct > 0) {
    outputs.push(
      { label: "Tax on interest (estimate)", value: tax, format: "currency", hint: `at ${formatNumber(taxPct, { decimals: 2 })}% of the interest` },
      { label: isPayout ? "Total received after tax" : "Maturity amount after tax", value: received - tax, format: "currency" },
    );
  }

  // Rows: yearly (monthly for tenures up to a year), or every compounding/payout period when asked.
  const detail = bool(v, "detail") && perYear > 0;
  const step = detail ? 1 / perYear : years <= 1 ? 1 / 12 : 1;
  const rows = fdRows(amount, rate, years, perYear, step, isPayout);
  const rowLabel = (at: number, i: number): string | number => {
    if (i === rows.length - 1) return step === 1 ? (Number.isInteger(years) ? i + 1 : `${i + 1} (partial)`) : tenureLabel;
    return step === 1 ? i + 1 : describeYears(at);
  };
  const interestCol = isPayout ? "Interest paid" : "Interest earned";
  const table: NonNullable<CalcResult["table"]> = {
    title: detail ? "Period-by-period schedule" : step === 1 ? "Year-by-year schedule" : "Month-by-month schedule",
    columns: [step === 1 ? "Year" : "After", interestCol, isPayout ? "Interest received so far" : "Interest so far", isPayout ? "Deposit" : "Balance"],
    rows: rows.map((r, i) => [rowLabel(r.at, i), money(r.interest), money(r.total), money(r.balance)]),
    maxHeight: 420,
  };

  // Chart: yearly points (monthly up to a year).
  const chartStep = years <= 1 ? 1 / 12 : years <= 3 ? 0.25 : 1;
  const chartRows = fdRows(amount, rate, years, perYear, chartStep, isPayout);
  const chartLabels = ["Start", ...chartRows.map((r) => (Math.abs(r.at - Math.round(r.at)) < 1e-9 ? `Y${Math.round(r.at)}` : r.at < 1 ? `M${Math.round(r.at * 12)}` : `Y${formatNumber(r.at, { decimals: 2 })}`))];

  const steps: string[] = [];
  if (senior && extraRate > 0) steps.push(`Rate applied = ${plain(baseRate)}% + ${plain(extraRate)}% (senior citizen) = ${plain(rate)}%`);
  if (isPayout) {
    steps.push(
      `Interest per payout = P × r ÷ n = ${money(amount)} × ${plain(rate / 100)} ÷ ${perYear} = ${money(fdPayout(amount, rate, perYear))}`,
      `Total interest = P × r × t = ${money(amount)} × ${plain(rate / 100)} × ${plain(years)} = ${money(interest)}`,
    );
  } else if (perYear === 0) {
    steps.push(`Maturity = P × (1 + r × t) = ${money(amount)} × (1 + ${plain(rate / 100)} × ${plain(years)}) = ${money(maturity)}`);
  } else {
    const whole = Math.abs(years * perYear - Math.round(years * perYear)) < 1e-9;
    steps.push(
      whole
        ? `Maturity = P × (1 + r/n)^(n × t) = ${money(amount)} × (1 + ${plain(rate / 100)}/${perYear})^(${perYear} × ${plain(years)}) = ${money(maturity)}`
        : `Full periods compound at ${plain(rate / 100 / perYear)} each; the days left over earn simple interest at the same yearly rate. Maturity = ${money(maturity)}`,
    );
  }
  steps.push(`Interest = ${isPayout ? "total of the payouts" : "maturity amount − deposit"} = ${money(interest)}`);
  if (taxPct > 0) steps.push(`Tax = interest × ${plain(taxPct)}% = ${money(tax)}; amount after tax = ${money(received - tax)}`);

  const notes: string[] = [];
  if (!isPayout && perYear > 0 && rate > 0) notes.push(`A rate of ${formatNumber(rate, { decimals: 2 })}% compounded ${compKey === "halfyearly" ? "half-yearly" : compKey} is an effective yield of ${formatNumber(annualYieldPct(1, fdMaturity(1, rate, 1, perYear), 1), { decimals: 3 })}% a year.`);
  if (isPayout) notes.push("Payout FDs pay simple interest on the deposit each period, so the deposit does not grow. Cumulative FDs reinvest the interest and usually earn more over time.");
  if (cur === "INR") {
    const yearlyInterest = amount * (rate / 100);
    const threshold = senior ? 100_000 : 50_000;
    notes.push(
      yearlyInterest > threshold
        ? `Interest of about ${money(yearlyInterest)} a year is above the ${money(threshold)} limit above which banks deduct 10% TDS (FY 2026-27 rules, per bank and depositor; verify with your bank). TDS is only an advance payment: the interest is taxed at your slab rate.`
        : "FD interest is taxable at your slab rate. Banks deduct 10% TDS once interest from that bank passes ₹50,000 in a year (₹1,00,000 for senior citizens, FY 2026-27 rules; verify with your bank).",
    );
  } else {
    notes.push("Interest on deposits is usually taxable. Check how your country treats it before relying on the post-tax figure.");
  }
  notes.push("Premature withdrawal normally lowers the rate earned and may carry a penalty. This calculator assumes you hold the deposit until maturity.");

  return {
    outputs,
    warning: years > 10 ? "Most bank FDs run for 10 years or less. Check which tenures your bank actually offers." : undefined,
    charts: [
      {
        type: "donut",
        title: "Where the money comes from",
        format: "currency",
        data:
          taxPct > 0
            ? [
                { label: "Deposit", value: amount },
                { label: "Interest after tax", value: interest - tax },
                { label: "Tax on interest", value: tax },
              ]
            : [
                { label: "Deposit", value: amount },
                { label: "Interest", value: interest },
              ],
        centerLabel: isPayout ? "Total received" : "Maturity",
        centerValue: formatCurrency(received, cur, { decimals: 0, compact: received >= 1e7 }),
      },
      {
        type: "line",
        title: isPayout ? "Interest received over time" : "Growth of the deposit",
        format: "currency",
        area: true,
        labels: chartLabels,
        series: isPayout
          ? [{ name: "Interest received", values: [0, ...chartRows.map((r) => r.total)] }]
          : [{ name: "Balance", values: [amount, ...chartRows.map((r) => r.balance)] }],
      },
    ],
    table,
    notes,
    steps,
  };
}
