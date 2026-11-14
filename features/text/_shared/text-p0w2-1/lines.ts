/** Line and whitespace helpers for the cleaning tools. Pure functions, no React, no DOM. */
import { normalizeNewlines } from "./text-core";

/** Zero-width and direction marks. ZWJ/ZWNJ are kept on purpose: emoji and Indic/Persian text need them. */
export const INVISIBLE_RE = /[­᠎​‎‏‪-‮⁠-⁤⁦-⁯﻿]/g;
export const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
/** Non-breaking, en/em/thin/ideographic and other unusual space characters. */
export const UNUSUAL_SPACE_RE = /[   -   　]/g;

export function countMatches(text: string, re: RegExp): number {
  return (text.match(re) ?? []).length;
}

/** Lines of the text; one final line break does not create an extra empty line. */
export function toLines(text: string): string[] {
  const t = normalizeNewlines(text);
  if (t === "") return [];
  return (t.endsWith("\n") ? t.slice(0, -1) : t).split("\n");
}

export interface SpaceOptions {
  collapse: boolean;
  trim: boolean;
  tabs: "keep" | "space" | "remove";
  unusual: boolean;
  beforePunct: boolean;
  keepLines: boolean;
}

export interface SpaceResult {
  text: string;
  removedChars: number;
  tabs: number;
  unusual: number;
}

export function cleanSpaces(input: string, o: SpaceOptions): SpaceResult {
  let t = normalizeNewlines(input);
  const before = Array.from(t).length;
  const tabs = countMatches(t, /\t/g);
  const unusual = o.unusual ? countMatches(t, UNUSUAL_SPACE_RE) : 0;
  if (o.unusual) t = t.replace(UNUSUAL_SPACE_RE, " ");
  if (o.tabs === "space") t = t.replace(/\t/g, " ");
  else if (o.tabs === "remove") t = t.replace(/\t/g, "");
  const fixLine = (line: string) => {
    let l = line;
    if (o.collapse) l = l.replace(/ {2,}/g, " ");
    if (o.trim) l = l.replace(/^[ \t]+|[ \t]+$/g, "");
    if (o.beforePunct) l = l.replace(/ +([,.;:!?])/g, "$1");
    return l;
  };
  if (o.keepLines) {
    t = t.split("\n").map(fixLine).join("\n");
  } else {
    t = fixLine(t.replace(/\s+/g, " "));
    if (o.trim) t = t.trim();
  }
  return { text: t, removedChars: before - Array.from(t).length, tabs, unusual };
}

export interface EmptyLineOptions {
  mode: "all" | "one";
  /** Treat lines that contain only spaces or tabs as empty. */
  whitespaceOnly: boolean;
}

export interface EmptyLineResult {
  text: string;
  before: number;
  after: number;
  removed: number;
}

export function removeEmptyLines(input: string, o: EmptyLineOptions): EmptyLineResult {
  const lines = toLines(input);
  const isEmpty = (l: string) => (o.whitespaceOnly ? l.trim() === "" : l === "");
  let kept: string[];
  if (o.mode === "all") {
    kept = lines.filter((l) => !isEmpty(l));
  } else {
    kept = [];
    for (const l of lines) {
      if (isEmpty(l)) {
        if (kept.length > 0 && kept[kept.length - 1] !== "") kept.push("");
      } else kept.push(l);
    }
    while (kept.length > 0 && kept[kept.length - 1] === "") kept.pop();
  }
  return { text: kept.join("\n"), before: lines.length, after: kept.length, removed: lines.length - kept.length };
}

export interface DedupeOptions {
  keep: "first" | "last";
  ignoreCase: boolean;
  spaces: "exact" | "trim" | "all";
  removeBlank: boolean;
}

export interface DedupeLine {
  line: string;
  status: "kept" | "duplicate" | "blank";
  /** 1-based number of the line this one repeats (for duplicates). */
  of?: number;
  /** True when the same line appears more than once in the input. */
  repeated: boolean;
}

export interface DedupeResult {
  text: string;
  lines: DedupeLine[];
  /** Lines that appear more than once, most repeated first. */
  groups: { text: string; count: number; firstLine: number }[];
  before: number;
  after: number;
  removed: number;
}

export function dedupeLines(input: string, o: DedupeOptions): DedupeResult {
  const lines = toLines(input);
  const keyOf = (l: string) => {
    let k = o.spaces === "all" ? l.replace(/\s+/g, "") : o.spaces === "trim" ? l.trim() : l;
    if (o.ignoreCase) k = k.toLowerCase();
    return k;
  };
  const keys = lines.map(keyOf);
  const first = new Map<string, number>();
  const last = new Map<string, number>();
  const counts = new Map<string, number>();
  lines.forEach((l, i) => {
    if (l.trim() === "") return;
    if (!first.has(keys[i])) first.set(keys[i], i);
    last.set(keys[i], i);
    counts.set(keys[i], (counts.get(keys[i]) ?? 0) + 1);
  });
  const info: DedupeLine[] = [];
  const kept: string[] = [];
  lines.forEach((l, i) => {
    if (l.trim() === "") {
      if (o.removeBlank) info.push({ line: l, status: "duplicate", repeated: false });
      else {
        info.push({ line: l, status: "blank", repeated: false });
        kept.push(l);
      }
      return;
    }
    const keepIndex = o.keep === "first" ? first.get(keys[i]) : last.get(keys[i]);
    if (keepIndex === i) {
      info.push({ line: l, status: "kept", repeated: (counts.get(keys[i]) ?? 0) > 1 });
      kept.push(l);
    } else info.push({ line: l, status: "duplicate", of: (keepIndex ?? i) + 1, repeated: true });
  });
  const groups = [...counts.entries()]
    .filter(([, c]) => c > 1)
    .map(([k, count]) => ({ text: lines[first.get(k) ?? 0], count, firstLine: (first.get(k) ?? 0) + 1 }))
    .sort((a, b) => b.count - a.count || a.firstLine - b.firstLine);
  return { text: kept.join("\n"), lines: info, groups, before: lines.length, after: kept.length, removed: lines.length - kept.length };
}
