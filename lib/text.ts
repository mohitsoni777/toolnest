/** Small, dependency-free text helpers shared by many tools. */

export function countWords(text: string): number {
  const m = text.trim().match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu);
  return m ? m.length : 0;
}

export function countSentences(text: string): number {
  const m = text.trim().match(/[^.!?。！？]+[.!?。！？]+|[^.!?。！？]+$/g);
  return m ? m.filter((s) => s.trim()).length : 0;
}

export function countParagraphs(text: string): number {
  return text.split(/\n\s*\n/).filter((p) => p.trim()).length;
}

export function countLines(text: string): number {
  return text === "" ? 0 : text.split(/\r\n|\r|\n/).length;
}

/** Minutes to read at `wpm` words per minute (minimum 1 when there is text). */
export function readingTimeMinutes(text: string, wpm = 230): number {
  const words = countWords(text);
  return words === 0 ? 0 : Math.max(1, Math.round(words / wpm));
}

export function slugify(text: string, separator = "-"): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, separator)
    .replace(new RegExp(`\\${separator}{2,}`, "g"), separator)
    .replace(new RegExp(`^\\${separator}|\\${separator}$`, "g"), "");
}

const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "nor", "of", "on", "or", "so", "the", "to", "up", "yet", "via"]);

export function titleCase(text: string): string {
  return text
    .toLowerCase()
    .split(/(\s+)/)
    .map((w, i, arr) => {
      if (/^\s+$/.test(w)) return w;
      const isFirst = i === 0;
      const isLast = i === arr.length - 1;
      if (!isFirst && !isLast && SMALL_WORDS.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join("");
}

export function sentenceCase(text: string): string {
  return text.toLowerCase().replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (m) => m.toUpperCase());
}

export function splitLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/);
}
