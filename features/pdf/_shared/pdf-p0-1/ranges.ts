/**
 * Page-range and page-selection helpers shared by the PDF page tools.
 * Pages are 1-based in text ("1-3, 5") and 0-based everywhere in code.
 */
import { parsePageRanges } from "@/lib/pdf";

/** Normalize what people type: en dashes, "to", semicolons, spaces between numbers, "last", "all". */
export function normalizeRangeInput(input: string, total: number): string {
  return input
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/\bto\b/g, "-")
    .replace(/\blast\b/g, String(total))
    .replace(/\ball\b/g, `1-${total}`)
    .replace(/\s*-\s*/g, "-")
    .replace(/[;\s]+/g, ",");
}

function expandKeywords(part: string, total: number): number[] | null {
  if (part === "odd") return Array.from({ length: Math.ceil(total / 2) }, (_, i) => i * 2 + 1);
  if (part === "even") return Array.from({ length: Math.floor(total / 2) }, (_, i) => i * 2 + 2);
  return null;
}

/**
 * Parse "1-3, 5, 8-", "odd", "2-last" into sorted, unique 1-based page numbers.
 * Throws a readable Error for typos or pages that don't exist.
 */
export function parsePageSelection(input: string, total: number): number[] {
  if (total < 1) throw new Error("This PDF has no pages.");
  const norm = normalizeRangeInput(input, total);
  const out = new Set<number>();
  const rest: string[] = [];
  for (const part of norm.split(",").filter(Boolean)) {
    const kw = expandKeywords(part, total);
    if (kw) kw.forEach((p) => out.add(p));
    else rest.push(part);
  }
  if (rest.length) parsePageRanges(rest.join(","), total).forEach((p) => out.add(p));
  return [...out].sort((a, b) => a - b);
}

/**
 * Like parsePageSelection but for batches of PDFs with different lengths:
 * pages past the end of a file are skipped instead of being an error.
 */
export function parsePageSelectionLenient(input: string, total: number): { pages: number[]; skipped: number } {
  if (total < 1) return { pages: [], skipped: 0 };
  const norm = normalizeRangeInput(input, total);
  const out = new Set<number>();
  let skipped = 0;
  for (const part of norm.split(",").filter(Boolean)) {
    const kw = expandKeywords(part, total);
    if (kw) {
      kw.forEach((p) => out.add(p));
      continue;
    }
    const m = part.match(/^(\d*)-(\d*)$/);
    if (m) {
      const start = m[1] ? parseInt(m[1], 10) : 1;
      const end = m[2] ? parseInt(m[2], 10) : total;
      if (start < 1) throw new Error(`"${part}" starts before page 1.`);
      if (start > end) throw new Error(`"${part}" goes backwards.`);
      for (let p = start; p <= end; p++) {
        if (p <= total) out.add(p);
        else skipped++;
      }
    } else if (/^\d+$/.test(part)) {
      const p = parseInt(part, 10);
      if (p < 1) throw new Error("Page numbers start at 1.");
      if (p <= total) out.add(p);
      else skipped++;
    } else {
      throw new Error(`"${part}" is not a page number or range.`);
    }
  }
  return { pages: [...out].sort((a, b) => a - b), skipped };
}

/**
 * Parse ranges where every comma-separated part becomes its own group,
 * e.g. "1-3, 4-6, 7-" -> [[1,2,3],[4,5,6],[7..total]]. Used by Split PDF.
 */
export function parsePageGroups(input: string, total: number): number[][] {
  if (total < 1) throw new Error("This PDF has no pages.");
  const norm = normalizeRangeInput(input, total);
  const parts = norm.split(",").filter(Boolean);
  if (parts.length === 0) throw new Error("Enter at least one page range, for example 1-3, 4-8.");
  return parts.map((part) => {
    const kw = expandKeywords(part, total);
    if (kw) {
      if (kw.length === 0) throw new Error(`"${part}" matches no pages.`);
      return kw;
    }
    return parsePageRanges(part, total);
  });
}

/** [1,2,3,5,7,8] -> "1-3, 5, 7-8". Accepts any order and duplicates. */
export function formatPageRanges(pages: Iterable<number>): string {
  const sorted = [...new Set(pages)].filter((p) => Number.isFinite(p)).sort((a, b) => a - b);
  const parts: string[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(j === i ? String(sorted[i]) : `${sorted[i]}-${sorted[j]}`);
    i = j + 1;
  }
  return parts.join(", ");
}

/** 0-based indices -> "1-3, 5". */
export function formatIndexRanges(indices: Iterable<number>): string {
  return formatPageRanges([...indices].map((i) => i + 1));
}

/** Page count with the right noun: 1 page, 3 pages. */
export function pagesLabel(n: number): string {
  return `${n} page${n === 1 ? "" : "s"}`;
}

export type SelectionPreset = "all" | "none" | "odd" | "even" | "invert";

/** Apply a quick-select preset. Indices are 0-based; "odd" means pages 1, 3, 5… */
export function applySelectionPreset(preset: SelectionPreset, total: number, current: ReadonlySet<number>): Set<number> {
  const all = Array.from({ length: total }, (_, i) => i);
  switch (preset) {
    case "all":
      return new Set(all);
    case "none":
      return new Set();
    case "odd":
      return new Set(all.filter((i) => i % 2 === 0));
    case "even":
      return new Set(all.filter((i) => i % 2 === 1));
    case "invert":
      return new Set(all.filter((i) => !current.has(i)));
  }
}

/**
 * Click handling for a page grid. A plain click toggles one page; a shift-click
 * selects every page between the last clicked page (anchor) and this one.
 */
export function clickSelection(current: ReadonlySet<number>, index: number, shift: boolean, anchor: number | null): Set<number> {
  const next = new Set(current);
  if (shift && anchor !== null && anchor !== index) {
    const [a, b] = anchor < index ? [anchor, index] : [index, anchor];
    for (let i = a; i <= b; i++) next.add(i);
    return next;
  }
  if (next.has(index)) next.delete(index);
  else next.add(index);
  return next;
}
