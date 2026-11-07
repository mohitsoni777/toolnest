/**
 * A renovation line item as stored by the table. It uses the keys category, qty, materialRate and
 * labourRate. Empty cells are null or "", and any other keys are ignored.
 */
export type RenovationRow = Record<string, unknown>;

export interface RenovationSettings {
  /** Area being renovated, in sq ft. Null when unknown. */
  areaSqft: number | null;
  /** Contractor fee or supervision, as a percent of the work. */
  contractorPct: number;
  /** Contingency as a percent of the work. */
  contingencyPct: number;
  /** Tax on the work and fees (GST, VAT), in percent. */
  taxPct: number;
  /** Total budget to compare with. Null when none. */
  budget: number | null;
}

export interface CategoryTotal {
  category: string;
  total: number;
}

export interface RenovationTotals {
  material: number;
  labour: number;
  /** Materials plus labour. */
  work: number;
  contractorFee: number;
  contingency: number;
  tax: number;
  grandTotal: number;
  perSqft: number | null;
  /** Budget minus the grand total; negative when over budget. Null without a budget. */
  budgetLeft: number | null;
  /** Share of the budget used, in percent. Null without a budget. */
  budgetUsedPct: number | null;
  byCategory: CategoryTotal[];
}

function toNumber(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.replace(/[,\s]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export function materialCost(row: RenovationRow): number {
  return toNumber(row.qty) * toNumber(row.materialRate);
}

export function labourCost(row: RenovationRow): number {
  return toNumber(row.qty) * toNumber(row.labourRate);
}

export function lineTotal(row: RenovationRow): number {
  return materialCost(row) + labourCost(row);
}

export function renovationTotals(rows: RenovationRow[], s: RenovationSettings): RenovationTotals {
  const material = rows.reduce((sum, r) => sum + materialCost(r), 0);
  const labour = rows.reduce((sum, r) => sum + labourCost(r), 0);
  const work = material + labour;
  const contractorFee = (work * Math.max(0, s.contractorPct)) / 100;
  const contingency = (work * Math.max(0, s.contingencyPct)) / 100;
  const tax = ((work + contractorFee + contingency) * Math.max(0, s.taxPct)) / 100;
  const grandTotal = work + contractorFee + contingency + tax;

  const map = new Map<string, number>();
  for (const r of rows) {
    const key = typeof r.category === "string" && r.category.trim() ? r.category.trim() : "Other";
    map.set(key, (map.get(key) ?? 0) + lineTotal(r));
  }
  const byCategory = [...map.entries()]
    .map(([category, total]) => ({ category, total }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const budget = s.budget !== null && s.budget > 0 ? s.budget : null;
  return {
    material,
    labour,
    work,
    contractorFee,
    contingency,
    tax,
    grandTotal,
    perSqft: s.areaSqft !== null && s.areaSqft > 0 ? grandTotal / s.areaSqft : null,
    budgetLeft: budget !== null ? budget - grandTotal : null,
    budgetUsedPct: budget !== null ? (grandTotal / budget) * 100 : null,
    byCategory,
  };
}
