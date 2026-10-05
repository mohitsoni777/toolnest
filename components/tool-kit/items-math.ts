export interface LineItem {
  id: string;
  description: string;
  hsn?: string;
  qty: number | null;
  unit?: string;
  rate: number | null;
  /** Percent. */
  discount?: number | null;
  /** Percent. */
  tax?: number | null;
}

export interface ItemTotals {
  subtotal: number;
  discount: number;
  taxable: number;
  tax: number;
  total: number;
  lines: { amount: number; discountAmt: number; taxable: number; taxAmt: number }[];
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Line and document totals; each line is rounded to 2 decimals before summing (as invoices are). */
export function computeTotals(items: LineItem[]): ItemTotals {
  const lines = items.map((it) => {
    const gross = r2((it.qty ?? 0) * (it.rate ?? 0));
    const discountAmt = r2(gross * ((it.discount ?? 0) / 100));
    const taxable = r2(gross - discountAmt);
    const taxAmt = r2(taxable * ((it.tax ?? 0) / 100));
    return { amount: gross, discountAmt, taxable, taxAmt };
  });
  const sum = (k: "amount" | "discountAmt" | "taxable" | "taxAmt") => r2(lines.reduce((s, l) => s + l[k], 0));
  const taxable = sum("taxable");
  const tax = sum("taxAmt");
  return { subtotal: sum("amount"), discount: sum("discountAmt"), taxable, tax, total: r2(taxable + tax), lines };
}

/** GST split: intra-state = CGST + SGST (halves), inter-state = IGST. */
export function gstSplit(tax: number, interState: boolean): { label: string; value: number }[] {
  if (tax <= 0) return [];
  if (interState) return [{ label: "IGST", value: tax }];
  const half = r2(tax / 2);
  return [
    { label: "CGST", value: half },
    { label: "SGST", value: r2(tax - half) },
  ];
}
