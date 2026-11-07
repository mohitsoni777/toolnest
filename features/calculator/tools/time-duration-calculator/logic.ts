/** Duration between two times of day, with overnight support. Pure functions, no React. */

export const SECONDS_PER_DAY = 86_400;

export type OvernightMode = "next" | "error";

export interface DurationInput {
  /** "HH:MM" or "HH:MM:SS" (24-hour), as an <input type="time"> gives it. */
  start: string;
  end: string;
  /** Extra seconds (0 to 59) added to the start and end times. */
  startSeconds?: number | null;
  endSeconds?: number | null;
  /** What to do when the end time is earlier than the start time. */
  overnight: OvernightMode;
  /** Whole days added on top, for spans longer than 24 hours. */
  extraDays?: number | null;
  /** Unpaid break subtracted from the total, in minutes. */
  breakMinutes?: number | null;
}

export interface DurationParts {
  hours: number;
  minutes: number;
  seconds: number;
}

export interface DurationResult {
  /** Seconds since midnight. */
  startSec: number;
  endSec: number;
  crossedMidnight: boolean;
  /** Time between start and end, before the break. */
  grossSeconds: number;
  breakSeconds: number;
  /** Time after the break. */
  netSeconds: number;
  gross: DurationParts;
  net: DurationParts;
  decimalHours: number;
  totalMinutes: number;
  /** "08:30:00" (hours can go past 24). */
  clock: string;
  steps: string[];
}

const TIME_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

/** Seconds since midnight for "HH:MM" or "HH:MM:SS". Throws an Error with a plain message for anything else. */
export function parseClock(text: string, label: string): number {
  const m = TIME_RE.exec(text.trim());
  if (!m) throw new Error(`Enter the ${label} as a time such as 09:30.`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  const s = m[3] === undefined ? 0 : Number(m[3]);
  if (h > 23 || min > 59 || s > 59) throw new Error(`The ${label} isn't a valid time of day.`);
  return h * 3600 + min * 60 + s;
}

function checkSeconds(value: number | null | undefined, label: string): number {
  if (value === null || value === undefined) return 0;
  if (!Number.isInteger(value) || value < 0 || value > 59) throw new Error(`${label} must be a whole number from 0 to 59.`);
  return value;
}

export function splitSeconds(total: number): DurationParts {
  const t = Math.max(0, Math.round(total));
  return { hours: Math.floor(t / 3600), minutes: Math.floor((t % 3600) / 60), seconds: t % 60 };
}

/** "08:30:00" for 30600 seconds. */
export function clockText(totalSeconds: number): string {
  const p = splitSeconds(totalSeconds);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(p.hours)}:${pad(p.minutes)}:${pad(p.seconds)}`;
}

const unit = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

/** "8 hours 30 minutes", leaving out zero parts (but never returning an empty string). */
export function describeDuration(p: DurationParts): string {
  const parts: string[] = [];
  if (p.hours) parts.push(unit(p.hours, "hour"));
  if (p.minutes) parts.push(unit(p.minutes, "minute"));
  if (p.seconds) parts.push(unit(p.seconds, "second"));
  return parts.length ? parts.join(" ") : "0 minutes";
}

/** 12-hour time with AM/PM: 0 is "12:00 AM", 46800 is "1:00 PM". Seconds only when non-zero. */
export function to12Hour(secondsSinceMidnight: number): string {
  const t = ((secondsSinceMidnight % SECONDS_PER_DAY) + SECONDS_PER_DAY) % SECONDS_PER_DAY;
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")}${s ? `:${String(s).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

/** The time between two times of day. Throws an Error with a plain-language message for problems with the input. */
export function timeDuration(input: DurationInput): DurationResult {
  const startSec = parseClock(input.start, "start time") + checkSeconds(input.startSeconds, "Start seconds");
  const endSec = parseClock(input.end, "end time") + checkSeconds(input.endSeconds, "End seconds");
  const extraDays = input.extraDays ?? 0;
  if (!Number.isInteger(extraDays) || extraDays < 0 || extraDays > 365) throw new Error("Extra days must be a whole number from 0 to 365.");
  const breakMinutes = input.breakMinutes ?? 0;
  if (!Number.isFinite(breakMinutes) || breakMinutes < 0) throw new Error("The break can't be negative.");

  let between = endSec - startSec;
  let crossedMidnight = false;
  if (between < 0) {
    if (input.overnight === "error") throw new Error("The end time is earlier than the start time. Switch on the overnight option if the end time is on the next day, or check the times.");
    between += SECONDS_PER_DAY;
    crossedMidnight = true;
  }
  const grossSeconds = between + extraDays * SECONDS_PER_DAY;
  const breakSeconds = Math.round(breakMinutes * 60);
  const netSeconds = grossSeconds - breakSeconds;
  if (netSeconds < 0) throw new Error("The break is longer than the time between the start and the end.");

  const steps = [
    `Start ${to12Hour(startSec)} (${clockText(startSec)}), end ${to12Hour(endSec)} (${clockText(endSec)}).`,
    crossedMidnight
      ? `The end is earlier than the start, so it is on the next day: ${clockText(endSec)} + 24:00:00 − ${clockText(startSec)} = ${clockText(between)}.`
      : `${clockText(endSec)} − ${clockText(startSec)} = ${clockText(between)}.`,
  ];
  if (extraDays) steps.push(`Plus ${unit(extraDays, "extra day")} (${extraDays * 24} hours): ${clockText(grossSeconds)}.`);
  if (breakSeconds) steps.push(`Minus the break of ${describeDuration(splitSeconds(breakSeconds))}: ${clockText(netSeconds)}.`);

  return {
    startSec,
    endSec,
    crossedMidnight,
    grossSeconds,
    breakSeconds,
    netSeconds,
    gross: splitSeconds(grossSeconds),
    net: splitSeconds(netSeconds),
    decimalHours: netSeconds / 3600,
    totalMinutes: netSeconds / 60,
    clock: clockText(netSeconds),
    steps,
  };
}
