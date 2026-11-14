import { analyzeText, formatTime, secondsFor, termCounts, tokenizeWords, wordKey } from "../../_shared/text-p0w2-1/text-core";
import { toCsv } from "../../../../lib/csv";

/** Silent reading speed for adults reading non-fiction (Brysbaert, 2019 meta-analysis). */
export const READ_WPM = 238;
/** A comfortable speaking pace for talks and presentations. */
export const SPEAK_WPM = 130;

export interface Keyword {
  term: string;
  count: number;
  /** Occurrences as a percentage of all words. */
  density: number;
}

export interface WordReport {
  words: number;
  uniqueWords: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  avgWordLength: number;
  longestWord: string;
  shortestWord: string;
  readSeconds: number;
  speakSeconds: number;
  keywords: Keyword[];
}

export interface ReportOptions {
  /** 1 = single words, 2 or 3 = phrases. */
  phrase: number;
  ignoreCommon: boolean;
  /** Keywords used fewer times than this are not listed. */
  minCount?: number;
  limit?: number;
}

export function buildReport(text: string, o: ReportOptions): WordReport {
  const a = analyzeText(text);
  const minCount = o.minCount ?? 2;
  const limit = o.limit ?? 10;
  const keywords = termCounts(text, o.phrase, o.ignoreCommon)
    .filter((t) => t.count >= minCount)
    .slice(0, limit)
    .map((t) => ({ ...t, density: a.words ? Math.round((t.count / a.words) * 10000) / 100 : 0 }));
  return {
    words: a.words,
    uniqueWords: new Set(tokenizeWords(text).map(wordKey)).size,
    characters: a.characters,
    charactersNoSpaces: a.charactersNoSpaces,
    sentences: a.sentences.length,
    paragraphs: a.paragraphs,
    avgWordLength: Math.round(a.avgWordLength * 10) / 10,
    longestWord: a.longestWord,
    shortestWord: a.shortestWord,
    readSeconds: secondsFor(a.words, READ_WPM),
    speakSeconds: secondsFor(a.words, SPEAK_WPM),
    keywords,
  };
}

export function reportToText(r: WordReport): string {
  const lines = [
    "Word count report",
    `Words: ${r.words}`,
    `Unique words: ${r.uniqueWords}`,
    `Characters: ${r.characters}`,
    `Characters (no spaces): ${r.charactersNoSpaces}`,
    `Sentences: ${r.sentences}`,
    `Paragraphs: ${r.paragraphs}`,
    `Average word length: ${r.avgWordLength} letters`,
    `Longest word: ${r.longestWord || "-"}`,
    `Shortest word: ${r.shortestWord || "-"}`,
    `Reading time (${READ_WPM} wpm): ${formatTime(r.readSeconds)}`,
    `Speaking time (${SPEAK_WPM} wpm): ${formatTime(r.speakSeconds)}`,
  ];
  if (r.keywords.length) {
    lines.push("", "Keyword density");
    r.keywords.forEach((k, i) => lines.push(`${i + 1}. ${k.term} - ${k.count} times (${k.density}%)`));
  }
  return lines.join("\n");
}

export function keywordsCsv(r: WordReport): string {
  return toCsv([["Keyword", "Count", "Density %"], ...r.keywords.map((k) => [k.term, k.count, k.density])]);
}
