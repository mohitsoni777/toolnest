import { normalizeNewlines } from "../../_shared/text-p0w2-1/text-core";

export type CapMode = "words" | "sentences" | "title" | "lines";
export type TitleStyle = "short" | "chicago" | "basic";

export interface CapOptions {
  mode: CapMode;
  style: TitleStyle;
  /** Words mode: leave small words (a, of, the…) lowercase unless first. */
  skipSmall: boolean;
  /** Words and title modes: make the other letters of each word lowercase. */
  lower: boolean;
  /** Sentences and lines modes: lowercase the whole text first (fixes shouted text). */
  lowerAll: boolean;
  /** Leave words that already have capitals inside (iPhone, NASA) as typed. */
  keepExisting: boolean;
  /** Sentences mode: write a lone "i" as "I". */
  fixI: boolean;
  /** Words to always write exactly as given, for example brand names. */
  keep: string[];
}

const ARTICLES = ["a", "an", "the"];
const CONJ = ["and", "but", "for", "nor", "or", "so", "yet"];
const SHORT_PREP = ["as", "at", "by", "in", "of", "off", "on", "out", "per", "to", "up", "via", "vs"];
const LONG_PREP = [
  "about", "above", "across", "after", "against", "along", "among", "around", "before", "behind", "below", "beneath", "beside", "between",
  "beyond", "despite", "down", "during", "except", "from", "inside", "into", "like", "near", "onto", "over", "past", "since", "through",
  "throughout", "toward", "towards", "under", "underneath", "until", "upon", "with", "within", "without", "amid", "atop",
];

export const SMALL_WORDS: Record<TitleStyle, ReadonlySet<string>> = {
  /** AP and APA: articles plus conjunctions and prepositions of three letters or fewer. */
  short: new Set([...ARTICLES, ...CONJ, ...SHORT_PREP]),
  /** Chicago and MLA: articles, coordinating conjunctions and every preposition. */
  chicago: new Set([...ARTICLES, ...CONJ, ...SHORT_PREP, ...LONG_PREP]),
  basic: new Set([...ARTICLES, "and", "but", "or", "nor"]),
};

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
const BREAK_BEFORE = /(?:[:.!?…]["'”’)\]]*|[—–])\s+["'“‘(\[]*$/u;

interface Ctx {
  first: boolean;
  last: boolean;
  afterBreak: boolean;
}

function upperFirst(word: string, lowerRest: boolean): string {
  const chars = Array.from(word);
  const i = chars.findIndex((c) => /\p{L}/u.test(c));
  if (i === -1) return word;
  // Only capitalize when the word starts with the letter, so "3d" and "1st" stay as they are.
  if (chars.slice(0, i).some((c) => /\p{N}/u.test(c))) return lowerRest ? word.toLowerCase() : word;
  const head = chars.slice(0, i).join("");
  const rest = chars.slice(i + 1).join("");
  return head + chars[i].toUpperCase() + (lowerRest ? rest.toLowerCase() : rest);
}

function mapWords(text: string, fn: (word: string, ctx: Ctx) => string): string {
  return text
    .split("\n")
    .map((line) => {
      const matches = [...line.matchAll(WORD)];
      let out = "";
      let pos = 0;
      matches.forEach((m, i) => {
        const start = m.index ?? 0;
        out += line.slice(pos, start);
        const before = line.slice(0, start);
        out += fn(m[0], { first: i === 0, last: i === matches.length - 1, afterBreak: BREAK_BEFORE.test(before) });
        pos = start + m[0].length;
      });
      return out + line.slice(pos);
    })
    .join("\n");
}

function isShouting(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  return letters.length > 1 && !/\p{Ll}/u.test(text);
}

const hasInnerCaps = (w: string) => /\p{Lu}/u.test(Array.from(w).slice(1).join(""));

export function capitalizeText(input: string, o: CapOptions): { text: string; changed: number } {
  const text = normalizeNewlines(input);
  const keepMap = new Map(o.keep.map((k) => [k.toLowerCase(), k]));
  const protectCaps = o.keepExisting && !isShouting(text);
  const protect = (w: string): string | null => {
    const k = keepMap.get(w.toLowerCase());
    if (k !== undefined) return k;
    if (protectCaps && hasInnerCaps(w)) return w;
    return null;
  };
  let out: string;
  if (o.mode === "words") {
    const small = SMALL_WORDS.short;
    out = mapWords(text, (w, c) => {
      const p = protect(w);
      if (p !== null) return p;
      if (o.skipSmall && !c.first && small.has(w.toLowerCase())) return o.lower ? w.toLowerCase() : w;
      return w.split("-").map((part) => upperFirst(part, o.lower)).join("-");
    });
  } else if (o.mode === "title") {
    const small = SMALL_WORDS[o.style];
    out = mapWords(text, (w, c) => {
      const p = protect(w);
      if (p !== null) return p;
      const parts = w.split("-");
      return parts
        .map((part, i) => {
          const lowerKey = part.toLowerCase();
          const edge = i === 0 ? c.first || c.last || c.afterBreak : i === parts.length - 1 && c.last;
          if (!edge && small.has(lowerKey)) return lowerKey;
          return upperFirst(part, o.lower);
        })
        .join("-");
    });
  } else {
    let base = text;
    if (o.lowerAll) base = mapWords(text, (w) => protect(w) ?? w.toLowerCase());
    if (o.mode === "lines") {
      out = base.replace(/^((?:\s|[-*•>"'“‘(\[]|\d+[.)]\s)*)(\p{L})/gmu, (_, pre: string, c: string) => pre + c.toUpperCase());
    } else {
      out = base.replace(/(^|[.!?…]["'”’)\]]*\s+|\n\s*)(["'“‘(\[]*)(\p{L})/gu, (_, pre: string, q: string, c: string) => pre + q + c.toUpperCase());
      if (o.fixI) out = out.replace(/(^|[^\p{L}\p{N}_'’-])i(?=$|[^\p{L}\p{N}_-])/gu, "$1I");
    }
    if (o.keep.length) out = mapWords(out, (w) => keepMap.get(w.toLowerCase()) ?? w);
  }
  const before = text.match(WORD) ?? [];
  const after = out.match(WORD) ?? [];
  let changed = 0;
  before.forEach((w, i) => {
    if (after[i] !== w) changed++;
  });
  return { text: out, changed };
}

export function parseKeep(raw: string): string[] {
  return [...new Set(raw.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))];
}
