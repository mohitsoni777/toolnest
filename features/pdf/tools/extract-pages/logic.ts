import { formatPageRanges } from "@/features/pdf/_shared/pdf-p0-1/ranges";

export type ExtractMode = "single" | "separate";

/** Groups of 0-based page indices to export: one file, or one file per page. Pages keep document order. */
export function extractGroups(selected: Iterable<number>, mode: ExtractMode): number[][] {
  const pages = [...new Set(selected)].filter((i) => Number.isInteger(i) && i >= 0).sort((a, b) => a - b);
  if (pages.length === 0) return [];
  return mode === "single" ? [pages] : pages.map((p) => [p]);
}

/** Output file name for one exported group (0-based pages). */
export function extractFileName(base: string, group: number[], total: number): string {
  if (group.length === 1) return `${base}-page-${String(group[0] + 1).padStart(Math.max(2, String(total).length), "0")}.pdf`;
  const ranges = formatPageRanges(group.map((p) => p + 1)).replace(/, /g, "_");
  return ranges.length <= 40 ? `${base}-pages-${ranges}.pdf` : `${base}-extracted.pdf`;
}

/** Problem with the current selection, or null when it can be extracted. */
export function selectionProblem(count: number, total: number): string | null {
  if (count === 0) return "Select at least one page: click thumbnails or type page numbers.";
  if (count > total) return "The selection has pages that are not in this PDF.";
  return null;
}
