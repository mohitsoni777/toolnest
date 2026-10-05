export interface AmortizationRow {
  month: number;
  payment: number;
  interest: number;
  principal: number;
  balance: number;
}

/** Monthly installment for a reducing-balance loan. Rate is % per year. */
export function emi(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / months;
  const f = (1 + r) ** months;
  return (principal * r * f) / (f - 1);
}

export function amortization(principal: number, annualRatePct: number, months: number): AmortizationRow[] {
  const pay = emi(principal, annualRatePct, months);
  const r = annualRatePct / 12 / 100;
  const rows: AmortizationRow[] = [];
  let balance = principal;
  for (let m = 1; m <= months; m++) {
    const interest = balance * r;
    // Last payment clears any rounding remainder.
    const principalPart = m === months ? balance : pay - interest;
    balance = Math.max(0, balance - principalPart);
    rows.push({ month: m, payment: principalPart + interest, interest, principal: principalPart, balance });
  }
  return rows;
}

export interface YearRow {
  year: number;
  principal: number;
  interest: number;
  balance: number;
}

export function byYear(rows: AmortizationRow[]): YearRow[] {
  const out: YearRow[] = [];
  for (const r of rows) {
    const y = Math.ceil(r.month / 12);
    const cur = out[y - 1] ?? { year: y, principal: 0, interest: 0, balance: 0 };
    cur.principal += r.principal;
    cur.interest += r.interest;
    cur.balance = r.balance;
    out[y - 1] = cur;
  }
  return out;
}
