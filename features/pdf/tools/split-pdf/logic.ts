import { formatPageRanges, parsePageGroups } from "@/features/pdf/_shared/pdf-p0-1/ranges";

export type SplitMode = "every" | "chunks" | "ranges" | "size";

const span = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => first + i);

/** One file per page: [[1],[2],…]. */
export function everyPageGroups(total: number): number[][] {
  return span(1, total).map((p) => [p]);
}

/** Consecutive groups of `size` pages; the last group may be shorter. */
export function chunkGroups(total: number, size: number): number[][] {
  if (!Number.isInteger(size) || size < 1) throw new Error("Pages per file must be a whole number of at least 1.");
  const out: number[][] = [];
  for (let start = 1; start <= total; start += size) out.push(span(start, Math.min(total, start + size - 1)));
  return out;
}

/** "1-3, 4-6, 7-" style input; each comma-separated part becomes one file. */
export function rangeGroups(input: string, total: number): number[][] {
  return parsePageGroups(input, total);
}

/** A sensible first suggestion: split the document into two halves. */
export function defaultRanges(total: number): string {
  if (total <= 1) return "1";
  const half = Math.ceil(total / 2);
  return half + 1 === total ? `1-${half}, ${total}` : `1-${half}, ${half + 1}-${total}`;
}

/** Contiguous groups that start at the given pages (page 1 is always a start). */
export function groupsFromStarts(starts: number[], total: number): number[][] {
  const s = [...new Set([1, ...starts.filter((p) => p >= 1 && p <= total)])].sort((a, b) => a - b);
  return s.map((first, i) => span(first, (s[i + 1] ?? total + 1) - 1));
}

/** If the groups cover 1..total in order without gaps or overlap, the first page of each; otherwise null. */
export function startsOf(groups: number[][], total: number): number[] | null {
  let expected = 1;
  for (const g of groups) {
    for (const p of g) {
      if (p !== expected) return null;
      expected++;
    }
  }
  return expected === total + 1 ? groups.map((g) => g[0]) : null;
}

/** Text for groups made of runs, e.g. [[1,2,3],[4,5]] -> "1-3, 4-5". */
export function groupsToText(groups: number[][]): string {
  return groups.map((g) => formatPageRanges(g).replace(/, /g, " ")).join(", ");
}

/**
 * Clicking a page in the custom-ranges preview toggles "start a new file here".
 * Works on the contiguous starts of the current groups (or of an empty plan).
 */
export function toggleSplitAt(groups: number[][] | null, total: number, page: number): string {
  const starts = (groups && startsOf(groups, total)) ?? [1];
  if (page === 1) return groupsToText(groupsFromStarts(starts, total));
  const next = starts.includes(page) ? starts.filter((p) => p !== page) : [...starts, page];
  return groupsToText(groupsFromStarts(next, total));
}

/** "pages 1–3", "page 5" or "pages 1, 3, 5". */
export function describeGroup(g: number[]): string {
  if (g.length === 1) return `page ${g[0]}`;
  return `pages ${formatPageRanges(g).replace(/-/g, "–")}`;
}

/** File name for one part. */
export function partFileName(base: string, mode: SplitMode, index: number, count: number, pages: number[]): string {
  const pad = (n: number, width: number) => String(n).padStart(width, "0");
  if (mode === "every" && pages.length === 1) return `${base}-page-${pad(pages[0], Math.max(2, String(count).length))}.pdf`;
  const contiguous = pages.every((p, i) => i === 0 || p === pages[i - 1] + 1);
  const range = contiguous ? (pages.length === 1 ? `p${pages[0]}` : `p${pages[0]}-${pages[pages.length - 1]}`) : "";
  return `${base}-part-${pad(index + 1, Math.max(2, String(count).length))}${range ? `-${range}` : ""}.pdf`;
}

export interface SizedPart<T> {
  pages: number[];
  result: T;
  /** A single page that is already over the limit on its own. */
  oversized: boolean;
}

/**
 * Split into consecutive parts that each stay under `maxBytes`. `build(first,
 * last)` creates the part for pages first..last (1-based) and `sizeOf` gives
 * its byte size. For every part the largest fitting range is found with an
 * exponential then binary search, so only O(log n) builds are needed per part.
 */
export async function planBySize<T>(
  total: number,
  maxBytes: number,
  build: (first: number, last: number) => Promise<T>,
  sizeOf: (result: T) => number,
): Promise<SizedPart<T>[]> {
  if (!(maxBytes > 0)) throw new Error("Enter a maximum file size greater than zero.");
  const parts: SizedPart<T>[] = [];
  let start = 1;
  while (start <= total) {
    const single = await build(start, start);
    if (sizeOf(single) > maxBytes) {
      parts.push({ pages: [start], result: single, oversized: true });
      start++;
      continue;
    }
    let good = start;
    let goodResult = single;
    let bad: number | null = null;
    let step = 1;
    while (good < total) {
      const cand = Math.min(total, good + step);
      const r = await build(start, cand);
      if (sizeOf(r) <= maxBytes) {
        good = cand;
        goodResult = r;
        step *= 2;
      } else {
        bad = cand;
        break;
      }
    }
    if (bad !== null) {
      while (bad - good > 1) {
        const mid = Math.floor((good + bad) / 2);
        const r = await build(start, mid);
        if (sizeOf(r) <= maxBytes) {
          good = mid;
          goodResult = r;
        } else bad = mid;
      }
    }
    parts.push({ pages: span(start, good), result: goodResult, oversized: false });
    start = good + 1;
  }
  return parts;
}
