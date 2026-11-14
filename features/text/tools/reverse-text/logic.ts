import { graphemes, normalizeNewlines, splitSentences } from "../../_shared/text-p0w2-1/text-core";

export type ReverseMode = "chars" | "each-word" | "words" | "sentences" | "paragraphs" | "custom";

export interface ReverseOptions {
  mode: ReverseMode;
  /** Reverse each line on its own and keep the lines in their original order. */
  perLine: boolean;
  /** Separator for custom mode. \n and \t are understood. */
  separator: string;
}

export function reverseGraphemes(s: string): string {
  return graphemes(s).reverse().join("");
}

/** Reverse the order of items but leave the gaps between them where they are. */
function reverseItems(items: string[], gaps: string[]): string {
  const rev = [...items].reverse();
  let out = "";
  rev.forEach((it, i) => {
    out += it + (gaps[i] ?? "");
  });
  return out;
}

function reverseWords(text: string): string {
  const lead = /^\s*/.exec(text)?.[0] ?? "";
  const trail = text.length > lead.length ? /\s*$/.exec(text)?.[0] ?? "" : "";
  const core = text.slice(lead.length, text.length - trail.length);
  if (core === "") return text;
  const parts = core.split(/(\s+)/);
  const items = parts.filter((_, i) => i % 2 === 0);
  const gaps = parts.filter((_, i) => i % 2 === 1);
  return lead + reverseItems(items, gaps) + trail;
}

function reverseSentences(text: string): string {
  const sentences = splitSentences(text);
  if (sentences.length < 2) return text;
  const gaps: string[] = [];
  let cursor = 0;
  let start = -1;
  let prevEnd = 0;
  for (let i = 0; i < sentences.length; i++) {
    const at = text.indexOf(sentences[i], cursor);
    if (at === -1) return text;
    if (i === 0) start = at;
    else gaps.push(text.slice(prevEnd, at));
    prevEnd = at + sentences[i].length;
    cursor = prevEnd;
  }
  return text.slice(0, start) + reverseItems(sentences, gaps) + text.slice(prevEnd);
}

function reverseParagraphs(text: string): string {
  const lead = /^\s*/.exec(text)?.[0] ?? "";
  const trail = text.length > lead.length ? /\s*$/.exec(text)?.[0] ?? "" : "";
  const core = text.slice(lead.length, text.length - trail.length);
  if (core === "") return text;
  const parts = core.split(/(\n[ \t]*\n\s*)/);
  const items = parts.filter((_, i) => i % 2 === 0);
  const gaps = parts.filter((_, i) => i % 2 === 1);
  return lead + reverseItems(items, gaps) + trail;
}

export function unescapeSeparator(s: string): string {
  return s.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\\\/g, "\\");
}

export function reverseText(input: string, o: ReverseOptions): { text: string; error?: string } {
  const text = normalizeNewlines(input);
  const perLine = (fn: (s: string) => string) => (o.perLine ? text.split("\n").map(fn).join("\n") : fn(text));
  switch (o.mode) {
    case "chars":
      return { text: perLine(reverseGraphemes) };
    case "each-word":
      return { text: text.replace(/\S+/gu, reverseGraphemes) };
    case "words":
      return { text: perLine(reverseWords) };
    case "sentences":
      return { text: perLine(reverseSentences) };
    case "paragraphs":
      return { text: reverseParagraphs(text) };
    case "custom": {
      const sep = unescapeSeparator(o.separator);
      if (sep === "") return { text: "", error: "Enter a separator, for example a comma or a pipe (|)." };
      return { text: perLine((l) => l.split(sep).reverse().join(sep)) };
    }
  }
}
