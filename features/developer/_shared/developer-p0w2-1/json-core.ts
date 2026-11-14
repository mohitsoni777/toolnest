/**
 * JSON parsing and printing that keeps the text exactly as written:
 * number literals (big integers, 1.0, 1e5), string escapes and key order
 * survive formatting. Errors carry line, column and a plain-English hint.
 */

export type JNode =
  | { kind: "object"; start: number; end: number; members: JMember[] }
  | { kind: "array"; start: number; end: number; items: JNode[] }
  | { kind: "string"; start: number; end: number; raw: string; value: string }
  | { kind: "number"; start: number; end: number; raw: string }
  | { kind: "literal"; start: number; end: number; raw: "true" | "false" | "null" };

export interface JMember {
  key: string;
  rawKey: string;
  keyStart: number;
  value: JNode;
}

export interface JsonError {
  message: string;
  offset: number;
  line: number;
  column: number;
  hint?: string;
}

export interface DuplicateKey {
  key: string;
  path: string;
  line: number;
  column: number;
}

export type ParseResult =
  | { ok: true; root: JNode; duplicates: DuplicateKey[] }
  | { ok: false; error: JsonError };

export function lineCol(text: string, offset: number): { line: number; column: number } {
  let line = 1;
  let last = -1;
  const end = Math.min(offset, text.length);
  for (let i = 0; i < end; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      last = i;
    }
  }
  return { line, column: end - last };
}

class Fail extends Error {
  constructor(
    message: string,
    public offset: number,
    public hint?: string,
  ) {
    super(message);
  }
}

const MAX_DEPTH = 3000;
const WS = new Set([32, 9, 10, 13]);
const ESC = new Set(['"', "\\", "/", "b", "f", "n", "r", "t"]);

export function pathKey(parent: string, key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`;
}

export function parseJson(text: string): ParseResult {
  const duplicates: DuplicateKey[] = [];
  let i = 0;
  if (text.charCodeAt(0) === 0xfeff) i = 1;

  const skip = () => {
    for (;;) {
      while (i < text.length && WS.has(text.charCodeAt(i))) i++;
      if (text[i] === "/" && (text[i + 1] === "/" || text[i + 1] === "*")) {
        throw new Fail("Comments are not allowed in JSON.", i, 'Remove the comment, or use "Fix my JSON" to strip it automatically.');
      }
      return;
    }
  };

  const describe = (): string => {
    const c = text[i];
    if (c === undefined) return "end of input";
    if (c === "'") return "a single quote";
    if (c === '"') return "a double quote";
    if (c === "\n") return "a line break";
    return `"${c}"`;
  };

  const parseString = (): { raw: string; value: string } => {
    const start = i;
    i++;
    for (;;) {
      if (i >= text.length) throw new Fail("Unterminated string: the closing double quote is missing.", start, "Add a closing \" at the end of the string.");
      const c = text.charCodeAt(i);
      if (c === 34) {
        i++;
        break;
      }
      if (c === 92) {
        const n = text[i + 1];
        if (n === "u") {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) throw new Fail("Invalid \\u escape: it needs exactly four hex digits.", i, "Write unicode escapes like \\u00e9.");
          i += 6;
        } else if (n !== undefined && ESC.has(n)) {
          i += 2;
        } else {
          throw new Fail(`Invalid escape sequence "\\${n ?? ""}" in string.`, i, 'Only \\" \\\\ \\/ \\b \\f \\n \\r \\t and \\uXXXX are allowed. Write a literal backslash as \\\\.');
        }
        continue;
      }
      if (c < 32) {
        throw new Fail(c === 10 ? "Strings cannot contain a raw line break." : "Strings cannot contain raw control characters.", i, "Write line breaks inside strings as \\n.");
      }
      i++;
    }
    const raw = text.slice(start, i);
    return { raw, value: JSON.parse(raw) as string };
  };

  const parseNumber = (): JNode => {
    const start = i;
    if (text[i] === "-") i++;
    if (text[i] === "0") {
      i++;
      if (text[i] >= "0" && text[i] <= "9") throw new Fail("Numbers cannot have leading zeros.", start, "Write 7 instead of 07.");
    } else if (text[i] >= "1" && text[i] <= "9") {
      while (text[i] >= "0" && text[i] <= "9") i++;
    } else {
      throw new Fail(`Invalid number: expected a digit but found ${describe()}.`, i);
    }
    if (text[i] === ".") {
      i++;
      if (!(text[i] >= "0" && text[i] <= "9")) throw new Fail("Invalid number: a digit is required after the decimal point.", i - 1, "Write 5.0 instead of 5.");
      while (text[i] >= "0" && text[i] <= "9") i++;
    }
    if (text[i] === "e" || text[i] === "E") {
      i++;
      if (text[i] === "+" || text[i] === "-") i++;
      if (!(text[i] >= "0" && text[i] <= "9")) throw new Fail("Invalid number: the exponent needs digits.", i - 1);
      while (text[i] >= "0" && text[i] <= "9") i++;
    }
    return { kind: "number", start, end: i, raw: text.slice(start, i) };
  };

  const parseValue = (depth: number, path: string): JNode => {
    if (depth > MAX_DEPTH) throw new Fail("This JSON is nested too deeply to process.", i);
    skip();
    const start = i;
    const c = text[i];
    if (c === undefined) throw new Fail("Unexpected end of input: a value is missing.", i, "A closing } or ] may be missing, or the text was cut off.");
    if (c === "{") return parseObject(depth, path);
    if (c === "[") return parseArray(depth, path);
    if (c === '"') {
      const s = parseString();
      return { kind: "string", start, end: i, raw: s.raw, value: s.value };
    }
    if (c === "-" || (c >= "0" && c <= "9")) return parseNumber();
    for (const lit of ["true", "false", "null"] as const) {
      if (text.startsWith(lit, i) && !/[\w$]/.test(text[i + lit.length] ?? "")) {
        i += lit.length;
        return { kind: "literal", start, end: i, raw: lit };
      }
    }
    if (c === "'") throw new Fail("Strings must use double quotes, not single quotes.", i, 'Replace the single quotes with double quotes ("), or use "Fix my JSON".');
    if (c === "}" || c === "]") throw new Fail(`Unexpected ${describe()}: a value is missing before it.`, i, "Check for a trailing comma or an empty value.");
    if (c === ",") throw new Fail('Unexpected ",": a value is missing before it.', i, "Remove the extra comma or add the missing value.");
    if (c === ":") throw new Fail('Unexpected ":": there is no property name before it.', i);
    if (c === "+" || c === ".") throw new Fail(`Invalid number: JSON numbers cannot start with "${c}".`, i, c === "." ? "Write 0.5 instead of .5." : "Remove the leading +.");
    const word = /^[A-Za-z_$][\w$]*/.exec(text.slice(i, i + 40));
    if (word) {
      const w = word[0];
      const note =
        w === "undefined" || w === "NaN" || w === "Infinity"
          ? `${w} is not valid JSON. Use null or a number instead.`
          : w === "True" || w === "False" || w === "None"
            ? "JSON uses lowercase true, false and null."
            : "Strings must be wrapped in double quotes.";
      throw new Fail(`Unexpected token "${w}".`, i, note);
    }
    throw new Fail(`Unexpected character ${describe()}.`, i, "Values must be strings, numbers, true, false, null, objects or arrays.");
  };

  const parseObject = (depth: number, path: string): JNode => {
    const start = i;
    i++;
    const members: JMember[] = [];
    const seen = new Set<string>();
    skip();
    if (text[i] === "}") {
      i++;
      return { kind: "object", start, end: i, members };
    }
    for (;;) {
      skip();
      const c = text[i];
      if (c === undefined) throw new Fail("Unexpected end of input inside an object: the closing } is missing.", start, "Add the missing } .");
      if (c === "}") throw new Fail('Trailing comma: "}" cannot follow a comma.', i - 1 < 0 ? 0 : lastComma(i), "Remove the comma before the closing brace.");
      if (c !== '"') {
        if (c === "'") throw new Fail("Property names must use double quotes, not single quotes.", i, 'Replace the single quotes with double quotes ("), or use "Fix my JSON".');
        if (/[A-Za-z_$0-9]/.test(c)) throw new Fail("Property names must be wrapped in double quotes.", i, `Write "${/^[\w$]+/.exec(text.slice(i))?.[0] ?? c}" instead.`);
        throw new Fail(`Expected a property name in double quotes but found ${describe()}.`, i);
      }
      const keyStart = i;
      const k = parseString();
      skip();
      if (text[i] !== ":") {
        throw new Fail(`Expected ":" after the property name but found ${describe()}.`, i, text[i] === undefined ? undefined : "Every property needs a colon between name and value.");
      }
      i++;
      const childPath = pathKey(path, k.value);
      const value = parseValue(depth + 1, childPath);
      if (seen.has(k.value)) {
        const lc = lineCol(text, keyStart);
        duplicates.push({ key: k.value, path: childPath, line: lc.line, column: lc.column });
      }
      seen.add(k.value);
      members.push({ key: k.value, rawKey: k.raw, keyStart, value });
      skip();
      if (text[i] === ",") {
        i++;
        continue;
      }
      if (text[i] === "}") {
        i++;
        return { kind: "object", start, end: i, members };
      }
      if (text[i] === undefined) throw new Fail("Unexpected end of input inside an object: the closing } is missing.", start, "Add the missing } .");
      throw new Fail(`Expected "," or "}" after the value but found ${describe()}.`, i, "Separate properties with commas.");
    }
  };

  const lastComma = (from: number): number => {
    let j = from - 1;
    while (j > 0 && text[j] !== ",") j--;
    return j;
  };

  const parseArray = (depth: number, path: string): JNode => {
    const start = i;
    i++;
    const items: JNode[] = [];
    skip();
    if (text[i] === "]") {
      i++;
      return { kind: "array", start, end: i, items };
    }
    for (;;) {
      skip();
      if (text[i] === "]" && items.length > 0) throw new Fail('Trailing comma: "]" cannot follow a comma.', lastComma(i), "Remove the comma before the closing bracket.");
      items.push(parseValue(depth + 1, `${path}[${items.length}]`));
      skip();
      if (text[i] === ",") {
        i++;
        continue;
      }
      if (text[i] === "]") {
        i++;
        return { kind: "array", start, end: i, items };
      }
      if (text[i] === undefined) throw new Fail("Unexpected end of input inside an array: the closing ] is missing.", start, "Add the missing ] .");
      throw new Fail(`Expected "," or "]" after the value but found ${describe()}.`, i, "Separate array items with commas.");
    }
  };

  try {
    skip();
    if (i >= text.length) throw new Fail("There is nothing to parse: the input is empty.", 0);
    const root = parseValue(0, "$");
    skip();
    if (i < text.length) throw new Fail(`Unexpected ${describe()} after the end of the JSON value.`, i, "A JSON document holds one value. Wrap several values in an array [ ] or remove the extra text.");
    return { ok: true, root, duplicates };
  } catch (e) {
    if (e instanceof Fail) {
      const lc = lineCol(text, e.offset);
      return { ok: false, error: { message: e.message, offset: e.offset, line: lc.line, column: lc.column, hint: e.hint } };
    }
    if (e instanceof RangeError) {
      const lc = lineCol(text, i);
      return { ok: false, error: { message: "This JSON is nested too deeply to process.", offset: i, line: lc.line, column: lc.column } };
    }
    throw e;
  }
}

export interface PrintOptions {
  /** Spaces per level, or "tab". 0 produces minified output. */
  indent: number | "tab";
  sortKeys?: boolean;
  /** Keep arrays/objects that only hold primitives on one line when they fit in this many columns. 0 = off. */
  compactWidth?: number;
  /** Write non-ASCII characters as \uXXXX. */
  asciiOnly?: boolean;
  /** Show \uXXXX escapes as the characters they stand for. */
  decodeUnicode?: boolean;
}

function escapeNonAscii(s: string): string {
  return s.replace(/[^\x20-\x7e]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
}

function stringText(raw: string, value: string, o: PrintOptions): string {
  if (o.asciiOnly) return escapeNonAscii(o.decodeUnicode || raw.includes("\\u") ? JSON.stringify(value) : raw);
  if (o.decodeUnicode && raw.includes("\\u")) return JSON.stringify(value);
  return raw;
}

function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function printJson(root: JNode, o: PrintOptions): string {
  const minified = o.indent === 0;
  const unit = o.indent === "tab" ? "\t" : " ".repeat(Math.max(0, o.indent));
  const width = o.compactWidth ?? 0;

  const inlineText = (n: JNode): string => {
    switch (n.kind) {
      case "string":
        return stringText(n.raw, n.value, o);
      case "number":
      case "literal":
        return n.raw;
      case "array":
        return n.items.length ? `[${n.items.map(inlineText).join(", ")}]` : "[]";
      case "object": {
        if (!n.members.length) return "{}";
        const ms = o.sortKeys ? [...n.members].sort((a, b) => cmp(a.key, b.key)) : n.members;
        return `{${ms.map((m) => `${stringText(m.rawKey, m.key, o)}: ${inlineText(m.value)}`).join(", ")}}`;
      }
    }
  };
  const isLeafCollection = (n: JNode) =>
    (n.kind === "array" && n.items.every((x) => x.kind !== "array" && x.kind !== "object")) ||
    (n.kind === "object" && n.members.every((m) => m.value.kind !== "array" && m.value.kind !== "object"));

  const out: string[] = [];
  const go = (n: JNode, level: number, prefixLen: number) => {
    switch (n.kind) {
      case "string":
        out.push(stringText(n.raw, n.value, o));
        return;
      case "number":
      case "literal":
        out.push(n.raw);
        return;
      case "array": {
        if (!n.items.length) return void out.push("[]");
        if (minified) {
          out.push("[");
          n.items.forEach((x, k) => {
            if (k) out.push(",");
            go(x, level + 1, 0);
          });
          out.push("]");
          return;
        }
        if (width > 0 && isLeafCollection(n)) {
          const t = inlineText(n);
          if (unit.length * level + prefixLen + t.length <= width) return void out.push(t);
        }
        const pad = unit.repeat(level + 1);
        out.push("[\n");
        n.items.forEach((x, k) => {
          out.push(pad);
          go(x, level + 1, 0);
          out.push(k < n.items.length - 1 ? ",\n" : "\n");
        });
        out.push(unit.repeat(level) + "]");
        return;
      }
      case "object": {
        if (!n.members.length) return void out.push("{}");
        const ms = o.sortKeys ? [...n.members].sort((a, b) => cmp(a.key, b.key)) : n.members;
        if (minified) {
          out.push("{");
          ms.forEach((m, k) => {
            if (k) out.push(",");
            out.push(stringText(m.rawKey, m.key, o), ":");
            go(m.value, level + 1, 0);
          });
          out.push("}");
          return;
        }
        if (width > 0 && isLeafCollection(n)) {
          const t = inlineText(n);
          if (unit.length * level + prefixLen + t.length <= width) return void out.push(t);
        }
        const pad = unit.repeat(level + 1);
        out.push("{\n");
        ms.forEach((m, k) => {
          const key = stringText(m.rawKey, m.key, o);
          out.push(pad, key, ": ");
          go(m.value, level + 1, key.length + 2 + 1);
          out.push(k < ms.length - 1 ? ",\n" : "\n");
        });
        out.push(unit.repeat(level) + "}");
        return;
      }
    }
  };
  go(root, 0, 0);
  return out.join("");
}

export interface JsonStats {
  depth: number;
  objects: number;
  arrays: number;
  strings: number;
  numbers: number;
  booleans: number;
  nulls: number;
  keys: number;
}

export function jsonStats(root: JNode): JsonStats {
  const s: JsonStats = { depth: 1, objects: 0, arrays: 0, strings: 0, numbers: 0, booleans: 0, nulls: 0, keys: 0 };
  const stack: { n: JNode; d: number }[] = [{ n: root, d: 1 }];
  while (stack.length) {
    const { n, d } = stack.pop()!;
    if (d > s.depth) s.depth = d;
    switch (n.kind) {
      case "object":
        s.objects++;
        s.keys += n.members.length;
        for (const m of n.members) stack.push({ n: m.value, d: d + 1 });
        break;
      case "array":
        s.arrays++;
        for (const x of n.items) stack.push({ n: x, d: d + 1 });
        break;
      case "string":
        s.strings++;
        break;
      case "number":
        s.numbers++;
        break;
      case "literal":
        if (n.raw === "null") s.nulls++;
        else s.booleans++;
    }
  }
  return s;
}

export interface PrecisionWarning {
  raw: string;
  line: number;
  column: number;
  becomes: string;
}

/** Numbers that JavaScript (and most JSON libraries using doubles) cannot hold exactly. */
export function precisionWarnings(root: JNode, text: string, limit = 20): PrecisionWarning[] {
  const found: PrecisionWarning[] = [];
  const stack: JNode[] = [root];
  while (stack.length && found.length < limit) {
    const n = stack.pop()!;
    if (n.kind === "number") {
      const v = Number(n.raw);
      const digits = n.raw.replace(/^-/, "").replace(/[eE].*$/, "").replace(".", "").replace(/^0+/, "");
      const risky = !Number.isFinite(v) || (digits.length > 15 && !/[eE.]/.test(n.raw) && !Number.isSafeInteger(v)) || digits.replace(/0+$/, "").length > 17;
      if (risky) {
        const lc = lineCol(text, n.start);
        found.push({ raw: n.raw, line: lc.line, column: lc.column, becomes: Number.isFinite(v) ? String(v) : "Infinity" });
      }
    } else if (n.kind === "array") {
      for (let k = n.items.length - 1; k >= 0; k--) stack.push(n.items[k]);
    } else if (n.kind === "object") {
      for (let k = n.members.length - 1; k >= 0; k--) stack.push(n.members[k].value);
    }
  }
  return found.sort((a, b) => a.line - b.line || a.column - b.column);
}

/** Convert to plain JavaScript values (numbers become doubles). */
export function toValue(n: JNode): unknown {
  switch (n.kind) {
    case "string":
      return n.value;
    case "number":
      return Number(n.raw);
    case "literal":
      return n.raw === "null" ? null : n.raw === "true";
    case "array":
      return n.items.map(toValue);
    case "object": {
      const o: Record<string, unknown> = {};
      for (const m of n.members) Object.defineProperty(o, m.key, { value: toValue(m.value), enumerable: true, writable: true, configurable: true });
      return o;
    }
  }
}

export function byteLength(text: string): number {
  let n = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff) {
      n += 4;
      i++;
    } else n += 3;
  }
  return n;
}

export type RepairResult = { ok: true; text: string; method: "jsonrepair" | "json5" } | { ok: false; message: string };

/** "Fix my JSON": loads jsonrepair (then json5) on demand. */
export async function repairJson(text: string): Promise<RepairResult> {
  try {
    const { jsonrepair } = await import("jsonrepair");
    const fixed = jsonrepair(text);
    if (parseJson(fixed).ok) return { ok: true, text: fixed, method: "jsonrepair" };
  } catch {
    // fall through to JSON5
  }
  try {
    const JSON5 = (await import("json5")).default;
    const value = JSON5.parse(text);
    const fixed = JSON.stringify(value, null, 2);
    if (fixed !== undefined && parseJson(fixed).ok) return { ok: true, text: fixed, method: "json5" };
  } catch {
    // no luck
  }
  return { ok: false, message: "This text is too damaged to repair automatically." };
}

/** Short excerpt of the offending line with a caret under the column. */
export function errorSnippet(text: string, line: number, column: number): string {
  const lines = text.split("\n");
  const src = (lines[line - 1] ?? "").replace(/\r$/, "");
  const start = Math.max(0, column - 40);
  const shown = src.slice(start, start + 80);
  const caret = " ".repeat(Math.max(0, column - 1 - start)) + "^";
  const label = `${line} | `;
  return `${label}${shown}\n${" ".repeat(label.length)}${caret}`;
}
