/**
 * Pure page-order and page-list operations used by Reorder Pages and the PDF
 * Workspace. Items are opaque ids (page indices or workspace page ids).
 */

/** Move one item from index `from` to index `to`. */
export function arrayMove<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  if (from < 0 || from >= next.length || to < 0 || to >= next.length) return next;
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Drag-and-drop result: `activeId` was dropped on `overId`. When the dragged
 * item is part of a multi-selection, the whole selection moves together and
 * keeps its relative order.
 */
export function moveGroup<T>(order: readonly T[], moving: ReadonlySet<T>, activeId: T, overId: T): T[] {
  const from = order.indexOf(activeId);
  const to = order.indexOf(overId);
  if (from < 0 || to < 0) return [...order];
  if (!moving.has(activeId) || moving.size <= 1) return from === to ? [...order] : arrayMove(order, from, to);
  const group = order.filter((x) => moving.has(x));
  const rest = order.filter((x) => !moving.has(x));
  let insertAt: number;
  if (moving.has(overId)) {
    insertAt = order.slice(0, to).filter((x) => !moving.has(x)).length;
  } else {
    const idx = rest.indexOf(overId);
    insertAt = to > from ? idx + 1 : idx;
  }
  return [...rest.slice(0, insertAt), ...group, ...rest.slice(insertAt)];
}

/** Shift every selected item one step earlier (-1) or later (+1), like moving a block. */
export function nudgeSelected<T>(order: readonly T[], selected: ReadonlySet<T>, delta: -1 | 1): T[] {
  const next = [...order];
  if (delta === -1) {
    for (let i = 1; i < next.length; i++) {
      if (selected.has(next[i]) && !selected.has(next[i - 1])) [next[i - 1], next[i]] = [next[i], next[i - 1]];
    }
  } else {
    for (let i = next.length - 2; i >= 0; i--) {
      if (selected.has(next[i]) && !selected.has(next[i + 1])) [next[i + 1], next[i]] = [next[i], next[i + 1]];
    }
  }
  return next;
}

/** Move the selected items to the start or end, keeping their order. */
export function moveSelectedTo<T>(order: readonly T[], selected: ReadonlySet<T>, where: "start" | "end"): T[] {
  const group = order.filter((x) => selected.has(x));
  const rest = order.filter((x) => !selected.has(x));
  return where === "start" ? [...group, ...rest] : [...rest, ...group];
}

export function reverseOrder<T>(order: readonly T[]): T[] {
  return [...order].reverse();
}

/** Items in odd positions (1st, 3rd…) first, then the even positions. */
export function oddThenEven<T>(order: readonly T[]): T[] {
  return [...order.filter((_, i) => i % 2 === 0), ...order.filter((_, i) => i % 2 === 1)];
}

/**
 * Collate a duplex scan made as "all fronts, then all backs": the first half
 * holds the fronts and the second half the backs (often in reverse order when
 * the stack was flipped). Result: front 1, back 1, front 2, back 2…
 */
export function interleaveHalves<T>(order: readonly T[], backsReversed: boolean): T[] {
  const half = Math.ceil(order.length / 2);
  const fronts = order.slice(0, half);
  const backs = order.slice(half);
  if (backsReversed) backs.reverse();
  const out: T[] = [];
  for (let i = 0; i < half; i++) {
    out.push(fronts[i]);
    if (i < backs.length) out.push(backs[i]);
  }
  return out;
}

/** True when `order` is 0..n-1 in sequence. */
export function isIdentityOrder(order: readonly number[]): boolean {
  return order.every((v, i) => v === i);
}
