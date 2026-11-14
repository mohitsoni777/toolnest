/** Small syntax highlighters that turn text into per-line token lists. No dependencies. */

export type Lang = "json" | "xml" | "html" | "css" | "yaml" | "text";
/** k key/attribute/property, s string, n number, b keyword, p punctuation, t tag/selector, c comment, e entity/escape */
export type TokenClass = "k" | "s" | "n" | "b" | "p" | "t" | "c" | "e";
export interface Token {
  text: string;
  cls?: TokenClass;
}

type Push = (text: string, cls?: TokenClass) => void;

function jsonTokens(src: string, push: Push) {
  const re = /"(?:[^"\\\n]|\\.)*"?|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\btrue\b|\bfalse\b|\bnull\b|[{}[\],:]|\s+|[^\s{}[\],:"]+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const t = m[0];
    const c = t[0];
    if (c === '"') {
      const after = /^\s*:/.test(src.slice(re.lastIndex, re.lastIndex + 40) + (src.length - re.lastIndex > 40 ? "" : ""));
      push(t, after ? "k" : "s");
    } else if (/^-?\d/.test(t)) push(t, "n");
    else if (t === "true" || t === "false" || t === "null") push(t, "b");
    else if (/^[{}[\],:]$/.test(t)) push(t, "p");
    else push(t);
  }
}

function xmlTokens(src: string, push: Push) {
  let i = 0;
  const n = src.length;
  const text = (s: string) => {
    const re = /&(?:#\d+|#x[0-9a-fA-F]+|[\w.:-]+);/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(s))) {
      if (m.index > last) push(s.slice(last, m.index));
      push(m[0], "e");
      last = m.index + m[0].length;
    }
    if (last < s.length) push(s.slice(last));
  };
  while (i < n) {
    if (src[i] !== "<") {
      const j = src.indexOf("<", i);
      const end = j < 0 ? n : j;
      text(src.slice(i, end));
      i = end;
      continue;
    }
    if (src.startsWith("<!--", i)) {
      const j = src.indexOf("-->", i + 4);
      const end = j < 0 ? n : j + 3;
      push(src.slice(i, end), "c");
      i = end;
      continue;
    }
    if (src.startsWith("<![CDATA[", i)) {
      const j = src.indexOf("]]>", i);
      const end = j < 0 ? n : j + 3;
      push("<![CDATA[", "p");
      push(src.slice(i + 9, j < 0 ? n : j), "s");
      if (j >= 0) push("]]>", "p");
      i = end;
      continue;
    }
    if (src.startsWith("<?", i) || src.startsWith("<!", i)) {
      let end = i + 2;
      let depth = 0;
      let quote = "";
      for (; end < n; end++) {
        const ch = src[end];
        if (quote) {
          if (ch === quote) quote = "";
        } else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === "[") depth++;
        else if (ch === "]") depth--;
        else if (ch === ">" && depth <= 0) {
          end++;
          break;
        }
      }
      push(src.slice(i, end), "b");
      i = end;
      continue;
    }
    // tag
    const open = /^<\/?/.exec(src.slice(i, i + 2))![0];
    push(open, "p");
    i += open.length;
    const nm = /^[^\s/>]+/.exec(src.slice(i, i + 200));
    if (nm) {
      push(nm[0], "t");
      i += nm[0].length;
    }
    while (i < n && src[i] !== ">") {
      const ws = /^\s+/.exec(src.slice(i, i + 200));
      if (ws) {
        push(ws[0]);
        i += ws[0].length;
        continue;
      }
      if (src[i] === "/") {
        push("/", "p");
        i++;
        continue;
      }
      if (src[i] === "=") {
        push("=", "p");
        i++;
        continue;
      }
      if (src[i] === '"' || src[i] === "'") {
        const q = src[i];
        let j = src.indexOf(q, i + 1);
        j = j < 0 ? n : j + 1;
        push(src.slice(i, j), "s");
        i = j;
        continue;
      }
      if (src[i] === "<") break;
      const an = /^[^\s/>=<"']+/.exec(src.slice(i, i + 200));
      const a = an ? an[0] : src[i];
      push(a, "k");
      i += a.length;
    }
    if (src[i] === ">") {
      push(">", "p");
      i++;
    }
  }
}

function cssTokens(src: string, push: Push) {
  const re = /\/\*[\s\S]*?(?:\*\/|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|@[\w-]+|#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:%|[a-zA-Z]+)?|[{}();:,>+~]|\s+|[^\s{}();:,>+~"'/@#]+|[/#@]/g;
  let depth = 0;
  let inDecl = false; // after ':' inside a block until ';'
  let m: RegExpExecArray | null;
  const parens: number[] = [];
  while ((m = re.exec(src))) {
    const t = m[0];
    const c = t[0];
    if (t.startsWith("/*")) push(t, "c");
    else if (c === '"' || c === "'") push(t, "s");
    else if (c === "@") push(t, "b");
    else if (c === "{") {
      depth++;
      inDecl = false;
      push(t, "p");
    } else if (c === "}") {
      depth = Math.max(0, depth - 1);
      inDecl = false;
      push(t, "p");
    } else if (c === "(") {
      parens.push(1);
      push(t, "p");
    } else if (c === ")") {
      parens.pop();
      push(t, "p");
    } else if (c === ";") {
      inDecl = false;
      push(t, "p");
    } else if (c === ":") {
      if (depth > 0 && !inDecl && parens.length === 0) inDecl = true;
      push(t, "p");
    } else if (/^[,>+~]$/.test(t)) push(t, "p");
    else if (/^\s+$/.test(t)) push(t);
    else if (c === "#" && /^#[0-9a-fA-F]{3,8}$/.test(t) && inDecl) push(t, "n");
    else if (/^-?\d*\.?\d+(?:%|[a-zA-Z]+)?$/.test(t) && (inDecl || parens.length)) push(t, "n");
    else if (depth > 0 && !inDecl && parens.length === 0) push(t, "k");
    else if (depth === 0 || parens.length === 0 && !inDecl) push(t, "t");
    else push(t, /^[a-zA-Z-]+$/.test(t) && !t.startsWith("--") ? "b" : undefined);
  }
}

function yamlLine(line: string, push: Push) {
  const m = /^(\s*)((?:-\s+)*)(.*)$/.exec(line)!;
  if (m[1]) push(m[1]);
  if (m[2]) push(m[2], "p");
  const rest = m[3];
  if (!rest) return;
  if (rest.startsWith("#")) return push(rest, "c");
  if (rest === "---" || rest === "...") return push(rest, "p");
  const km = /^((?:"[^"]*"|'[^']*'|[^\s#:][^#:]*?))(\s*:)(\s|$)(.*)$/.exec(rest);
  if (km) {
    push(km[1], "k");
    push(km[2], "p");
    if (km[3]) push(km[3]);
    value(km[4]);
  } else value(rest);

  function value(v: string) {
    if (!v) return;
    const cm = /^(.*?)(\s+#.*)$/.exec(v);
    const body = cm ? cm[1] : v;
    const t = body.trim();
    const lead = body.slice(0, body.length - body.trimStart().length);
    if (lead) push(lead);
    if (/^["']/.test(t)) push(t, "s");
    else if (/^[&*!]/.test(t)) push(t, "e");
    else if (/^(true|false|null|~|yes|no|on|off)$/i.test(t)) push(t, "b");
    else if (/^[-+]?(\d[\d_]*\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) || /^0x[0-9a-f]+$/i.test(t)) push(t, "n");
    else if (/^[|>][-+0-9]*$/.test(t)) push(t, "p");
    else if (/^[[{]/.test(t)) push(t, "p");
    else push(t);
    const trail = body.slice(body.trimEnd().length);
    if (trail && t) push(trail);
    if (cm) push(cm[2], "c");
  }
}

/** Highlight `text` and return one token array per line (split on \n). */
export function highlightLines(text: string, lang: Lang): Token[][] {
  const lines: Token[][] = [[]];
  const push: Push = (t, cls) => {
    if (!t) return;
    const parts = t.split("\n");
    parts.forEach((p, idx) => {
      if (idx > 0) lines.push([]);
      if (p) lines[lines.length - 1].push({ text: p, cls });
    });
  };
  if (lang === "json") jsonTokens(text, push);
  else if (lang === "xml" || lang === "html") xmlTokens(text, push);
  else if (lang === "css") cssTokens(text, push);
  else if (lang === "yaml") {
    text.split("\n").forEach((l, idx) => {
      if (idx > 0) lines.push([]);
      const cur: Token[] = [];
      yamlLine(l, (t, cls) => t && cur.push({ text: t, cls }));
      lines[lines.length - 1].push(...cur);
    });
  } else push(text);
  return lines;
}

/** Indentation-based fold ranges: start line index -> last hidden line index. */
export function computeFolds(lines: string[], tabSize = 2): Map<number, number> {
  const folds = new Map<number, number>();
  const indent = (s: string): number => {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === " ") n++;
      else if (s[i] === "\t") n += tabSize;
      else break;
    }
    return n;
  };
  const info = lines.map((l) => (l.trim() === "" ? -1 : indent(l)));
  const stack: { line: number; ind: number }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const ind = info[i];
    if (ind < 0) continue;
    while (stack.length && stack[stack.length - 1].ind >= ind) {
      const top = stack.pop()!;
      let last = i - 1;
      while (last > top.line && info[last] < 0) last--;
      // when the closing line (same indent) follows, it stays visible: hide up to the line before it
      if (last > top.line) folds.set(top.line, last);
    }
    stack.push({ line: i, ind });
  }
  let end = lines.length - 1;
  while (end >= 0 && info[end] < 0) end--;
  while (stack.length) {
    const top = stack.pop()!;
    if (end > top.line) folds.set(top.line, end);
  }
  return folds;
}
