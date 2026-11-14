import { normalizeNewlines } from "../../_shared/text-p0w2-1/text-core";
import { CONTROL_RE, INVISIBLE_RE, UNUSUAL_SPACE_RE, countMatches, dedupeLines, removeEmptyLines } from "../../_shared/text-p0w2-1/lines";

export interface CleanOptions {
  unicode: "off" | "nfc" | "nfkc";
  /** Zero-width characters, soft hyphens, direction marks, BOM and control characters. */
  invisible: boolean;
  unusualSpaces: boolean;
  tabs: boolean;
  collapse: boolean;
  trim: boolean;
  /** Curly quotes, long dashes and ellipsis become plain characters. */
  straighten: boolean;
  /** Join lines of a paragraph that were broken by hard wrapping. */
  unwrap: boolean;
  /** With unwrap: re-join words split by a hyphen at the end of a line. */
  dehyphen: boolean;
  emptyLines: "keep" | "one" | "all";
  duplicates: boolean;
}

export interface CleanCounts {
  invisible: number;
  unusualSpaces: number;
  tabs: number;
  straightened: number;
  joinedLines: number;
  spaces: number;
  emptyLines: number;
  duplicates: number;
  unicode: boolean;
}

export interface CleanResult {
  text: string;
  counts: CleanCounts;
  summary: string[];
  charsBefore: number;
  charsAfter: number;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const len = (s: string) => Array.from(s).length;
const BULLET = /^\s*(?:[-*•]|\d+[.)])\s/;

export function cleanText(input: string, o: CleanOptions): CleanResult {
  let t = normalizeNewlines(input);
  const charsBefore = len(t);
  const c: CleanCounts = { invisible: 0, unusualSpaces: 0, tabs: 0, straightened: 0, joinedLines: 0, spaces: 0, emptyLines: 0, duplicates: 0, unicode: false };

  if (o.invisible) {
    c.invisible = countMatches(t, INVISIBLE_RE) + countMatches(t, CONTROL_RE);
    t = t.replace(INVISIBLE_RE, "").replace(CONTROL_RE, "");
  }
  if (o.unusualSpaces) {
    c.unusualSpaces = countMatches(t, UNUSUAL_SPACE_RE);
    t = t.replace(UNUSUAL_SPACE_RE, " ");
  }
  if (o.tabs) {
    c.tabs = countMatches(t, /\t/g);
    t = t.replace(/\t/g, " ");
  }
  if (o.straighten) {
    c.straightened = countMatches(t, /[‘’‚‛“”„‟–—−…]/g);
    t = t.replace(/[‘’‚‛]/g, "'").replace(/[“”„‟]/g, '"').replace(/[–—−]/g, "-").replace(/…/g, "...");
  }
  if (o.unicode !== "off") {
    const form = o.unicode === "nfkc" ? "NFKC" : "NFC";
    const n = t.normalize(form);
    c.unicode = n !== t;
    t = n;
  }
  if (o.unwrap) {
    const out: string[] = [];
    for (const line of t.split("\n")) {
      const prev = out[out.length - 1];
      if (line.trim() === "" || prev === undefined || prev.trim() === "" || BULLET.test(line)) {
        out.push(line);
        continue;
      }
      c.joinedLines++;
      const a = prev.replace(/[ \t]+$/, "");
      const b = line.replace(/^[ \t]+/, "");
      if (o.dehyphen && /\p{L}-$/u.test(a) && /^\p{Ll}/u.test(b)) out[out.length - 1] = a.slice(0, -1) + b;
      else out[out.length - 1] = a + " " + b;
    }
    t = out.join("\n");
  }
  if (o.collapse || o.trim) {
    const before = len(t);
    t = t
      .split("\n")
      .map((l) => {
        let x = l;
        if (o.collapse) x = x.replace(/ {2,}/g, " ");
        if (o.trim) x = x.replace(/^ +| +$/g, "");
        return x;
      })
      .join("\n");
    c.spaces = before - len(t);
  }
  if (o.emptyLines !== "keep") {
    const r = removeEmptyLines(t, { mode: o.emptyLines === "all" ? "all" : "one", whitespaceOnly: true });
    c.emptyLines = r.removed;
    t = r.text;
  }
  if (o.duplicates) {
    const r = dedupeLines(t, { keep: "first", ignoreCase: false, spaces: "trim", removeBlank: false });
    c.duplicates = r.removed;
    t = r.text;
  }

  const summary: string[] = [];
  if (c.invisible) summary.push(`removed ${plural(c.invisible, "invisible character")}`);
  if (c.unusualSpaces) summary.push(`replaced ${plural(c.unusualSpaces, "unusual space")}`);
  if (c.tabs) summary.push(`replaced ${plural(c.tabs, "tab")}`);
  if (c.straightened) summary.push(`straightened ${plural(c.straightened, "curly quote or dash", "curly quotes and dashes")}`);
  if (c.unicode) summary.push("normalized Unicode");
  if (c.joinedLines) summary.push(`joined ${plural(c.joinedLines, "broken line")}`);
  if (c.spaces) summary.push(`removed ${plural(c.spaces, "extra space")}`);
  if (c.emptyLines) summary.push(`removed ${plural(c.emptyLines, "empty line")}`);
  if (c.duplicates) summary.push(`removed ${plural(c.duplicates, "duplicate line")}`);
  return { text: t, counts: c, summary, charsBefore, charsAfter: len(t) };
}
