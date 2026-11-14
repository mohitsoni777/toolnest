import { createTwoFilesPatch, diffLines, diffWordsWithSpace } from "diff";
import { errorSnippet, parseJson, printJson, toValue, type JNode } from "../../_shared/developer-p0w2-1/json-core";

export interface CompareOptions {
  ignoreFormatting: boolean;
  ignoreKeyOrder: boolean;
  ignoreArrayOrder: boolean;
}

export type ChangeType = "added" | "removed" | "changed" | "reordered";

export interface Change {
  path: string;
  type: ChangeType;
  left?: unknown;
  right?: unknown;
}

export interface Part {
  text: string;
  changed: boolean;
}

export interface Cell {
  no: number;
  text: string;
  parts?: Part[];
}

export type Row =
  | { kind: "equal"; left: Cell; right: Cell }
  | { kind: "change"; left: Cell; right: Cell }
  | { kind: "remove"; left: Cell }
  | { kind: "add"; right: Cell }
  | { kind: "skip"; count: number };

export interface CompareError {
  side: "left" | "right";
  message: string;
  line: number;
  column: number;
  hint?: string;
  snippet: string;
}

export interface CompareResult {
  error?: CompareError;
  identical: boolean;
  /** True when the text differs only in whitespace, key order or number formatting. */
  onlyFormatting: boolean;
  changes: Change[];
  counts: { added: number; removed: number; changed: number; reordered: number };
  rows: Row[];
  leftText: string;
  rightText: string;
}

function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Sorts object keys and/or array items so that order does not matter. Returns a new tree. */
export function canonicalize(n: JNode, o: { sortKeys: boolean; sortArrays: boolean }): JNode {
  if (n.kind === "object") {
    const members = n.members.map((m) => ({ ...m, value: canonicalize(m.value, o) }));
    if (o.sortKeys) members.sort((a, b) => cmp(a.key, b.key));
    return { ...n, members };
  }
  if (n.kind === "array") {
    const items = n.items.map((x) => canonicalize(x, o));
    if (o.sortArrays) {
      const keyed = items.map((x) => ({ x, k: printJson(x, { indent: 0, sortKeys: true }) }));
      keyed.sort((a, b) => cmp(a.k, b.k));
      return { ...n, items: keyed.map((e) => e.x) };
    }
    return { ...n, items };
  }
  return n;
}

function equalValues(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => equalValues(x, b[i]));
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && equalValues((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

function pathOf(parent: string, key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`;
}

/** Structural differences between two parsed values, as JSON paths. */
export function diffValues(left: unknown, right: unknown, o: { ignoreKeyOrder: boolean }, path = "$", out: Change[] = []): Change[] {
  const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
  if (Array.isArray(left) && Array.isArray(right)) {
    const n = Math.max(left.length, right.length);
    for (let i = 0; i < n; i++) {
      const p = `${path}[${i}]`;
      if (i >= left.length) out.push({ path: p, type: "added", right: right[i] });
      else if (i >= right.length) out.push({ path: p, type: "removed", left: left[i] });
      else diffValues(left[i], right[i], o, p, out);
    }
  } else if (isObj(left) && isObj(right)) {
    const lk = Object.keys(left);
    const rk = Object.keys(right);
    for (const k of lk) {
      if (!Object.prototype.hasOwnProperty.call(right, k)) out.push({ path: pathOf(path, k), type: "removed", left: left[k] });
      else diffValues(left[k], right[k], o, pathOf(path, k), out);
    }
    for (const k of rk) if (!Object.prototype.hasOwnProperty.call(left, k)) out.push({ path: pathOf(path, k), type: "added", right: right[k] });
    if (!o.ignoreKeyOrder) {
      const common = lk.filter((k) => rk.includes(k));
      const rcommon = rk.filter((k) => lk.includes(k));
      if (common.some((k, i) => k !== rcommon[i])) out.push({ path, type: "reordered", left: common, right: rcommon });
    }
  } else if (!equalValues(left, right)) {
    out.push({ path, type: "changed", left, right });
  }
  return out;
}

function wordParts(a: string, b: string): { left: Part[]; right: Part[] } {
  if (a.length > 2000 || b.length > 2000) return { left: [{ text: a, changed: true }], right: [{ text: b, changed: true }] };
  const left: Part[] = [];
  const right: Part[] = [];
  for (const p of diffWordsWithSpace(a, b)) {
    if (p.added) right.push({ text: p.value, changed: true });
    else if (p.removed) left.push({ text: p.value, changed: true });
    else {
      left.push({ text: p.value, changed: false });
      right.push({ text: p.value, changed: false });
    }
  }
  return { left, right };
}

const withNewline = (t: string) => (t.endsWith("\n") ? t : `${t}\n`);

/** Aligned rows for a side-by-side view. */
export function buildRows(leftText: string, rightText: string): Row[] {
  const parts = diffLines(withNewline(leftText), withNewline(rightText));
  const rows: Row[] = [];
  let ln = 1;
  let rn = 1;
  const linesOf = (v: string) => v.replace(/\n$/, "").split("\n");
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!p.added && !p.removed) {
      for (const t of linesOf(p.value)) rows.push({ kind: "equal", left: { no: ln++, text: t }, right: { no: rn++, text: t } });
      continue;
    }
    const next = parts[i + 1];
    if (p.removed && next?.added) {
      const a = linesOf(p.value);
      const b = linesOf(next.value);
      const n = Math.min(a.length, b.length);
      for (let k = 0; k < n; k++) {
        const w = wordParts(a[k], b[k]);
        rows.push({ kind: "change", left: { no: ln++, text: a[k], parts: w.left }, right: { no: rn++, text: b[k], parts: w.right } });
      }
      for (let k = n; k < a.length; k++) rows.push({ kind: "remove", left: { no: ln++, text: a[k] } });
      for (let k = n; k < b.length; k++) rows.push({ kind: "add", right: { no: rn++, text: b[k] } });
      i++;
    } else if (p.removed) {
      for (const t of linesOf(p.value)) rows.push({ kind: "remove", left: { no: ln++, text: t } });
    } else {
      for (const t of linesOf(p.value)) rows.push({ kind: "add", right: { no: rn++, text: t } });
    }
  }
  return rows;
}

/** Replace long runs of unchanged rows with a "skip" marker, keeping `context` rows around each change. */
export function collapseRows(rows: Row[], context = 3): Row[] {
  const keep = new Array<boolean>(rows.length).fill(false);
  rows.forEach((r, i) => {
    if (r.kind === "equal" || r.kind === "skip") return;
    for (let k = Math.max(0, i - context); k <= Math.min(rows.length - 1, i + context); k++) keep[k] = true;
  });
  const out: Row[] = [];
  let skipped = 0;
  rows.forEach((r, i) => {
    if (keep[i]) {
      if (skipped) out.push({ kind: "skip", count: skipped });
      skipped = 0;
      out.push(r);
    } else skipped++;
  });
  if (skipped) out.push({ kind: "skip", count: skipped });
  return out;
}

export function compareJson(leftInput: string, rightInput: string, o: CompareOptions): CompareResult {
  const empty: CompareResult = { identical: false, onlyFormatting: false, changes: [], counts: { added: 0, removed: 0, changed: 0, reordered: 0 }, rows: [], leftText: "", rightText: "" };
  const l = parseJson(leftInput);
  if (!l.ok) return { ...empty, error: { side: "left", ...l.error, snippet: errorSnippet(leftInput, l.error.line, l.error.column) } };
  const r = parseJson(rightInput);
  if (!r.ok) return { ...empty, error: { side: "right", ...r.error, snippet: errorSnippet(rightInput, r.error.line, r.error.column) } };

  const canon = { sortKeys: o.ignoreKeyOrder, sortArrays: o.ignoreArrayOrder };
  const lc = canonicalize(l.root, canon);
  const rc = canonicalize(r.root, canon);
  const norm = (t: string) => t.replace(/\r\n?/g, "\n");
  const leftText = o.ignoreFormatting ? printJson(lc, { indent: 2 }) : norm(leftInput);
  const rightText = o.ignoreFormatting ? printJson(rc, { indent: 2 }) : norm(rightInput);

  const changes = diffValues(toValue(lc), toValue(rc), { ignoreKeyOrder: o.ignoreKeyOrder });
  const counts = { added: 0, removed: 0, changed: 0, reordered: 0 };
  for (const c of changes) counts[c.type]++;
  const identical = changes.length === 0 && leftText === rightText;
  return {
    identical,
    onlyFormatting: changes.length === 0 && leftText !== rightText,
    changes,
    counts,
    rows: buildRows(leftText, rightText),
    leftText,
    rightText,
  };
}

function short(v: unknown): string {
  const s = JSON.stringify(v);
  const t = s === undefined ? "undefined" : s;
  return t.length > 120 ? `${t.slice(0, 117)}…` : t;
}

export function changesToText(changes: Change[]): string {
  if (!changes.length) return "No differences.";
  return changes
    .map((c) => {
      if (c.type === "added") return `+ ${c.path}: ${short(c.right)}`;
      if (c.type === "removed") return `- ${c.path}: ${short(c.left)}`;
      if (c.type === "reordered") return `~ ${c.path}: key order differs`;
      return `~ ${c.path}: ${short(c.left)} -> ${short(c.right)}`;
    })
    .join("\n");
}

export function changesToJson(changes: Change[]): string {
  return JSON.stringify(
    changes.map((c) => ({ path: c.path, type: c.type, ...(c.left !== undefined ? { left: c.left } : {}), ...(c.right !== undefined ? { right: c.right } : {}) })),
    null,
    2,
  );
}

export function unifiedDiff(leftText: string, rightText: string): string {
  return createTwoFilesPatch("original.json", "changed.json", withNewline(leftText), withNewline(rightText), "", "", { context: 3 });
}

export type DiffFormat = "unified" | "list-text" | "list-json";

export function diffExport(result: CompareResult, format: DiffFormat): { text: string; filename: string; mime: string } {
  if (format === "unified") return { text: unifiedDiff(result.leftText, result.rightText), filename: "json-diff.diff", mime: "text/x-diff;charset=utf-8" };
  if (format === "list-json") return { text: changesToJson(result.changes), filename: "json-changes.json", mime: "application/json" };
  return { text: changesToText(result.changes), filename: "json-changes.txt", mime: "text/plain;charset=utf-8" };
}
