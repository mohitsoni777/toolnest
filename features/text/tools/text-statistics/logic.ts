import { easeLabel, isStopWord, readability, splitSentences, termCounts, tokenizeWords, wordKey, type Readability } from "../../_shared/text-p0w2-1/text-core";
import { toCsv } from "../../../../lib/csv";

export interface SentenceInfo {
  text: string;
  words: number;
}

export interface FreqRow {
  term: string;
  count: number;
  /** Percent of all words. */
  share: number;
}

export interface RepeatRow {
  word: string;
  count: number;
  context: string;
}

export interface StatsReport {
  words: number;
  vocabulary: number;
  /** Unique words divided by total words (0 to 1). */
  diversity: number;
  /** Words used exactly once. */
  singles: number;
  /** Share of words that are not common function words (0 to 100). */
  lexicalDensity: number;
  sentences: number;
  avgSentenceWords: number;
  longest: SentenceInfo | null;
  shortest: SentenceInfo | null;
  frequency: FreqRow[];
  keywords: FreqRow[];
  repeats: RepeatRow[];
  english: boolean;
  readability: Readability | null;
  readingLevel: string;
}

const round = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

/** Count occurrences of a (possibly multi-word) phrase in a list of word keys. */
export function countPhrase(keys: string[], phrase: string[]): number {
  if (phrase.length === 0) return 0;
  let c = 0;
  for (let i = 0; i + phrase.length <= keys.length; i++) {
    if (phrase.every((p, j) => keys[i + j] === p)) c++;
  }
  return c;
}

export function parseKeywords(raw: string): string[] {
  return [...new Set(raw.split(/[,\n]/).map((k) => k.trim()).filter(Boolean))].slice(0, 30);
}

export function buildStats(text: string, o: { ignoreCommon: boolean; keywords: string[] }): StatsReport {
  const tokens = tokenizeWords(text);
  const keys = tokens.map(wordKey);
  const words = tokens.length;
  const counts = new Map<string, number>();
  for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1);
  const sentences = splitSentences(text).map((s) => ({ text: s, words: tokenizeWords(s).length })).filter((s) => s.words > 0);
  let longest: SentenceInfo | null = null;
  let shortest: SentenceInfo | null = null;
  for (const s of sentences) {
    if (!longest || s.words > longest.words) longest = s;
    if (!shortest || s.words < shortest.words) shortest = s;
  }
  const content = keys.filter((k) => !isStopWord(k)).length;
  const frequency = termCounts(text, 1, o.ignoreCommon).map((t) => ({ ...t, share: words ? round((t.count / words) * 100, 2) : 0 }));
  const keywordRows = o.keywords.map((kw) => {
    const phrase = tokenizeWords(kw).map(wordKey);
    const count = countPhrase(keys, phrase);
    return { term: kw, count, share: words ? round(((count * Math.max(1, phrase.length)) / words) * 100, 2) : 0 };
  });
  const repeatMap = new Map<string, RepeatRow>();
  for (let i = 0; i + 1 < keys.length; i++) {
    if (keys[i] !== keys[i + 1] || /^\d+$/.test(keys[i])) continue;
    const prev = tokens[i - 1] ?? "";
    const next = tokens[i + 2] ?? "";
    const row = repeatMap.get(keys[i]);
    if (row) row.count++;
    else repeatMap.set(keys[i], { word: keys[i], count: 1, context: [prev, tokens[i], tokens[i + 1], next].filter(Boolean).join(" ") });
  }
  const letters = text.match(/\p{L}/gu) ?? [];
  const ascii = letters.filter((c) => /[A-Za-z]/.test(c)).length;
  const english = letters.length > 0 && ascii / letters.length >= 0.8;
  const read = english ? readability(tokens, sentences.length) : null;
  return {
    words,
    vocabulary: counts.size,
    diversity: words ? counts.size / words : 0,
    singles: [...counts.values()].filter((c) => c === 1).length,
    lexicalDensity: words ? round((content / words) * 100) : 0,
    sentences: sentences.length,
    avgSentenceWords: sentences.length ? round(words / sentences.length) : 0,
    longest,
    shortest,
    frequency,
    keywords: keywordRows,
    repeats: [...repeatMap.values()].sort((a, b) => b.count - a.count),
    english,
    readability: read,
    readingLevel: read ? easeLabel(read.fleschEase) : "",
  };
}

export function frequencyCsv(r: StatsReport): string {
  return toCsv([["Word", "Count", "Percent of words"], ...r.frequency.map((f) => [f.term, f.count, f.share])]);
}

export function statsReportText(r: StatsReport, top = 10): string {
  const lines = [
    "Text statistics report",
    `Words: ${r.words}`,
    `Vocabulary size (unique words): ${r.vocabulary}`,
    `Lexical diversity: ${round(r.diversity * 100)}%`,
    `Words used once: ${r.singles}`,
    `Lexical density (estimate): ${r.lexicalDensity}%`,
    `Sentences: ${r.sentences}`,
    `Average sentence length: ${r.avgSentenceWords} words`,
  ];
  if (r.longest) lines.push(`Longest sentence (${r.longest.words} words): ${r.longest.text}`);
  if (r.shortest) lines.push(`Shortest sentence (${r.shortest.words} words): ${r.shortest.text}`);
  if (r.readability) lines.push(`Flesch reading ease: ${round(r.readability.fleschEase)} (${r.readingLevel})`, `Flesch-Kincaid grade level: ${round(r.readability.gradeLevel)}`);
  if (r.frequency.length) {
    lines.push("", `Top ${Math.min(top, r.frequency.length)} words`);
    r.frequency.slice(0, top).forEach((f, i) => lines.push(`${i + 1}. ${f.term} - ${f.count} (${f.share}%)`));
  }
  if (r.keywords.length) {
    lines.push("", "Tracked keywords");
    r.keywords.forEach((k) => lines.push(`${k.term} - ${k.count} (${k.share}%)`));
  }
  if (r.repeats.length) {
    lines.push("", "Words repeated back to back");
    r.repeats.forEach((p) => lines.push(`${p.word} x${p.count}: ...${p.context}...`));
  }
  return lines.join("\n");
}
