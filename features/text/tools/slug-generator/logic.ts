import { normalizeNewlines } from "../../_shared/text-p0w2-1/text-core";

export type LetterMode = "ascii" | "latin" | "all";

export interface SlugOptions {
  /** Text placed between words, for example "-" or "_". May be empty. */
  separator: string;
  lowercase: boolean;
  /** ascii: é becomes e and other scripts are dropped; latin: keep accented Latin letters; all: keep every script. */
  letters: LetterMode;
  /** Write & as the word "and". */
  andWord: boolean;
  removeStopWords: boolean;
  /** Longest slug in characters; cuts at a word boundary. */
  maxLength: number | null;
}

const SPECIAL: Record<string, string> = {
  ß: "ss", æ: "ae", Æ: "Ae", œ: "oe", Œ: "Oe", ø: "o", Ø: "O", đ: "d", Đ: "D", ð: "d", Ð: "D", þ: "th", Þ: "Th", ł: "l", Ł: "L", ħ: "h", ı: "i",
};

export const SLUG_STOP_WORDS: ReadonlySet<string> = new Set(
  "a an the and or but nor of in on at to for with by from as is are was were be been it its this that these those so than then i".split(" "),
);

export interface SlugResult {
  slug: string;
  /** Letters or digits that could not be kept in this letter mode. */
  dropped: number;
}

export function slugify(line: string, o: SlugOptions): SlugResult {
  let s = line.normalize("NFKC");
  if (o.andWord) s = s.replace(/\s*&\s*/g, " and ");
  s = s.replace(/['’‘ʼ`]/g, "");
  if (o.letters === "ascii") {
    s = s.replace(/[ßæÆœŒøØđĐðÐþÞłŁħı]/g, (c) => SPECIAL[c] ?? c);
    s = s.normalize("NFD").replace(/(\p{Script=Latin})\p{M}+/gu, "$1").normalize("NFC");
  }
  if (o.lowercase) s = s.toLowerCase();
  let tokens: string[];
  let dropped = 0;
  if (o.letters === "ascii") {
    tokens = s.match(/[A-Za-z0-9]+/g) ?? [];
    dropped = (s.match(/[\p{L}\p{N}]/gu) ?? []).filter((c) => !/[A-Za-z0-9]/.test(c)).length;
  } else if (o.letters === "latin") {
    tokens = s.match(/[\p{Script=Latin}\p{M}\p{N}]+/gu) ?? [];
    dropped = (s.match(/\p{L}/gu) ?? []).filter((c) => !/\p{Script=Latin}/u.test(c)).length;
  } else {
    tokens = s.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  }
  if (o.removeStopWords) {
    const kept = tokens.filter((t) => !SLUG_STOP_WORDS.has(t.toLowerCase()));
    if (kept.length > 0) tokens = kept;
  }
  let slug = tokens.join(o.separator);
  const max = o.maxLength;
  if (max !== null && max > 0 && slug.length > max) {
    const out: string[] = [];
    let len = 0;
    for (const t of tokens) {
      const next = len + (out.length ? o.separator.length : 0) + t.length;
      if (next > max) break;
      out.push(t);
      len = next;
    }
    slug = out.length ? out.join(o.separator) : Array.from(tokens[0]).slice(0, max).join("");
  }
  return { slug, dropped };
}

export function slugifyLines(text: string, o: SlugOptions): { slugs: string[]; dropped: number } {
  const lines = normalizeNewlines(text).split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  let dropped = 0;
  const slugs = lines.map((l) => {
    const r = slugify(l, o);
    dropped += r.dropped;
    return r.slug;
  });
  return { slugs, dropped };
}
