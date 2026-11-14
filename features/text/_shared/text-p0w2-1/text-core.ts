/** Pure text helpers shared by the Text Studio tools of batch text-p0w2-1. No React, no DOM. */

export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, "\n");
}

let segmenter: Intl.Segmenter | null | undefined;

/** Splits text into user-perceived characters (emoji sequences and accents stay together). */
export function graphemes(text: string): string[] {
  if (segmenter === undefined) {
    segmenter = typeof Intl !== "undefined" && typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  }
  if (!segmenter) return Array.from(text);
  const out: string[] = [];
  for (const s of segmenter.segment(text)) out.push(s.segment);
  return out;
}

const CJK = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}";
const TOKEN_RE = new RegExp(`[${CJK}]|[^\\s${CJK}]+`, "gu");
const HAS_WORD_CHAR = /[\p{L}\p{N}]/u;
const EDGE_PUNCT = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

/**
 * Words as people count them: runs of characters between spaces that contain a letter or digit.
 * Each Chinese/Japanese ideograph or kana counts as one word (like Microsoft Word).
 * Surrounding punctuation is stripped: "(hello)," -> "hello".
 */
export function tokenizeWords(text: string): string[] {
  const out: string[] = [];
  for (const t of text.match(TOKEN_RE) ?? []) {
    if (!HAS_WORD_CHAR.test(t)) continue;
    out.push(t.replace(EDGE_PUNCT, ""));
  }
  return out;
}

export function countWordsIn(text: string): number {
  return tokenizeWords(text).length;
}

/** Non-empty lines; every line break starts a new paragraph, like pressing Enter. */
export function splitParagraphs(text: string): string[] {
  return normalizeNewlines(text)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

const NEVER_END = new Set([
  "mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "mt", "fig", "cf", "dept", "est", "gen", "col", "capt", "lt", "sgt", "rev", "hon",
  "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec", "approx", "e.g", "i.e",
]);

/** Splits text into sentences. Handles abbreviations (Dr., e.g.), initials, decimals and ellipses. */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  const re = /([.!?…]+["'”’)\]]*)(\s+|$)|([。！？]+[」』"”’)\]]*)/gu;
  for (const para of splitParagraphs(text)) {
    let start = 0;
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(para))) {
      const end = m.index + m[0].length;
      if (m[1] !== undefined) {
        const term = m[1].replace(/["'”’)\]]+$/, "");
        if (term === ".") {
          const before = para.slice(start, m.index).match(/([\p{L}.]+)$/u)?.[1]?.toLowerCase() ?? "";
          const next = para.slice(end).match(/^\S/u)?.[0] ?? "";
          const nextLower = next !== "" && next === next.toLowerCase() && next !== next.toUpperCase();
          const initial = /^\p{L}$/u.test(before);
          const dotted = before.includes(".");
          if (NEVER_END.has(before) || initial || (dotted && next !== "" && nextLower) || nextLower) continue;
        }
      }
      const s = para.slice(start, end).trim();
      if (HAS_WORD_CHAR.test(s)) out.push(s);
      start = end;
    }
    const rest = para.slice(start).trim();
    if (HAS_WORD_CHAR.test(rest)) out.push(rest);
  }
  return out;
}

export const STOP_WORDS: ReadonlySet<string> = new Set(
  (
    "a about above after again against all am an and any are aren't as at be because been before being below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves then there there's these they they'd they'll they're they've this those through to too under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where where's which while who who's whom why why's will with won't would wouldn't you you'd you'll you're you've your yours yourself yourselves also just may might must shall us via yet"
  ).split(" "),
);

export const normalizeApostrophes = (w: string) => w.replace(/[’‘ʼ]/g, "'");

/** Lowercase comparison key for a word ("Don’t" -> "don't"). */
export function wordKey(w: string): string {
  return normalizeApostrophes(w).toLowerCase();
}

export function isStopWord(w: string): boolean {
  return STOP_WORDS.has(wordKey(w));
}

export interface TermCount {
  term: string;
  count: number;
}

/**
 * Counts words (n = 1) or n-word phrases inside sentences, most frequent first.
 * With ignoreStop, single words skip common words and phrases cannot start or end with one.
 */
export function termCounts(text: string, n = 1, ignoreStop = false): TermCount[] {
  const map = new Map<string, number>();
  for (const sentence of splitSentences(text)) {
    const words = tokenizeWords(sentence).map(wordKey);
    for (let i = 0; i + n <= words.length; i++) {
      const gram = words.slice(i, i + n);
      if (ignoreStop && (n === 1 ? STOP_WORDS.has(gram[0]) : STOP_WORDS.has(gram[0]) || STOP_WORDS.has(gram[n - 1]))) continue;
      const key = gram.join(" ");
      map.set(key, (map.get(key) ?? 0) + 1);
    }
  }
  return [...map.entries()].map(([term, count]) => ({ term, count })).sort((a, b) => b.count - a.count);
}

/** 72 -> "1 min 12 sec", 45 -> "45 sec", 3900 -> "1 hr 5 min". */
export function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "0 sec";
  const s = Math.round(totalSeconds);
  if (s < 60) return `${s} sec`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return m ? `${h} hr ${m} min` : `${h} hr`;
  return sec ? `${m} min ${sec} sec` : `${m} min`;
}

/** Seconds needed to read/speak `words` at `wpm`, plus extra seconds. */
export function secondsFor(words: number, wpm: number, extra = 0): number {
  if (!(wpm > 0)) return 0;
  return (words / wpm) * 60 + extra;
}

export interface TextAnalysis {
  words: number;
  wordList: string[];
  characters: number;
  charactersNoSpaces: number;
  sentences: string[];
  paragraphs: number;
  lines: number;
  avgWordLength: number;
  longestWord: string;
  shortestWord: string;
}

export function analyzeText(raw: string): TextAnalysis {
  const text = normalizeNewlines(raw);
  const wordList = tokenizeWords(text);
  let letters = 0;
  let longest = "";
  let shortest = "";
  for (const w of wordList) {
    const len = Array.from(w.replace(/[^\p{L}\p{N}]/gu, "")).length;
    letters += len;
    if (len > Array.from(longest.replace(/[^\p{L}\p{N}]/gu, "")).length) longest = w;
    if (shortest === "" || len < Array.from(shortest.replace(/[^\p{L}\p{N}]/gu, "")).length) shortest = w;
  }
  return {
    words: wordList.length,
    wordList,
    characters: text === "" ? 0 : graphemes(text).length,
    charactersNoSpaces: graphemes(text.replace(/\s+/g, "")).length,
    sentences: splitSentences(text),
    paragraphs: splitParagraphs(text).length,
    lines: text === "" ? 0 : text.split("\n").length,
    avgWordLength: wordList.length ? letters / wordList.length : 0,
    longestWord: longest,
    shortestWord: shortest,
  };
}

/** Rough English syllable estimate (good enough for readability formulas). */
export function countSyllables(word: string): number {
  let w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const m = w.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

export interface Readability {
  fleschEase: number;
  gradeLevel: number;
  syllablesPerWord: number;
}

/** Flesch Reading Ease and Flesch-Kincaid grade level (English). Null when there is too little text. */
export function readability(wordList: string[], sentenceCount: number): Readability | null {
  if (wordList.length === 0 || sentenceCount === 0) return null;
  const syl = wordList.reduce((s, w) => s + countSyllables(w), 0);
  const wps = wordList.length / sentenceCount;
  const spw = syl / wordList.length;
  return { fleschEase: 206.835 - 1.015 * wps - 84.6 * spw, gradeLevel: 0.39 * wps + 11.8 * spw - 15.59, syllablesPerWord: spw };
}

export function easeLabel(score: number): string {
  if (score >= 90) return "Very easy (about 5th grade)";
  if (score >= 80) return "Easy (6th grade)";
  if (score >= 70) return "Fairly easy (7th grade)";
  if (score >= 60) return "Plain English (8th-9th grade)";
  if (score >= 50) return "Fairly difficult (10th-12th grade)";
  if (score >= 30) return "Difficult (college level)";
  return "Very difficult (college graduate)";
}
