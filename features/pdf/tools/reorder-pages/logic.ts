/** How many pages are not at their original position. */
export function movedCount(order: readonly number[]): number {
  return order.reduce((n, page, pos) => n + (page === pos ? 0 : 1), 0);
}

/** Selection after a click on the page shown at `pos`; shift-click selects the run between the anchor position and `pos`. */
export function clickInOrder(order: readonly number[], selected: ReadonlySet<number>, pos: number, shift: boolean, anchorPos: number | null): Set<number> {
  const next = new Set(selected);
  const page = order[pos];
  if (shift && anchorPos !== null && anchorPos !== pos) {
    const [a, b] = anchorPos < pos ? [anchorPos, pos] : [pos, anchorPos];
    for (let i = a; i <= b; i++) next.add(order[i]);
    return next;
  }
  if (next.has(page)) next.delete(page);
  else next.add(page);
  return next;
}

/** "Page 3 → position 1" style description for screen readers and captions. */
export function moveCaption(page: number, pos: number): string {
  return page === pos ? `page ${page + 1}` : `page ${page + 1}, now at position ${pos + 1}`;
}

/** Validate a permutation of 0..n-1. */
export function isPermutation(order: readonly number[], n: number): boolean {
  if (order.length !== n) return false;
  const seen = new Set(order);
  return seen.size === n && order.every((p) => Number.isInteger(p) && p >= 0 && p < n);
}
