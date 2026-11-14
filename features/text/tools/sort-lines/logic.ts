import { toLines } from "../../_shared/text-p0w2-1/lines";

export type SortMode = "az" | "za" | "num-asc" | "num-desc" | "natural" | "length-asc" | "length-desc" | "reverse" | "shuffle";

export interface SortOptions {
  mode: SortMode;
  ignoreCase: boolean;
  /** Ignore spaces at the start and end when comparing (the output keeps the original lines). */
  ignoreEdgeSpaces: boolean;
  removeDuplicates: boolean;
  removeEmpty: boolean;
  /** Language for alphabetical order; undefined uses the browser's language. */
  locale?: string;
  /** Four 32-bit numbers that decide the shuffle. */
  seed?: number[];
}

export interface SortResult {
  text: string;
  before: number;
  after: number;
  duplicatesRemoved: number;
  emptyRemoved: number;
  /** Lines without a number when sorting numerically (they are placed last). */
  withoutNumber: number;
}

/** The first number in a line, or null. Understands 1,234.5 and a leading minus sign. */
export function leadingNumber(line: string): number | null {
  const m = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/.exec(line);
  if (!m) return null;
  const i = m.index;
  const negative = line[i - 1] === "-" && (i - 1 === 0 || /\s/.test(line[i - 2]));
  const n = Number(m[0].replace(/,/g, ""));
  return negative ? -n : n;
}

/** Small seeded random generator (sfc32) so a shuffle is repeatable for one seed. */
export function makeRng(seed: number[]): () => number {
  let [a, b, c, d] = [seed[0] | 0, seed[1] | 0, seed[2] | 0, seed[3] | 0];
  return () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

export function shuffleSeeded<T>(items: readonly T[], seed: number[]): T[] {
  const rng = makeRng(seed);
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sortLines(input: string, o: SortOptions): SortResult {
  const all = toLines(input);
  let lines = all;
  const before = lines.length;
  let emptyRemoved = 0;
  if (o.removeEmpty) {
    lines = lines.filter((l) => l.trim() !== "");
    emptyRemoved = before - lines.length;
  }
  const key = (l: string) => (o.ignoreEdgeSpaces ? l.trim() : l);
  let duplicatesRemoved = 0;
  if (o.removeDuplicates) {
    const seen = new Set<string>();
    const kept: string[] = [];
    for (const l of lines) {
      const k = o.ignoreCase ? key(l).toLowerCase() : key(l);
      if (seen.has(k)) continue;
      seen.add(k);
      kept.push(l);
    }
    duplicatesRemoved = lines.length - kept.length;
    lines = kept;
  }
  const collator = new Intl.Collator(o.locale, { sensitivity: o.ignoreCase ? "accent" : "variant", numeric: o.mode === "natural" });
  const text = (a: string, b: string) => collator.compare(key(a), key(b));
  let withoutNumber = 0;
  let out: string[];
  switch (o.mode) {
    case "az":
    case "natural":
      out = [...lines].sort(text);
      break;
    case "za":
      out = [...lines].sort((a, b) => text(b, a));
      break;
    case "num-asc":
    case "num-desc": {
      const dir = o.mode === "num-asc" ? 1 : -1;
      const nums = new Map<string, number | null>();
      for (const l of lines) nums.set(l, leadingNumber(l));
      withoutNumber = lines.filter((l) => nums.get(l) === null).length;
      out = [...lines].sort((a, b) => {
        const x = nums.get(a) ?? null;
        const y = nums.get(b) ?? null;
        if (x === null && y === null) return text(a, b);
        if (x === null) return 1;
        if (y === null) return -1;
        return x === y ? text(a, b) : (x - y) * dir;
      });
      break;
    }
    case "length-asc":
      out = [...lines].sort((a, b) => Array.from(key(a)).length - Array.from(key(b)).length);
      break;
    case "length-desc":
      out = [...lines].sort((a, b) => Array.from(key(b)).length - Array.from(key(a)).length);
      break;
    case "reverse":
      out = [...lines].reverse();
      break;
    case "shuffle":
      out = shuffleSeeded(lines, o.seed ?? [1, 2, 3, 4]);
      break;
  }
  return { text: out.join("\n"), before, after: out.length, duplicatesRemoved, emptyRemoved, withoutNumber };
}
