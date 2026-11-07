/** Parsing and statistics for the Average Calculator. Pure functions, no React. */

export const MAX_ITEMS = 10_000;

const NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

export type Parsed<T> = { ok: true; items: T[]; warnings: string[] } | { ok: false; error: string };

/** One token such as "12", "-3.5", "85%", "$40" or "1e3". Returns NaN when it is not a number. */
export function parseToken(raw: string): number {
  const t = raw.replace(/^[$€£₹¥]/, "").replace(/%$/, "").replace(/−/g, "-");
  return NUMBER_RE.test(t) ? Number(t) : NaN;
}

function thousandsWarning(text: string): string[] {
  return /\d,\d{3}(?!\d)/.test(text)
    ? ["Commas separate numbers here, so 1,250 counts as 1 and 250. Write 1250 if you meant one number."]
    : [];
}

/** Numbers separated by commas, semicolons, spaces or new lines. */
export function parseNumberList(text: string): Parsed<number> {
  const tokens = text.split(/[\s,;]+/).filter(Boolean);
  if (tokens.length === 0) return { ok: false, error: "Enter at least one number." };
  if (tokens.length > MAX_ITEMS) return { ok: false, error: `That is more than ${MAX_ITEMS.toLocaleString("en-US")} numbers. Split the list into smaller groups.` };
  const items: number[] = [];
  for (const t of tokens) {
    const n = parseToken(t);
    if (!Number.isFinite(n)) return { ok: false, error: `"${t.length > 24 ? `${t.slice(0, 24)}…` : t}" is not a number. Separate numbers with commas, spaces or new lines and use a dot for decimals.` };
    items.push(n);
  }
  return { ok: true, items, warnings: thousandsWarning(text) };
}

export interface WeightedItem {
  value: number;
  weight: number;
}

/** One "value, weight" pair per line, for example "85, 30" or "92 20". */
export function parseWeightedPairs(text: string): Parsed<WeightedItem> {
  const lines = text.split(/\r?\n/);
  const items: WeightedItem[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const tokens = line.split(/[\s,;:|]+/).filter(Boolean);
    if (tokens.length !== 2) {
      return { ok: false, error: `Line ${i + 1} ("${line.length > 30 ? `${line.slice(0, 30)}…` : line}") needs exactly two numbers: a value and its weight, like 85, 30.` };
    }
    const value = parseToken(tokens[0]);
    const weight = parseToken(tokens[1]);
    if (!Number.isFinite(value)) return { ok: false, error: `Line ${i + 1}: "${tokens[0]}" is not a number.` };
    if (!Number.isFinite(weight)) return { ok: false, error: `Line ${i + 1}: "${tokens[1]}" is not a number.` };
    if (weight < 0) return { ok: false, error: `Line ${i + 1}: weights can't be negative.` };
    items.push({ value, weight });
  }
  if (items.length === 0) return { ok: false, error: "Enter at least one line with a value and a weight, like 85, 30." };
  if (items.length > MAX_ITEMS) return { ok: false, error: `That is more than ${MAX_ITEMS.toLocaleString("en-US")} lines.` };
  return { ok: true, items, warnings: thousandsWarning(text) };
}

/** Sums without the 0.1 + 0.2 = 0.30000000000000004 noise (12 significant digits). */
export function clean(x: number): number {
  return Number.isFinite(x) && x !== 0 ? Number(x.toPrecision(12)) : x === 0 ? 0 : x;
}

export interface SimpleStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  /** Every value that occurs most often; empty when all values are different. */
  modes: number[];
  modeCount: number;
  min: number;
  max: number;
  range: number;
}

export function simpleStats(values: number[]): SimpleStats {
  if (values.length === 0) throw new Error("Enter at least one number.");
  const sorted = [...values].sort((a, b) => a - b);
  const count = values.length;
  const sum = clean(values.reduce((s, v) => s + v, 0));
  const mid = Math.floor(count / 2);
  const median = count % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const freq = new Map<number, number>();
  for (const v of values) freq.set(v, (freq.get(v) ?? 0) + 1);
  const top = Math.max(...freq.values());
  const modes = top > 1 ? [...freq.entries()].filter(([, c]) => c === top).map(([v]) => v).sort((a, b) => a - b) : [];
  return {
    count,
    sum,
    mean: clean(sum / count),
    median: clean(median),
    modes,
    modeCount: top > 1 ? top : 0,
    min: sorted[0],
    max: sorted[count - 1],
    range: clean(sorted[count - 1] - sorted[0]),
  };
}

export interface WeightedRow {
  value: number;
  weight: number;
  /** Share of the total weight, 0 to 100. */
  share: number;
  /** value × weight. */
  product: number;
}

export interface WeightedStats {
  count: number;
  totalWeight: number;
  weightedSum: number;
  weightedMean: number;
  /** The plain average of the values, ignoring the weights. */
  simpleMean: number;
  rows: WeightedRow[];
}

export function weightedStats(items: WeightedItem[]): WeightedStats {
  if (items.length === 0) throw new Error("Enter at least one value and weight.");
  const totalWeight = clean(items.reduce((s, i) => s + i.weight, 0));
  if (totalWeight === 0) throw new Error("The weights add up to zero, so a weighted average can't be calculated. Give at least one value a weight above zero.");
  const rows = items.map((i) => ({ value: i.value, weight: i.weight, share: clean((i.weight / totalWeight) * 100), product: clean(i.value * i.weight) }));
  const weightedSum = clean(rows.reduce((s, r) => s + r.product, 0));
  return {
    count: items.length,
    totalWeight,
    weightedSum,
    weightedMean: clean(weightedSum / totalWeight),
    simpleMean: clean(items.reduce((s, i) => s + i.value, 0) / items.length),
    rows,
  };
}

/** Readable number: up to `decimals` places (default 6), no trailing zeros, tiny values keep significant digits. */
export function formatValue(x: number, decimals?: number): string {
  if (!Number.isFinite(x)) return "—";
  if (decimals !== undefined) {
    return new Intl.NumberFormat("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(x);
  }
  const abs = Math.abs(x);
  if (abs !== 0 && abs < 0.001) return new Intl.NumberFormat("en-US", { maximumSignificantDigits: 6 }).format(x);
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(x);
}
