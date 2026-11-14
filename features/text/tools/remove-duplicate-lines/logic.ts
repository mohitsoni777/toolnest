import { dedupeLines, type DedupeLine, type DedupeOptions, type DedupeResult } from "../../_shared/text-p0w2-1/lines";

export type { DedupeLine, DedupeOptions, DedupeResult };

/** Remove repeated lines, keeping the first or last occurrence of each. */
export function removeDuplicateLines(input: string, o: DedupeOptions): DedupeResult {
  return dedupeLines(input, o);
}

export function duplicatesCsv(r: DedupeResult): string {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return ["Line,Times found,First line number", ...r.groups.map((g) => `${esc(g.text)},${g.count},${g.firstLine}`)].join("\r\n");
}
