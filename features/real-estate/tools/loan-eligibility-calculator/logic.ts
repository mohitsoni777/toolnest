import { emi, loanForEmi } from "../../_shared/real-estate-p0-1/loan";

export interface EligibilityInput {
  /** Applicant's net monthly income. */
  income: number;
  coApplicantIncome: number;
  otherIncome: number;
  /** Monthly living costs, excluding loan EMIs. */
  expenses: number;
  /** EMIs and card dues you already pay each month. */
  existingEmi: number;
  annualRatePct: number;
  /** Requested tenure in months. */
  tenureMonths: number;
  /** Applicant's age in years, if known. Used to cap the tenure. */
  age: number | null;
  /** Age by which the loan should end. */
  maxAgeAtEnd: number;
  /** Share of total income lenders allow for all EMIs (FOIR), in percent. */
  foirPct: number;
  /** Share of income you want to keep aside as savings, in percent. */
  savingsPct: number;
  propertyPrice: number | null;
  /** Maximum loan-to-value ratio, in percent. */
  ltvPct: number;
}

export interface EligibilityResult {
  totalIncome: number;
  /** Tenure actually used, in months, after the age cap. */
  tenureMonths: number;
  tenureCapped: boolean;
  /** Largest EMI a lender would allow for the new loan. */
  maxEmi: number;
  /** EMI that still leaves your expenses and savings covered. */
  comfortableEmi: number;
  maxLoan: number;
  comfortableLoan: number;
  /** Maximum loan before the property-value cap is applied. */
  maxLoanBeforeLtv: number;
  ltvCap: number | null;
  ltvLimited: boolean;
  /** Free cash each month after expenses and existing EMIs. */
  freeCash: number;
  maxLoanEmi: number;
  comfortableLoanEmi: number;
  downPaymentAtMax: number | null;
  bands: { foirPct: number; emi: number; loan: number }[];
  byTenure: { years: number; loan: number }[];
}

export class EligibilityError extends Error {}

export function assessEligibility(i: EligibilityInput): EligibilityResult {
  const totalIncome = Math.max(0, i.income) + Math.max(0, i.coApplicantIncome) + Math.max(0, i.otherIncome);
  const requested = Math.round(i.tenureMonths);
  let ageCapMonths: number | null = null;
  if (i.age !== null) {
    ageCapMonths = Math.floor((i.maxAgeAtEnd - i.age) * 12);
    if (ageCapMonths < 12) throw new EligibilityError("At this age the loan would have to end within a year, so lenders are unlikely to offer one. Raise the age limit or ask about a co-applicant.");
  }
  const tenure = ageCapMonths !== null ? Math.min(requested, ageCapMonths) : requested;
  const capped = ageCapMonths !== null && ageCapMonths < requested;

  const emiRoom = (foirPct: number) => Math.max(0, (foirPct / 100) * totalIncome - Math.max(0, i.existingEmi));
  const maxEmi = emiRoom(i.foirPct);
  const freeCash = totalIncome - Math.max(0, i.expenses) - Math.max(0, i.existingEmi);
  const comfortableEmi = Math.min(maxEmi, Math.max(0, freeCash - (Math.max(0, i.savingsPct) / 100) * totalIncome));

  const ltvCap = i.propertyPrice !== null && i.propertyPrice > 0 ? (i.propertyPrice * i.ltvPct) / 100 : null;
  const cap = (loan: number) => (ltvCap === null ? loan : Math.min(loan, ltvCap));

  const maxLoanBeforeLtv = loanForEmi(maxEmi, i.annualRatePct, tenure);
  const maxLoan = cap(maxLoanBeforeLtv);
  const comfortableLoan = cap(loanForEmi(comfortableEmi, i.annualRatePct, tenure));

  const bands = [30, 40, 50, 60].map((foirPct) => {
    const e = emiRoom(foirPct);
    return { foirPct, emi: e, loan: cap(loanForEmi(e, i.annualRatePct, tenure)) };
  });
  const byTenure = [5, 10, 15, 20, 25, 30]
    .filter((y) => ageCapMonths === null || y * 12 <= ageCapMonths)
    .map((years) => ({ years, loan: cap(loanForEmi(maxEmi, i.annualRatePct, years * 12)) }));

  return {
    totalIncome,
    tenureMonths: tenure,
    tenureCapped: capped,
    maxEmi,
    comfortableEmi,
    maxLoan,
    comfortableLoan,
    maxLoanBeforeLtv,
    ltvCap,
    ltvLimited: ltvCap !== null && maxLoanBeforeLtv > ltvCap,
    freeCash,
    maxLoanEmi: emi(maxLoan, i.annualRatePct, tenure),
    comfortableLoanEmi: emi(comfortableLoan, i.annualRatePct, tenure),
    downPaymentAtMax: i.propertyPrice !== null && i.propertyPrice > 0 ? Math.max(0, i.propertyPrice - maxLoan) : null,
    bands,
    byTenure,
  };
}
