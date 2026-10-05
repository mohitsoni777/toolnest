export type CaseKind =
  | "upper"
  | "lower"
  | "title"
  | "sentence"
  | "camel"
  | "pascal"
  | "snake"
  | "kebab"
  | "constant"
  | "dot"
  | "path"
  | "alternating"
  | "inverse";

const SMALL = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "nor", "of", "on", "or", "so", "the", "to", "up", "yet", "via", "vs"]);

/** Split an identifier or phrase into lowercase words: "parseHTTPResponse_v2" -> ["parse","http","response","v2"]. */
export function words(text: string): string[] {
  return text
    .replace(/([\p{Ll}\d])(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

export function titleCase(line: string): string {
  const parts = line.toLowerCase().split(/(\s+)/);
  const lastWord = parts.length - 1 - [...parts].reverse().findIndex((p) => p.trim());
  return parts
    .map((p, i) => {
      if (!p.trim()) return p;
      const isEdge = i === 0 || i === lastWord;
      return !isEdge && SMALL.has(p) ? p : p.replace(/^(\P{L}*)(\p{L})/u, (_, pre: string, c: string) => pre + c.toUpperCase());
    })
    .join("");
}

export function sentenceCase(text: string): string {
  return text.toLowerCase().replace(/(^\s*\p{L}|[.!?]\s+\p{L}|\n\s*\p{L})/gu, (m) => m.toUpperCase()).replace(/\bi\b/g, "I");
}

function convertLine(line: string, kind: CaseKind): string {
  const w = words(line);
  switch (kind) {
    case "camel": return w.map((x, i) => (i === 0 ? x : cap(x))).join("");
    case "pascal": return w.map(cap).join("");
    case "snake": return w.join("_");
    case "kebab": return w.join("-");
    case "constant": return w.join("_").toUpperCase();
    case "dot": return w.join(".");
    case "path": return w.join("/");
    case "title": return titleCase(line);
    default: return line;
  }
}

export function convertCase(text: string, kind: CaseKind): string {
  switch (kind) {
    case "upper": return text.toUpperCase();
    case "lower": return text.toLowerCase();
    case "sentence": return sentenceCase(text);
    case "alternating": {
      let i = 0;
      return Array.from(text).map((c) => (/\p{L}/u.test(c) ? (i++ % 2 ? c.toUpperCase() : c.toLowerCase()) : c)).join("");
    }
    case "inverse":
      return Array.from(text).map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join("");
    default:
      // Identifier-style cases work line by line so lists of names convert cleanly.
      return text.split("\n").map((l) => convertLine(l, kind)).join("\n");
  }
}
