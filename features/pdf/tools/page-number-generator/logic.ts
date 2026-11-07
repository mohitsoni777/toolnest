import type { HAlign } from "@/features/pdf/_shared/pdf-p0-1/geometry";
import { parsePageSelection } from "@/features/pdf/_shared/pdf-p0-1/ranges";

export type NumberStyle = "arabic" | "roman-lower" | "roman-upper" | "alpha-lower" | "alpha-upper";
export type NumberFormat = "n" | "page-n" | "page-n-of-total" | "n-of-total" | "n-slash-total" | "dash-n" | "custom";
export type Align = "left" | "center" | "right" | "outside" | "inside";

export const FORMAT_TEMPLATES: Record<Exclude<NumberFormat, "custom">, string> = {
  n: "{n}",
  "page-n": "Page {n}",
  "page-n-of-total": "Page {n} of {total}",
  "n-of-total": "{n} of {total}",
  "n-slash-total": "{n} / {total}",
  "dash-n": "- {n} -",
};

/** 1994 -> "MCMXCIV". Numbers outside 1..3999 stay Arabic. */
export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return String(n);
  const table: [number, string][] = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let out = "";
  let rest = n;
  for (const [v, s] of table) {
    while (rest >= v) {
      out += s;
      rest -= v;
    }
  }
  return out;
}

/** 1 -> "A", 26 -> "Z", 27 -> "AA" (spreadsheet-style letters). */
export function toLetters(n: number): string {
  if (!Number.isInteger(n) || n < 1) return String(n);
  let out = "";
  let rest = n;
  while (rest > 0) {
    const r = (rest - 1) % 26;
    out = String.fromCharCode(65 + r) + out;
    rest = Math.floor((rest - 1) / 26);
  }
  return out;
}

export function formatNumber(n: number, style: NumberStyle): string {
  switch (style) {
    case "roman-lower":
      return toRoman(n).toLowerCase();
    case "roman-upper":
      return toRoman(n);
    case "alpha-lower":
      return toLetters(n).toLowerCase();
    case "alpha-upper":
      return toLetters(n);
    default:
      return String(n);
  }
}

/** Fill a template: {n} = this page's number, {total} = the last number used, both in the chosen style. */
export function renderLabel(template: string, n: number, total: number, style: NumberStyle): string {
  return template.replace(/\{n\}/gi, formatNumber(n, style)).replace(/\{total\}/gi, formatNumber(total, style));
}

export function templateFor(format: NumberFormat, custom: string): string {
  return format === "custom" ? custom : FORMAT_TEMPLATES[format];
}

/** Template problems worth telling the user about, or null. */
export function templateProblem(template: string): string | null {
  if (!template.trim()) return "Enter a label, for example Page {n} of {total}.";
  if (!/\{n\}/i.test(template)) return "Include {n} where the page number should go.";
  return null;
}

export interface NumberedPage {
  /** 0-based page index in the PDF. */
  index: number;
  /** Number printed on it. */
  n: number;
}

/** Which pages get which number. `pages` is a range like "2-" ("" = all pages). */
export function numberingPlan(total: number, pages: string, start: number): { items: NumberedPage[]; last: number } {
  const selection = pages.trim() ? parsePageSelection(pages, total) : Array.from({ length: total }, (_, i) => i + 1);
  if (selection.length === 0) throw new Error("Choose at least one page to number.");
  if (!Number.isInteger(start)) throw new Error("The first number must be a whole number.");
  if (start < 0) throw new Error("The first number can't be negative.");
  const items = selection.map((p, k) => ({ index: p - 1, n: start + k }));
  return { items, last: items[items.length - 1].n };
}

/** Left/right for one page; "outside"/"inside" mirror on facing pages (odd pages are right-hand pages). */
export function resolveAlign(align: Align, pageNumber: number): HAlign {
  if (align === "outside") return pageNumber % 2 === 1 ? "right" : "left";
  if (align === "inside") return pageNumber % 2 === 1 ? "left" : "right";
  return align;
}
