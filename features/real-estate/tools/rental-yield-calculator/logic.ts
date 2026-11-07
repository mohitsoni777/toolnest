import { analyzeRental, type RentalResult } from "../../_shared/real-estate-p0-1/invest";

export interface YieldInput {
  value: number;
  monthlyRent: number;
  vacancyPct: number;
  managementPct: number;
  /** Property tax and insurance per year. */
  taxInsurance: number;
  /** Maintenance and repairs per year paid by the owner. */
  maintenance: number;
  purchaseCostPct: number;
  loan: { downPaymentPct: number; ratePct: number; years: number } | null;
}

export interface YieldReport extends RentalResult {
  taxInsurance: number;
  maintenance: number;
  /** Years of net operating income needed to recover the total purchase cost, or null when NOI is not positive. */
  paybackYears: number | null;
  /** Monthly cash flow after loan payments. */
  monthlyCashFlow: number;
}

export function analyzeYield(i: YieldInput): YieldReport {
  const taxInsurance = Math.max(0, i.taxInsurance);
  const maintenance = Math.max(0, i.maintenance);
  const r = analyzeRental({
    value: i.value,
    monthlyRent: i.monthlyRent,
    vacancyPct: i.vacancyPct,
    annualExpenses: taxInsurance + maintenance,
    managementPct: i.managementPct,
    purchaseCostPct: i.purchaseCostPct,
    loan: i.loan ?? undefined,
  });
  return {
    ...r,
    taxInsurance,
    maintenance,
    paybackYears: r.noi > 0 ? r.totalCost / r.noi : null,
    monthlyCashFlow: r.annualCashFlow / 12,
  };
}

export interface StatementLine {
  label: string;
  yearly: number;
  /** True for subtotal and total lines. */
  strong?: boolean;
}

/** The yearly income statement shown in the table. Costs are negative. */
export function incomeStatement(r: YieldReport, financed: boolean): StatementLine[] {
  const lines: StatementLine[] = [
    { label: "Potential rent", yearly: r.annualRent },
    { label: "Vacancy", yearly: -r.vacancyLoss },
    { label: "Rent collected", yearly: r.collectedRent, strong: true },
    { label: "Management fee", yearly: -r.managementFee },
    { label: "Property tax and insurance", yearly: -r.taxInsurance },
    { label: "Maintenance and repairs", yearly: -r.maintenance },
    { label: "Net operating income (NOI)", yearly: r.noi, strong: true },
  ];
  if (financed) {
    lines.push({ label: "Loan payments", yearly: -r.annualDebtService });
    lines.push({ label: "Cash flow after loan", yearly: r.annualCashFlow, strong: true });
  }
  return lines;
}
