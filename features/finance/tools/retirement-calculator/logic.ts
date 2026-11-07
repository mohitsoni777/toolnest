import { requiredStartingDeposit, simulateGrowth } from "../../_shared/finance-p0-1/math";

export interface RetirementInput {
  currentAge: number;
  retireAge: number;
  /** Age until which the money must last. */
  planUntil: number;
  /** Monthly spending in today's money. */
  monthlyExpense: number;
  /** Pension or other income after retirement, per month in today's money. */
  otherIncome: number;
  inflationPct: number;
  returnBeforePct: number;
  returnAfterPct: number;
  currentSavings: number;
  /** Monthly saving you plan to make; 0 to skip the "your plan" projection. */
  plannedMonthly: number;
  /** Yearly increase of the monthly saving, percent. */
  stepUpPct: number;
}

export interface Drawdown {
  /** Balance after each month of retirement (index 0 is the starting corpus). */
  balances: number[];
  /** Withdrawal in each month of retirement. */
  withdrawals: number[];
  /** Whole months the money covered the full withdrawal, or null when it lasts to the end. */
  lastsMonths: number | null;
  endBalance: number;
}

/** Monthly spending in the j-th month of retirement (prices rise once a year). */
export function withdrawalAt(netMonthlyToday: number, inflationPct: number, accMonths: number, j: number): number {
  return netMonthlyToday * (1 + inflationPct / 100) ** (accMonths / 12 + Math.floor(j / 12));
}

/**
 * Corpus needed at the start of retirement: the present value, at the post-retirement return, of every monthly
 * withdrawal (taken at the start of the month) until the plan ends. A corpus of exactly this size lasts to the last month.
 */
export function corpusNeeded(netMonthlyToday: number, inflationPct: number, accMonths: number, retMonths: number, returnAfterPct: number): number {
  const rho = returnAfterPct / 12 / 100;
  let total = 0;
  for (let j = 0; j < retMonths; j++) total += withdrawalAt(netMonthlyToday, inflationPct, accMonths, j) / (1 + rho) ** j;
  return total;
}

/** Spends `start` month by month and reports when (if ever) it runs out. */
export function drawdown(start: number, netMonthlyToday: number, inflationPct: number, accMonths: number, retMonths: number, returnAfterPct: number): Drawdown {
  const rho = returnAfterPct / 12 / 100;
  const tolerance = Math.max(0.01, Math.abs(start) * 1e-9);
  const balances = [start];
  const withdrawals: number[] = [];
  let balance = start;
  let lastsMonths: number | null = null;
  for (let j = 0; j < retMonths; j++) {
    const w = withdrawalAt(netMonthlyToday, inflationPct, accMonths, j);
    withdrawals.push(w);
    if (lastsMonths === null) {
      balance -= w;
      if (balance < -tolerance) {
        lastsMonths = j;
        balance = 0;
      } else {
        balance = Math.max(0, balance) * (1 + rho);
      }
    }
    balances.push(balance);
  }
  return { balances, withdrawals, lastsMonths, endBalance: balance };
}

export interface RetirementResult {
  accMonths: number;
  retMonths: number;
  yearsToRetire: number;
  /** Spending to fund from savings, per month in today's money. */
  netMonthlyToday: number;
  /** Monthly spending in the first month of retirement. */
  expenseAtRetirement: number;
  corpusNeeded: number;
  /** Today's-money equivalent of the corpus. */
  corpusToday: number;
  /** Current savings grown to retirement. */
  savingsGrown: number;
  gap: number;
  /** First-year monthly saving that closes the gap (0 when none is needed). */
  requiredMonthly: number;
  alreadyOnTrack: boolean;
  /** First year's spending as a percent of the corpus. */
  withdrawalRatePct: number;
  /** Total of the monthly savings if the required plan is followed. */
  contributions: number;
  /** Monthly balances over the whole horizon for the required plan. */
  required: { balances: number[]; flows: number[] };
  /** Your own plan, when a planned amount is given. */
  planned: null | {
    projectedCorpus: number;
    surplus: number;
    lastsMonths: number | null;
    endBalance: number;
    balances: number[];
    flows: number[];
  };
}

/** Month-by-month balances and cash flows (savings are positive, withdrawals negative) for one saving plan. */
function timeline(i: RetirementInput, deposit: number, accMonths: number, retMonths: number, netMonthlyToday: number) {
  const acc = simulateGrowth({
    principal: i.currentSavings,
    ratePct: i.returnBeforePct,
    months: accMonths,
    compounding: "monthly",
    deposit,
    depositEvery: 1,
    depositAt: "start",
    stepUpPct: i.stepUpPct,
  });
  const projected = acc[acc.length - 1].balance;
  const dd = drawdown(projected, netMonthlyToday, i.inflationPct, accMonths, retMonths, i.returnAfterPct);
  const flows: number[] = [];
  for (let m = 1; m <= accMonths; m++) flows.push(acc[m].deposited - acc[m - 1].deposited);
  for (const w of dd.withdrawals) flows.push(-w);
  return {
    projected,
    dd,
    balances: [...acc.map((p) => p.balance), ...dd.balances.slice(1)],
    flows,
    contributions: acc[acc.length - 1].deposited - i.currentSavings,
  };
}

export function retirementPlan(i: RetirementInput): RetirementResult {
  const accMonths = Math.round((i.retireAge - i.currentAge) * 12);
  const retMonths = Math.round((i.planUntil - i.retireAge) * 12);
  const netMonthlyToday = Math.max(0, i.monthlyExpense - i.otherIncome);
  const needed = corpusNeeded(netMonthlyToday, i.inflationPct, accMonths, retMonths, i.returnAfterPct);
  const monthlyBefore = i.returnBeforePct / 12 / 100;
  const savingsGrown = i.currentSavings * (1 + monthlyBefore) ** accMonths;
  const gap = needed - savingsGrown;
  const alreadyOnTrack = gap <= 0;
  const requiredMonthly = alreadyOnTrack ? 0 : requiredStartingDeposit(needed, i.currentSavings, monthlyBefore, accMonths, i.stepUpPct);
  const required = timeline(i, requiredMonthly, accMonths, retMonths, netMonthlyToday);
  const expenseAtRetirement = withdrawalAt(netMonthlyToday, i.inflationPct, accMonths, 0);

  let planned: RetirementResult["planned"] = null;
  if (i.plannedMonthly > 0) {
    const p = timeline(i, i.plannedMonthly, accMonths, retMonths, netMonthlyToday);
    planned = {
      projectedCorpus: p.projected,
      surplus: p.projected - needed,
      lastsMonths: p.dd.lastsMonths,
      endBalance: p.dd.endBalance,
      balances: p.balances,
      flows: p.flows,
    };
  }

  return {
    accMonths,
    retMonths,
    yearsToRetire: accMonths / 12,
    netMonthlyToday,
    expenseAtRetirement,
    corpusNeeded: needed,
    corpusToday: needed / (1 + i.inflationPct / 100) ** (accMonths / 12),
    savingsGrown,
    gap,
    requiredMonthly,
    alreadyOnTrack,
    withdrawalRatePct: needed > 0 ? ((expenseAtRetirement * 12) / needed) * 100 : 0,
    contributions: required.contributions,
    required: { balances: required.balances, flows: required.flows },
    planned,
  };
}

export interface YearRow {
  /** Age at the end of the year. */
  age: number;
  phase: "Saving" | "Retired";
  /** Savings made (positive) or withdrawn (negative) during the year. */
  flow: number;
  balance: number;
}

/** Year-end rows from monthly balances and flows. */
export function yearRows(startAge: number, accMonths: number, balances: number[], flows: number[]): YearRow[] {
  const months = balances.length - 1;
  const rows: YearRow[] = [];
  for (let end = 12; ; end += 12) {
    const e = Math.min(end, months);
    if (e <= 0) break;
    let flow = 0;
    for (let m = end - 12 + 1; m <= e; m++) flow += flows[m - 1] ?? 0;
    rows.push({ age: startAge + e / 12, phase: e <= accMonths ? "Saving" : "Retired", flow, balance: balances[e] });
    if (e >= months) break;
  }
  return rows;
}
