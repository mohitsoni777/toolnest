import { loanSchedule, type LoanSchedule } from "../../_shared/finance-p0-1/math";

/**
 * RBI's loan-to-value ceiling (percent of property value) for individual housing loans in India,
 * by loan size: 90% up to ₹30 lakh, 80% up to ₹75 lakh, 75% above that. Lenders may set lower limits.
 */
export function rbiLtvCapPct(loan: number): number {
  if (loan <= 3_000_000) return 90;
  if (loan <= 7_500_000) return 80;
  return 75;
}

export type DownUnit = "pct" | "amt";

export function downPaymentAmount(propertyValue: number, down: number, unit: DownUnit): number {
  return unit === "pct" ? (propertyValue * down) / 100 : down;
}

export interface HomeLoanInput {
  propertyValue: number;
  downPayment: number;
  ratePct: number;
  months: number;
  /** Loan processing fee as a percent of the loan. */
  processingPct: number;
  /** Stamp duty and registration as a percent of the property value. */
  stampPct: number;
  otherUpfront: number;
  /** Property tax and insurance per year. */
  yearlyRunning: number;
  /** Maintenance or society charges per month. */
  monthlyRunning: number;
  extraMonthly: number;
  lumpYearly: number;
  /** Monthly take-home income; 0 when not given. */
  income: number;
}

export interface HomeLoanResult {
  loan: number;
  /** Loan as a percent of property value. */
  ltv: number;
  scheduled: LoanSchedule;
  plan: LoanSchedule;
  emi: number;
  interest: number;
  /** Principal + interest actually paid as installments and prepayments. */
  repaid: number;
  processingFee: number;
  stampDuty: number;
  /** Down payment + processing fee + stamp duty + other one-time costs. */
  upfront: number;
  /** Property value + interest + one-time costs (excluding the down payment already inside the value). */
  totalCost: number;
  monthlyRunning: number;
  /** EMI plus running costs. */
  monthlyOutgo: number;
  /** EMI as a percent of income, or null without income. */
  emiToIncomePct: number | null;
  monthsSaved: number;
  interestSaved: number;
}

export function homeLoan(i: HomeLoanInput): HomeLoanResult {
  const loan = i.propertyValue - i.downPayment;
  const scheduled = loanSchedule({ principal: loan, annualRatePct: i.ratePct, months: i.months });
  const hasPrepay = i.extraMonthly > 0 || i.lumpYearly > 0;
  const plan = hasPrepay
    ? loanSchedule({ principal: loan, annualRatePct: i.ratePct, months: i.months, extraMonthly: i.extraMonthly, lumpSumYearly: i.lumpYearly })
    : scheduled;
  const processingFee = (loan * i.processingPct) / 100;
  const stampDuty = (i.propertyValue * i.stampPct) / 100;
  const upfront = i.downPayment + processingFee + stampDuty + i.otherUpfront;
  const interest = plan.totalInterest;
  const monthlyRunning = i.yearlyRunning / 12 + i.monthlyRunning;
  return {
    loan,
    ltv: (loan / i.propertyValue) * 100,
    scheduled,
    plan,
    emi: scheduled.payment,
    interest,
    repaid: loan + interest,
    processingFee,
    stampDuty,
    upfront,
    totalCost: i.propertyValue + interest + processingFee + stampDuty + i.otherUpfront,
    monthlyRunning,
    monthlyOutgo: scheduled.payment + monthlyRunning,
    emiToIncomePct: i.income > 0 ? (scheduled.payment / i.income) * 100 : null,
    monthsSaved: scheduled.rows.length - plan.rows.length,
    interestSaved: scheduled.totalInterest - interest,
  };
}
