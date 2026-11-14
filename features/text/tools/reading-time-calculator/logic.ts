import { formatTime, secondsFor } from "../../_shared/text-p0w2-1/text-core";

export type Pace = "slow" | "average" | "fast" | "custom";

export interface Speed {
  key: Exclude<Pace, "custom">;
  label: string;
  wpm: number;
  note: string;
}

export const READING_SPEEDS: Speed[] = [
  { key: "slow", label: "Slow reader", wpm: 150, note: "careful, technical or second-language reading" },
  { key: "average", label: "Average reader", wpm: 238, note: "typical adult, non-fiction (Brysbaert, 2019)" },
  { key: "fast", label: "Fast reader", wpm: 300, note: "experienced readers skimming familiar material" },
];

export const SPEAKING_SPEEDS: Speed[] = [
  { key: "slow", label: "Slow speaker", wpm: 110, note: "formal talks with pauses" },
  { key: "average", label: "Average speaker", wpm: 130, note: "comfortable presentation pace" },
  { key: "fast", label: "Fast speaker", wpm: 160, note: "energetic podcast or audiobook pace" },
];

/** Extra reading seconds for images: 12 s for the first, 11 s for the second, down to 3 s each. */
export function imageSeconds(images: number): number {
  let total = 0;
  for (let i = 0; i < Math.max(0, Math.floor(images)); i++) total += Math.max(3, 12 - i);
  return total;
}

export interface TimeRow {
  label: string;
  wpm: number;
  seconds: number;
  note: string;
  selected: boolean;
}

export interface TimeReport {
  reading: TimeRow[];
  speaking: TimeRow[];
  /** Reading time at the chosen pace. */
  readSeconds: number;
  speakSeconds: number;
  imageSeconds: number;
  label: string;
}

export function buildTimes(words: number, pace: Pace, customWpm: number | null, images: number): TimeReport {
  const img = imageSeconds(images);
  const custom = customWpm !== null && customWpm > 0 ? customWpm : null;
  const mk = (list: Speed[], extra: number): TimeRow[] => {
    const rows = list.map((s) => ({ label: s.label, wpm: s.wpm, seconds: secondsFor(words, s.wpm, words > 0 ? extra : 0), note: s.note, selected: pace === s.key }));
    if (custom) rows.push({ label: "Custom speed", wpm: custom, seconds: secondsFor(words, custom, words > 0 ? extra : 0), note: "your own words per minute", selected: pace === "custom" });
    return rows;
  };
  const reading = mk(READING_SPEEDS, img);
  const speaking = mk(SPEAKING_SPEEDS, 0);
  const pick = (rows: TimeRow[]) => rows.find((r) => r.selected) ?? rows[1];
  const readSeconds = pick(reading).seconds;
  return {
    reading,
    speaking,
    readSeconds,
    speakSeconds: pick(speaking).seconds,
    imageSeconds: words > 0 ? img : 0,
    label: words === 0 ? "" : `${Math.max(1, Math.round(readSeconds / 60))} min read`,
  };
}

export function reportText(words: number, t: TimeReport): string {
  const lines = [`Reading time report`, `Words: ${words}`];
  if (t.imageSeconds) lines.push(`Image time included: ${formatTime(t.imageSeconds)}`);
  lines.push("", "Reading time");
  t.reading.forEach((r) => lines.push(`${r.label} (${r.wpm} wpm): ${formatTime(r.seconds)}`));
  lines.push("", "Speaking time");
  t.speaking.forEach((r) => lines.push(`${r.label} (${r.wpm} wpm): ${formatTime(r.seconds)}`));
  return lines.join("\n");
}
