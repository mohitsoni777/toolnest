import { emi, simulateLoan, type LoanResult } from "../../_shared/real-estate-p0-1/loan";

export interface MortgageInput {
  principal: number;
  annualRatePct: number;
  months: number;
  /** Extra amount paid on top of every installment. */
  extraMonthly: number;
  propertyTaxYear: number;
  insuranceYear: number;
  hoaMonth: number;
}

export interface MortgageAnalysis {
  /** Regular monthly installment (principal + interest). */
  emi: number;
  /** Schedule without extra payments. */
  plain: LoanResult;
  /** Schedule with the extra payment applied (same as `plain` when there is none). */
  plan: LoanResult;
  interestSaved: number;
  monthsSaved: number;
  monthlyTax: number;
  monthlyInsurance: number;
  monthlyHoa: number;
  /** EMI + extra payment + tax + insurance + HOA, per month. */
  monthlyOutgo: number;
  /** Share of total interest in everything paid under the plan, in percent. */
  interestSharePct: number;
  /** Share of the first year's payments that is interest, in percent. */
  firstYearInterestPct: number;
}

export function analyzeMortgage(i: MortgageInput): MortgageAnalysis {
  const months = Math.round(i.months);
  const extra = Math.max(0, i.extraMonthly);
  const plain = simulateLoan({ principal: i.principal, annualRatePct: i.annualRatePct, months });
  const plan = extra > 0 ? simulateLoan({ principal: i.principal, annualRatePct: i.annualRatePct, months, extraMonthly: extra }) : plain;
  const monthlyTax = Math.max(0, i.propertyTaxYear) / 12;
  const monthlyInsurance = Math.max(0, i.insuranceYear) / 12;
  const monthlyHoa = Math.max(0, i.hoaMonth);
  const firstYear = plan.rows.slice(0, 12);
  const fyInterest = firstYear.reduce((s, r) => s + r.interest, 0);
  const fyPaid = firstYear.reduce((s, r) => s + r.installment + r.extra, 0);
  return {
    emi: emi(i.principal, i.annualRatePct, months),
    plain,
    plan,
    interestSaved: plain.totalInterest - plan.totalInterest,
    monthsSaved: plain.months - plan.months,
    monthlyTax,
    monthlyInsurance,
    monthlyHoa,
    monthlyOutgo: emi(i.principal, i.annualRatePct, months) + extra + monthlyTax + monthlyInsurance + monthlyHoa,
    interestSharePct: plan.totalPaid > 0 ? (plan.totalInterest / plan.totalPaid) * 100 : 0,
    firstYearInterestPct: fyPaid > 0 ? (fyInterest / fyPaid) * 100 : 0,
  };
}
