import { graphemes, normalizeNewlines } from "../../_shared/text-p0w2-1/text-core";
import { INVISIBLE_RE } from "../../_shared/text-p0w2-1/lines";

export interface CharStats {
  /** User-perceived characters (an emoji or a letter with accent counts once). */
  characters: number;
  charactersNoSpaces: number;
  letters: number;
  digits: number;
  /** Spaces, including non-breaking and other unusual space characters. */
  spaces: number;
  tabs: number;
  lineBreaks: number;
  lines: number;
  /** Punctuation, symbols and everything else that is not a letter, digit, space or emoji. */
  symbols: number;
  emojis: number;
  invisible: number;
  unique: number;
  codePoints: number;
  utf16Units: number;
  utf8Bytes: number;
  top: { char: string; count: number }[];
}

const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}|[0-9#*]️?⃣/u;
const ONLY_INVISIBLE = new RegExp(`^(?:${INVISIBLE_RE.source})+$`, "u");

export function countChars(raw: string): CharStats {
  const text = normalizeNewlines(raw);
  const s: CharStats = {
    characters: 0, charactersNoSpaces: 0, letters: 0, digits: 0, spaces: 0, tabs: 0, lineBreaks: 0, lines: 0,
    symbols: 0, emojis: 0, invisible: 0, unique: 0, codePoints: 0, utf16Units: text.length, utf8Bytes: 0, top: [],
  };
  if (text === "") return s;
  s.codePoints = Array.from(text).length;
  s.utf8Bytes = new TextEncoder().encode(text).length;
  s.lines = text.split("\n").length;
  const freq = new Map<string, number>();
  for (const g of graphemes(text)) {
    s.characters++;
    freq.set(g, (freq.get(g) ?? 0) + 1);
    if (g === "\n") { s.lineBreaks++; continue; }
    if (g === "\t") { s.tabs++; continue; }
    if (/^\s+$/u.test(g)) { s.spaces++; continue; }
    s.charactersNoSpaces++;
    if (EMOJI_RE.test(g)) s.emojis++;
    else if (ONLY_INVISIBLE.test(g)) s.invisible++;
    else if (/^\p{L}/u.test(g)) s.letters++;
    else if (/^\p{N}/u.test(g)) s.digits++;
    else s.symbols++;
  }
  s.unique = freq.size;
  s.top = [...freq.entries()]
    .filter(([c]) => !/^\s+$/u.test(c))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([char, count]) => ({ char, count }));
  return s;
}

export interface LimitPreset {
  value: string;
  label: string;
  limit: number;
}

/** Common platform limits. Platforms change their rules, so the UI tells people to double-check. */
export const LIMIT_PRESETS: LimitPreset[] = [
  { value: "x", label: "X (Twitter) post – 280", limit: 280 },
  { value: "sms", label: "SMS, one message (GSM text) – 160", limit: 160 },
  { value: "meta-title", label: "Google title tag – about 60", limit: 60 },
  { value: "meta-desc", label: "Meta description – about 160", limit: 160 },
  { value: "ig-caption", label: "Instagram caption – 2,200", limit: 2200 },
  { value: "ig-bio", label: "Instagram bio – 150", limit: 150 },
  { value: "linkedin", label: "LinkedIn post – 3,000", limit: 3000 },
  { value: "yt-title", label: "YouTube title – 100", limit: 100 },
  { value: "yt-desc", label: "YouTube description – 5,000", limit: 5000 },
  { value: "ads-headline", label: "Google Ads headline – 30", limit: 30 },
  { value: "ads-desc", label: "Google Ads description – 90", limit: 90 },
];

export function resolveLimit(choice: string, custom: number | null): number | null {
  if (choice === "custom") return custom && custom > 0 ? Math.floor(custom) : null;
  return LIMIT_PRESETS.find((p) => p.value === choice)?.limit ?? null;
}

export function statsToReport(s: CharStats): string {
  return [
    "Character count report",
    `Characters (with spaces): ${s.characters}`,
    `Characters (no spaces): ${s.charactersNoSpaces}`,
    `Letters: ${s.letters}`,
    `Digits: ${s.digits}`,
    `Spaces: ${s.spaces}`,
    `Tabs: ${s.tabs}`,
    `Line breaks: ${s.lineBreaks}`,
    `Symbols and punctuation: ${s.symbols}`,
    `Emojis: ${s.emojis}`,
    `Invisible characters: ${s.invisible}`,
    `Unique characters: ${s.unique}`,
    `Unicode code points: ${s.codePoints}`,
    `UTF-16 code units: ${s.utf16Units}`,
    `UTF-8 bytes: ${s.utf8Bytes}`,
  ].join("\n");
}
