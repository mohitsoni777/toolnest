export interface FindOptions {
  find: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
}

export const MATCH_LIMIT = 100_000;

/** Build the search expression. Returns re = null for an empty search and an error message for bad regex. */
export function buildRegex(o: FindOptions): { re: RegExp | null; error?: string } {
  if (o.find === "") return { re: null };
  const body = o.regex ? o.find : o.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const flags = o.caseSensitive ? "g" : "gi";
  const attempts: [string, string][] = [
    [o.wholeWord ? `(?<![\\p{L}\\p{N}_])(?:${body})(?![\\p{L}\\p{N}_])` : body, flags + "u"],
  ];
  // Patterns written for non-Unicode mode (such as \- or \_) fail with the u flag, so retry without it.
  if (o.regex) attempts.push([o.wholeWord ? `\\b(?:${body})\\b` : body, flags]);
  let message = "";
  for (const [pattern, f] of attempts) {
    try {
      return { re: new RegExp(pattern, f) };
    } catch (e) {
      if (!message) message = e instanceof Error ? e.message.replace(/^Invalid regular expression: /, "") : "invalid pattern";
    }
  }
  return { re: null, error: `This regular expression is not valid: ${message}` };
}

export function findMatches(text: string, re: RegExp | null, limit = MATCH_LIMIT): RegExpMatchArray[] {
  if (!re) return [];
  const out: RegExpMatchArray[] = [];
  for (const m of text.matchAll(re)) {
    out.push(m);
    if (out.length >= limit) break;
  }
  return out;
}

/** Expand $1, $&, $<name>, $$ and \n \t \\ in a regex replacement. */
export function expandTemplate(tpl: string, m: RegExpMatchArray): string {
  const groupCount = m.length - 1;
  let out = "";
  for (let i = 0; i < tpl.length; i++) {
    const c = tpl[i];
    const n = tpl[i + 1];
    if (c === "\\" && n !== undefined) {
      if (n === "n") { out += "\n"; i++; continue; }
      if (n === "t") { out += "\t"; i++; continue; }
      if (n === "r") { out += "\r"; i++; continue; }
      if (n === "\\") { out += "\\"; i++; continue; }
    }
    if (c === "$" && n !== undefined) {
      if (n === "$") { out += "$"; i++; continue; }
      if (n === "&") { out += m[0]; i++; continue; }
      if (n === "<") {
        const end = tpl.indexOf(">", i + 2);
        const name = end > -1 ? tpl.slice(i + 2, end) : "";
        if (end > -1 && m.groups && name in m.groups) {
          out += m.groups[name] ?? "";
          i = end;
          continue;
        }
      }
      if (/\d/.test(n)) {
        const two = tpl.slice(i + 1, i + 3);
        if (/^\d\d$/.test(two) && Number(two) >= 1 && Number(two) <= groupCount) {
          out += m[Number(two)] ?? "";
          i += 2;
          continue;
        }
        const one = Number(n);
        if (one >= 1 && one <= groupCount) {
          out += m[one] ?? "";
          i++;
          continue;
        }
      }
    }
    out += c;
  }
  return out;
}

/** Give the replacement the capitalization of the text it replaces (COLOR, Color, color). */
export function matchCase(original: string, replacement: string): string {
  const firstIdx = original.search(/\p{L}/u);
  if (firstIdx === -1) return replacement;
  const letterCount = (original.match(/\p{L}/gu) ?? []).length;
  if (letterCount > 1 && original === original.toUpperCase()) return replacement.toUpperCase();
  const first = original.charAt(firstIdx);
  const rest = original.slice(firstIdx + first.length);
  if (first === first.toUpperCase() && rest === rest.toLowerCase()) {
    const i = replacement.search(/\p{L}/u);
    return i === -1 ? replacement : replacement.slice(0, i) + replacement.charAt(i).toUpperCase() + replacement.slice(i + 1);
  }
  return replacement;
}

export interface ReplaceOptions {
  replacement: string;
  regex: boolean;
  preserveCase: boolean;
}

export function replacementFor(m: RegExpMatchArray, o: ReplaceOptions): string {
  const rep = o.regex ? expandTemplate(o.replacement, m) : o.replacement;
  return o.preserveCase ? matchCase(m[0], rep) : rep;
}

export function replaceMatch(text: string, m: RegExpMatchArray, o: ReplaceOptions): { text: string; end: number } {
  const start = m.index ?? 0;
  const rep = replacementFor(m, o);
  return { text: text.slice(0, start) + rep + text.slice(start + m[0].length), end: start + rep.length };
}

export function replaceAllMatches(text: string, matches: RegExpMatchArray[], o: ReplaceOptions): { text: string; count: number } {
  let out = "";
  let pos = 0;
  for (const m of matches) {
    const start = m.index ?? 0;
    out += text.slice(pos, start) + replacementFor(m, o);
    pos = start + m[0].length;
  }
  return { text: out + text.slice(pos), count: matches.length };
}
