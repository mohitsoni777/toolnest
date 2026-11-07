/**
 * Shared finance math for the finance-p0-1 batch (interest, growth, annuities, loans, inflation).
 * Pure functions only: no React, no DOM, no clock.
 */

/* ------------------------------------------------------------------ */
/* Compounding                                                         */
/* ------------------------------------------------------------------ */

export type Compounding = "annually" | "semiannually" | "quarterly" | "monthly" | "weekly" | "daily" | "continuous";

const PER_YEAR: Record<Exclude<Compounding, "continuous">, number> = {
  annually: 1,
  semiannually: 2,
  quarterly: 4,
  monthly: 12,
  weekly: 52,
  daily: 365,
};

export const COMPOUNDING_OPTIONS: { value: Compounding; label: string }[] = [
  { value: "annually", label: "Annually (1× a year)" },
  { value: "semiannually", label: "Semi-annually (2× a year)" },
  { value: "quarterly", label: "Quarterly (4× a year)" },
  { value: "monthly", label: "Monthly (12× a year)" },
  { value: "weekly", label: "Weekly (52× a year)" },
  { value: "daily", label: "Daily (365× a year)" },
  { value: "continuous", label: "Continuously (e^rt)" },
];

export const COMPOUNDING_NAMES: Record<Compounding, string> = {
  annually: "annual",
  semiannually: "semi-annual",
  quarterly: "quarterly",
  monthly: "monthly",
  weekly: "weekly",
  daily: "daily",
  continuous: "continuous",
};

export function isCompounding(x: string): x is Compounding {
  return x === "continuous" || x in PER_YEAR;
}

/** Number of compounding periods per year, or null for continuous compounding. */
export function periodsPerYear(c: Compounding): number | null {
  return c === "continuous" ? null : PER_YEAR[c];
}

/** Growth multiple of 1 unit after `years` at a nominal annual rate (percent). */
export function growthFactor(ratePct: number, years: number, c: Compounding): number {
  const r = ratePct / 100;
  if (c === "continuous") return Math.exp(r * years);
  const m = PER_YEAR[c];
  return (1 + r / m) ** (m * years);
}

/** Effective annual rate (percent) for a nominal annual rate and compounding frequency. */
export function effectiveAnnualRatePct(ratePct: number, c: Compounding): number {
  return (growthFactor(ratePct, 1, c) - 1) * 100;
}

/** Equivalent growth per month, as a fraction (0.01 = 1%). Monthly compounding gives exactly rate / 12. */
export function monthlyRate(ratePct: number, c: Compounding): number {
  return growthFactor(ratePct, 1 / 12, c) - 1;
}

/** Years for money to double at an effective annual rate (percent). Infinity when the rate is 0. */
export function yearsToDouble(effectiveRatePct: number): number {
  if (effectiveRatePct <= 0) return Infinity;
  return Math.log(2) / Math.log(1 + effectiveRatePct / 100);
}

/* ------------------------------------------------------------------ */
/* Simple interest                                                     */
/* ------------------------------------------------------------------ */

/** I = P × r × t, with r in percent per year and t in years. */
export function simpleInterest(principal: number, ratePctPerYear: number, years: number): number {
  return principal * (ratePctPerYear / 100) * years;
}

export type TimeUnit = "years" | "months" | "days";

export function toYears(value: number, unit: TimeUnit | string): number {
  if (unit === "months") return value / 12;
  if (unit === "days") return value / 365;
  return value;
}

/** "3 years 6 months", "14 months", "45 days". */
export function describeYears(years: number): string {
  if (!Number.isFinite(years) || years < 0) return "—";
  const days = Math.round(years * 365);
  if (years < 1 / 12 - 1e-9) return `${days} ${days === 1 ? "day" : "days"}`;
  const months = Math.round(years * 12);
  return describeMonths(months);
}

export function describeMonths(totalMonths: number): string {
  const months = Math.max(0, Math.round(totalMonths));
  if (months === 12) return "1 year";
  if (months < 24) return `${months} ${months === 1 ? "month" : "months"}`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m === 0 ? `${y} years` : `${y} years ${m} ${m === 1 ? "month" : "months"}`;
}

/* ------------------------------------------------------------------ */
/* Growth with regular deposits (monthly simulation)                   */
/* ------------------------------------------------------------------ */

export interface GrowthOptions {
  /** Amount invested at month 0. */
  principal: number;
  /** Nominal annual rate in percent. */
  ratePct: number;
  /** Whole months to simulate. */
  months: number;
  compounding: Compounding;
  /** Amount added on each deposit date (first-year amount). */
  deposit?: number;
  /** Months between deposits: 1, 3, 6 or 12. */
  depositEvery?: number;
  /** Deposit at the start of the period (annuity due, as SIPs are modeled) or at its end. */
  depositAt?: "start" | "end";
  /** Yearly percentage increase of the deposit amount (step-up). */
  stepUpPct?: number;
}

export interface GrowthPoint {
  month: number;
  /** Cumulative money put in, including the starting principal. */
  deposited: number;
  /** Cumulative interest earned. */
  interest: number;
  balance: number;
}

/** Month-by-month balance. Index 0 is the starting position. */
export function simulateGrowth(o: GrowthOptions): GrowthPoint[] {
  const months = Math.max(0, Math.floor(o.months));
  const i = monthlyRate(o.ratePct, o.compounding);
  const deposit = o.deposit ?? 0;
  const every = Math.max(1, Math.floor(o.depositEvery ?? 1));
  const at = o.depositAt ?? "end";
  const step = 1 + (o.stepUpPct ?? 0) / 100;
  let balance = o.principal;
  let deposited = o.principal;
  const points: GrowthPoint[] = [{ month: 0, deposited, interest: 0, balance }];
  for (let m = 1; m <= months; m++) {
    const amount = deposit * step ** Math.floor((m - 1) / 12);
    if (amount > 0 && at === "start" && (m - 1) % every === 0) {
      balance += amount;
      deposited += amount;
    }
    balance *= 1 + i;
    if (amount > 0 && at === "end" && m % every === 0) {
      balance += amount;
      deposited += amount;
    }
    points.push({ month: m, deposited, interest: balance - deposited, balance });
  }
  return points;
}

export interface GrowthYear {
  year: number;
  /** Money added during this year (excluding the starting principal). */
  deposits: number;
  /** Interest earned during this year. */
  interest: number;
  /** Cumulative money put in, including the starting principal. */
  deposited: number;
  /** Cumulative interest. */
  totalInterest: number;
  balance: number;
}

/** Year-end snapshots (the last year may be partial). */
export function growthByYear(points: GrowthPoint[]): GrowthYear[] {
  const out: GrowthYear[] = [];
  const last = points.length - 1;
  for (let m = 12; ; m += 12) {
    const end = Math.min(m, last);
    if (end <= 0) break;
    const prev = points[Math.min(m - 12, last)];
    const cur = points[end];
    out.push({
      year: m / 12,
      deposits: cur.deposited - prev.deposited,
      interest: cur.interest - prev.interest,
      deposited: cur.deposited,
      totalInterest: cur.interest,
      balance: cur.balance,
    });
    if (end >= last) break;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Annuities and goals                                                 */
/* ------------------------------------------------------------------ */

/** Future value of 1 per period for n periods at periodic rate i (annuity due when `due`). */
export function annuityFactor(i: number, n: number, due: boolean): number {
  if (n <= 0) return 0;
  if (i === 0) return n;
  const f = ((1 + i) ** n - 1) / i;
  return due ? f * (1 + i) : f;
}

/**
 * Level monthly deposit needed so that `current` plus deposits reaches `target` after `months`.
 * Returns a negative number when the current balance alone grows past the target.
 */
export function requiredMonthlyDeposit(target: number, current: number, monthlyRateFraction: number, months: number, due: boolean): number {
  if (months <= 0) return Infinity;
  const grown = current * (1 + monthlyRateFraction) ** months;
  return (target - grown) / annuityFactor(monthlyRateFraction, months, due);
}

/** First deposit amount of a plan whose deposits rise by `stepUpPct` every 12 months (deposits at the start of each month). */
export function requiredStartingDeposit(target: number, current: number, monthlyRateFraction: number, months: number, stepUpPct: number): number {
  if (months <= 0) return Infinity;
  const grown = current * (1 + monthlyRateFraction) ** months;
  const gap = target - grown;
  // Value at the end of the horizon of a first-year deposit of 1.
  const unit = annuityFactorStepUp(monthlyRateFraction, months, stepUpPct);
  return gap / unit;
}

/** Future value of deposits starting at 1 per month (paid at the start of each month) that rise by stepUpPct each year. */
export function annuityFactorStepUp(monthlyRateFraction: number, months: number, stepUpPct: number): number {
  const step = 1 + stepUpPct / 100;
  let balance = 0;
  for (let m = 1; m <= months; m++) {
    balance += step ** Math.floor((m - 1) / 12);
    balance *= 1 + monthlyRateFraction;
  }
  return balance;
}

/**
 * Whole months until `start` plus level deposits reach `target`, or null when it is not reached within `maxMonths`.
 */
export function monthsToReach(target: number, start: number, deposit: number, monthlyRateFraction: number, due: boolean, maxMonths = 1200): number | null {
  if (start >= target) return 0;
  let balance = start;
  for (let m = 1; m <= maxMonths; m++) {
    if (due) balance += deposit;
    balance *= 1 + monthlyRateFraction;
    if (!due) balance += deposit;
    if (balance >= target - 1e-9) return m;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Loans                                                               */
/* ------------------------------------------------------------------ */

export interface LoanRow {
  month: number;
  /** Everything paid this month: scheduled principal + interest + any extra payment. */
  payment: number;
  principal: number;
  interest: number;
  extra: number;
  balance: number;
}

export interface LoanSchedule {
  /** The scheduled monthly installment (EMI), without extra payments. */
  payment: number;
  rows: LoanRow[];
  totalInterest: number;
  totalPaid: number;
  totalExtra: number;
}

/** Equal monthly installment for a reducing-balance loan. Rate is percent per year. */
export function emi(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / months;
  const f = (1 + r) ** months;
  return (principal * r * f) / (f - 1);
}

export interface LoanOptions {
  principal: number;
  annualRatePct: number;
  months: number;
  /** Extra principal paid every month. */
  extraMonthly?: number;
  /** Extra principal paid once a year, in months 12, 24, 36… */
  lumpSumYearly?: number;
}

/** Full month-by-month schedule. Extra payments shorten the loan; the last payment clears the remainder. */
export function loanSchedule(o: LoanOptions): LoanSchedule {
  const months = Math.max(0, Math.round(o.months));
  const pay = emi(o.principal, o.annualRatePct, months);
  const r = o.annualRatePct / 12 / 100;
  const extraMonthly = Math.max(0, o.extraMonthly ?? 0);
  const lump = Math.max(0, o.lumpSumYearly ?? 0);
  const rows: LoanRow[] = [];
  let balance = o.principal;
  let totalInterest = 0;
  let totalExtra = 0;
  for (let m = 1; m <= months && balance > 0.005; m++) {
    const interest = balance * r;
    let principalPart = Math.min(Math.max(pay - interest, 0), balance);
    let extra = extraMonthly + (m % 12 === 0 ? lump : 0);
    extra = Math.max(0, Math.min(extra, balance - principalPart));
    if (m === months) {
      principalPart = balance;
      extra = 0;
    }
    balance -= principalPart + extra;
    if (balance < 0.005) balance = 0;
    totalInterest += interest;
    totalExtra += extra;
    rows.push({ month: m, payment: principalPart + interest + extra, principal: principalPart, interest, extra, balance });
  }
  return {
    payment: pay,
    rows,
    totalInterest,
    totalPaid: rows.reduce((s, x) => s + x.payment, 0),
    totalExtra,
  };
}

export interface LoanYear {
  year: number;
  payment: number;
  principal: number;
  interest: number;
  extra: number;
  balance: number;
}

export function loanByYear(rows: LoanRow[]): LoanYear[] {
  const out: LoanYear[] = [];
  for (const r of rows) {
    const y = Math.ceil(r.month / 12);
    const cur = out[y - 1] ?? { year: y, payment: 0, principal: 0, interest: 0, extra: 0, balance: 0 };
    cur.payment += r.payment;
    cur.principal += r.principal;
    cur.interest += r.interest;
    cur.extra += r.extra;
    cur.balance = r.balance;
    out[y - 1] = cur;
  }
  return out;
}

/**
 * Annual percentage rate (nominal, percent) that makes the monthly payments worth exactly `netProceeds`.
 * `payments[k]` is paid at the end of month k + 1. Returns 0 when the payments do not exceed the proceeds.
 */
export function aprFromPayments(netProceeds: number, payments: number[]): number {
  const total = payments.reduce((s, p) => s + p, 0);
  if (netProceeds <= 0 || total <= netProceeds) return 0;
  const pv = (j: number) => {
    let sum = 0;
    let disc = 1;
    for (const p of payments) {
      disc /= 1 + j;
      sum += p * disc;
    }
    return sum;
  };
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (pv(mid) > netProceeds) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * 12 * 100;
}

/** Number of months needed to repay `balance` with level payments `pay` at a yearly rate (percent). Null when the payment never covers the interest. */
export function monthsToRepay(balance: number, annualRatePct: number, pay: number): number | null {
  if (balance <= 0) return 0;
  if (pay <= 0) return null;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return Math.ceil(balance / pay - 1e-9);
  if (pay <= balance * r) return null;
  return Math.ceil(-Math.log(1 - (balance * r) / pay) / Math.log(1 + r) - 1e-9);
}

/* ------------------------------------------------------------------ */
/* Inflation                                                           */
/* ------------------------------------------------------------------ */

/** What `amount` costs after `years` of inflation at ratePct per year. */
export function inflate(amount: number, ratePct: number, years: number): number {
  return amount * (1 + ratePct / 100) ** years;
}

/** What a future `amount` is worth in today's money. */
export function deflate(amount: number, ratePct: number, years: number): number {
  return amount / (1 + ratePct / 100) ** years;
}

/** Average yearly rate (percent) that takes `start` to `end` over `years`. */
export function averageRatePct(start: number, end: number, years: number): number {
  return ((end / start) ** (1 / years) - 1) * 100;
}

/** Real return (percent) after inflation: (1 + nominal) / (1 + inflation) − 1. */
export function realReturnPct(nominalPct: number, inflationPct: number): number {
  return ((1 + nominalPct / 100) / (1 + inflationPct / 100) - 1) * 100;
}

/* ------------------------------------------------------------------ */
/* Dates (ISO yyyy-mm-dd, no clock)                                    */
/* ------------------------------------------------------------------ */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

/** "Mar 2027" for the date `offsetMonths` after `iso`. Null for an invalid date. */
export function monthLabel(iso: string, offsetMonths: number): string | null {
  const d = parseIsoDate(iso);
  if (!d) return null;
  const idx = d.year * 12 + (d.month - 1) + offsetMonths;
  return `${MONTHS[((idx % 12) + 12) % 12]} ${Math.floor(idx / 12)}`;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
