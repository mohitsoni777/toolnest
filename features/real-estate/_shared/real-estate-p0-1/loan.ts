/**
 * Loan maths shared by the mortgage, EMI, eligibility, down payment, affordability,
 * rent-vs-buy, investment and dashboard tools. Pure functions, no React, no DOM.
 * Rates are annual percentages (8.5 means 8.5% a year), compounded monthly.
 */

export function monthlyRate(annualRatePct: number): number {
  return annualRatePct / 12 / 100;
}

/** Monthly installment (EMI) of a reducing-balance loan. */
export function emi(principal: number, annualRatePct: number, months: number): number {
  if (!(principal > 0) || !(months > 0)) return 0;
  const r = monthlyRate(annualRatePct);
  if (r === 0) return principal / months;
  const f = (1 + r) ** months;
  return (principal * r * f) / (f - 1);
}

/** EMI per 1 unit of loan, handy for solving "how big a loan can this payment carry". */
export function emiFactor(annualRatePct: number, months: number): number {
  return emi(1, annualRatePct, months);
}

/** Largest loan whose EMI over `months` at `annualRatePct` equals `payment` (present value of the payments). */
export function loanForEmi(payment: number, annualRatePct: number, months: number): number {
  if (!(payment > 0) || !(months > 0)) return 0;
  const r = monthlyRate(annualRatePct);
  if (r === 0) return payment * months;
  return (payment * (1 - (1 + r) ** -months)) / r;
}

/** Outstanding balance after `paid` regular EMIs (closed form, no prepayments). */
export function balanceAfter(principal: number, annualRatePct: number, months: number, paid: number): number {
  if (!(principal > 0) || !(months > 0)) return 0;
  const k = Math.min(Math.max(0, paid), months);
  if (k >= months) return 0;
  const pay = emi(principal, annualRatePct, months);
  const r = monthlyRate(annualRatePct);
  if (r === 0) return Math.max(0, principal - pay * k);
  const f = (1 + r) ** k;
  return Math.max(0, principal * f - pay * ((f - 1) / r));
}

export interface ScheduleRow {
  month: number;
  /** Regular installment paid this month (principal + interest), without prepayments. */
  installment: number;
  /** Principal part of the regular installment. */
  principal: number;
  interest: number;
  /** Prepayment applied to principal this month. */
  extra: number;
  /** Outstanding balance at the end of the month. */
  balance: number;
}

export interface LoanPlan {
  principal: number;
  annualRatePct: number;
  /** Scheduled tenure in months. */
  months: number;
  /** Extra amount paid with every installment. Always shortens the tenure. */
  extraMonthly?: number;
  /** Prepayment made at the end of every 12th month. */
  yearlyPrepay?: number;
  /** One-time prepayments at the end of the given month. */
  lumpSums?: { month: number; amount: number }[];
  /** Raises the EMI by this percentage after every 12 months (step-up plan). */
  stepUpPct?: number;
  /** After a yearly or one-time prepayment: keep the EMI (shorter tenure) or lower the EMI (same tenure). */
  prepayMode?: "tenure" | "emi";
}

export interface LoanResult {
  /** The first month's scheduled EMI. */
  emi: number;
  rows: ScheduleRow[];
  totalInterest: number;
  totalPrepaid: number;
  /** Everything paid to the lender: installments plus prepayments. */
  totalPaid: number;
  /** Months until the balance reaches zero. */
  months: number;
}

const EPS = 0.005;

export function simulateLoan(plan: LoanPlan): LoanResult {
  const { principal, annualRatePct } = plan;
  const months = Math.round(plan.months);
  const empty: LoanResult = { emi: 0, rows: [], totalInterest: 0, totalPrepaid: 0, totalPaid: 0, months: 0 };
  if (!(principal > 0) || !(months >= 1)) return empty;

  const r = monthlyRate(annualRatePct);
  const baseEmi = emi(principal, annualRatePct, months);
  const step = Math.max(0, plan.stepUpPct ?? 0) / 100;
  const extraMonthly = Math.max(0, plan.extraMonthly ?? 0);
  const yearly = Math.max(0, plan.yearlyPrepay ?? 0);
  const lumps = new Map<number, number>();
  for (const l of plan.lumpSums ?? []) {
    const m = Math.round(l.month);
    if (l.amount > 0 && m >= 1) lumps.set(m, (lumps.get(m) ?? 0) + l.amount);
  }

  const rows: ScheduleRow[] = [];
  let balance = principal;
  let cur = baseEmi;
  let interestSum = 0;
  let prepaidSum = 0;
  let installmentSum = 0;

  for (let m = 1; m <= months && balance > EPS; m++) {
    const interest = balance * r;
    // The last scheduled month clears whatever is left, which absorbs floating-point dust.
    const installment = m === months ? balance + interest : Math.min(cur, balance + interest);
    const principalPart = installment - interest;
    balance -= principalPart;

    const eventExtra = (m % 12 === 0 ? yearly : 0) + (lumps.get(m) ?? 0);
    const extra = Math.min(extraMonthly + eventExtra, Math.max(0, balance));
    balance -= extra;
    if (balance < EPS) balance = 0;

    rows.push({ month: m, installment, principal: principalPart, interest, extra, balance });
    interestSum += interest;
    prepaidSum += extra;
    installmentSum += installment;

    if (balance > 0) {
      if (plan.prepayMode === "emi" && eventExtra > 0) cur = emi(balance, annualRatePct, months - m);
      if (m % 12 === 0 && step > 0) cur *= 1 + step;
    }
  }

  return {
    emi: baseEmi,
    rows,
    totalInterest: interestSum,
    totalPrepaid: prepaidSum,
    totalPaid: installmentSum + prepaidSum,
    months: rows.length,
  };
}

export interface YearRow {
  year: number;
  /** Installments plus prepayments paid during the year. */
  paid: number;
  /** Principal repaid through regular installments. */
  principal: number;
  interest: number;
  extra: number;
  /** Balance at the end of the year (or when the loan ends). */
  balance: number;
}

export function byYear(rows: ScheduleRow[]): YearRow[] {
  const out: YearRow[] = [];
  for (const r of rows) {
    const y = Math.ceil(r.month / 12);
    const cur = out[y - 1] ?? { year: y, paid: 0, principal: 0, interest: 0, extra: 0, balance: 0 };
    cur.paid += r.installment + r.extra;
    cur.principal += r.principal;
    cur.interest += r.interest;
    cur.extra += r.extra;
    cur.balance = r.balance;
    out[y - 1] = cur;
  }
  return out;
}

/** Balance at the end of each year, starting with `principal` at year 0. Years after payoff are 0. */
export function balanceByYear(principal: number, rows: ScheduleRow[], years: number): number[] {
  const out = [principal];
  for (let y = 1; y <= years; y++) {
    const idx = Math.min(rows.length, y * 12) - 1;
    out.push(idx >= 0 ? rows[idx].balance : 0);
  }
  return out;
}

/**
 * Yearly rate (nominal, compounded monthly) at which the EMIs repay what you actually receive,
 * which is the loan minus upfront fees. Returns null when it cannot be solved.
 */
export function effectiveAnnualRate(principal: number, upfrontFees: number, payment: number, months: number): number | null {
  const net = principal - upfrontFees;
  if (!(net > 0) || !(payment > 0) || !(months >= 1)) return null;
  const pv = (r: number) => (r === 0 ? payment * months : (payment * (1 - (1 + r) ** -months)) / r);
  if (pv(0) < net) return null;
  let lo = 0;
  let hi = 1;
  while (pv(hi) > net && hi < 1000) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (pv(mid) > net) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * 12 * 100;
}

/**
 * Same idea as effectiveAnnualRate for any list of monthly payments (installments plus prepayments):
 * the yearly rate, compounded monthly, at which the payments repay what you actually received.
 */
export function effectiveRateFromPayments(netReceived: number, payments: number[]): number | null {
  if (!(netReceived > 0) || payments.length === 0) return null;
  const pv = (r: number) => {
    let sum = 0;
    let discount = 1;
    for (const p of payments) {
      discount /= 1 + r;
      sum += p * discount;
    }
    return sum;
  };
  if (pv(0) < netReceived) return null;
  let lo = 0;
  let hi = 1;
  while (pv(hi) > netReceived && hi < 1000) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (pv(mid) > netReceived) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * 12 * 100;
}

/** Months a fixed monthly payment needs to clear a loan, or null when it never will. */
export function monthsToRepay(principal: number, annualRatePct: number, payment: number): number | null {
  if (!(principal > 0) || !(payment > 0)) return null;
  const r = monthlyRate(annualRatePct);
  if (r === 0) return Math.ceil(principal / payment);
  if (payment <= principal * r) return null;
  return Math.ceil(-Math.log(1 - (principal * r) / payment) / Math.log(1 + r));
}

/** Months needed to save `target` from `current` plus `monthly`, with the savings earning `annualReturnPct`. */
export function monthsToSave(target: number, current: number, monthly: number, annualReturnPct = 0): number | null {
  if (current >= target) return 0;
  if (!(monthly > 0)) return null;
  const i = monthlyRate(annualReturnPct);
  if (i === 0) return Math.ceil((target - current) / monthly);
  // FV = current(1+i)^n + monthly((1+i)^n − 1)/i  ->  solve for n.
  const n = Math.log((target * i + monthly) / (current * i + monthly)) / Math.log(1 + i);
  return Number.isFinite(n) ? Math.max(0, Math.ceil(n - 1e-9)) : null;
}
