/** 1-based numbers of the pages that stay after deleting the 0-based `marked` pages. */
export function keptPages(total: number, marked: Iterable<number>): number[] {
  const del = new Set(marked);
  return Array.from({ length: total }, (_, i) => i).filter((i) => !del.has(i)).map((i) => i + 1);
}

/** Why the current marks can't be applied, or null. */
export function deleteProblem(markedCount: number, total: number): string | null {
  if (markedCount === 0) return "Click the pages you want to remove, or type their numbers.";
  if (markedCount >= total) return "You can't delete every page. Unmark at least one page to keep.";
  return null;
}

/** "Removes 3 pages · 9 pages remain". */
export function deleteSummary(markedCount: number, total: number): string {
  const left = total - markedCount;
  const p = (n: number) => `${n} page${n === 1 ? "" : "s"}`;
  return `Removes ${p(markedCount)} · ${p(left)} ${left === 1 ? "remains" : "remain"}`;
}
