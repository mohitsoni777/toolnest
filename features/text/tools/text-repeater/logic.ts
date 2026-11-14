export const MAX_COUNT = 100_000;
export const MAX_OUTPUT = 2_000_000;

export interface RepeatOptions {
  count: number;
  /** Placed between repeats. \n and \t are understood. */
  separator: string;
  prefix: string;
  suffix: string;
  /** Put a number in front of every repeat. */
  numbering: boolean;
  /** Pattern for the number, for example "{n}. ". */
  numberPattern: string;
  start: number;
  /** Zero-pad numbers to the same width (001, 002 ...). */
  pad: boolean;
  /** Add the separator after the last repeat as well. */
  trailingSeparator: boolean;
}

export function unescape(s: string): string {
  return s.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\\\/g, "\\");
}

export function repeatText(text: string, o: RepeatOptions): { text: string; error?: string } {
  const count = Math.floor(o.count);
  if (!Number.isFinite(count) || count < 1) return { text: "", error: "Enter a repeat count of at least 1." };
  if (count > MAX_COUNT) return { text: "", error: `The repeat count can be at most ${MAX_COUNT.toLocaleString("en-US")}.` };
  const start = Math.trunc(o.start) || 0;
  const last = start + count - 1;
  const width = o.pad ? Math.max(String(Math.abs(start)).length, String(Math.abs(last)).length) : 0;
  const numStr = (i: number) => {
    const n = start + i;
    const digits = String(Math.abs(n)).padStart(width, "0");
    return n < 0 ? `-${digits}` : digits;
  };
  const sep = unescape(o.separator);
  const prefix = unescape(o.prefix);
  const suffix = unescape(o.suffix);
  const pattern = unescape(o.numberPattern);
  const item = (i: number) => {
    const n = numStr(i);
    const fill = (s: string) => s.split("{n}").join(n);
    return (o.numbering ? fill(pattern.includes("{n}") ? pattern : `{n}${pattern}`) : "") + fill(prefix) + fill(text) + fill(suffix);
  };
  const estimate = (item(0).length + sep.length) * count;
  if (estimate > MAX_OUTPUT * 1.1) {
    return { text: "", error: `That would create about ${Math.round(estimate).toLocaleString("en-US")} characters. The limit is ${MAX_OUTPUT.toLocaleString("en-US")}; lower the repeat count or shorten the text.` };
  }
  const parts: string[] = [];
  let total = 0;
  for (let i = 0; i < count; i++) {
    const p = item(i);
    total += p.length + sep.length;
    if (total > MAX_OUTPUT) return { text: "", error: `The result would be longer than ${MAX_OUTPUT.toLocaleString("en-US")} characters. Lower the repeat count or shorten the text.` };
    parts.push(p);
  }
  return { text: parts.join(sep) + (o.trailingSeparator ? sep : "") };
}
