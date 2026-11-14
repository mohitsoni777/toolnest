import { byteLength, errorSnippet, lineCol } from "../../_shared/developer-p0w2-1/json-core";
import { countLinesOf, formatSize } from "../../_shared/developer-p0w2-1/text-utils";
import type { CodeIssue, CodeResult } from "../../_shared/developer-p0w2-1/types";

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const RAW = new Set(["script", "style", "textarea", "title"]);
const OPTIONAL_END = new Set(["p", "li", "dt", "dd", "tr", "td", "th", "thead", "tbody", "tfoot", "colgroup", "option", "optgroup", "html", "head", "body", "rb", "rt", "rtc", "rp"]);
const OBSOLETE = new Set(["font", "center", "marquee", "blink", "frame", "frameset", "big", "strike", "tt", "acronym", "applet", "basefont", "dir", "isindex"]);

export interface HtmlCheck {
  issues: CodeIssue[];
  elements: number;
}

/** A light structural check of HTML source: unclosed or unexpected tags, duplicate attributes and ids, missing alt text. */
export function checkHtml(text: string): HtmlCheck {
  const issues: CodeIssue[] = [];
  const n = text.length;
  const stack: { name: string; offset: number }[] = [];
  const ids = new Map<string, number>();
  let elements = 0;
  let i = 0;
  const add = (severity: "error" | "warning" | "info", offset: number, message: string, hint?: string) => {
    if (issues.length < 200) {
      const lc = lineCol(text, offset);
      issues.push({ severity, message, line: lc.line, column: lc.column, hint });
    }
  };

  while (i < n) {
    if (text[i] !== "<") {
      const j = text.indexOf("<", i);
      i = j < 0 ? n : j;
      continue;
    }
    if (text.startsWith("<!--", i)) {
      const end = text.indexOf("-->", i + 4);
      if (end < 0) {
        add("error", i, "This comment is never closed.", "End it with -->.");
        break;
      }
      i = end + 3;
      continue;
    }
    if (text[i + 1] === "!" || text[i + 1] === "?") {
      const end = text.indexOf(">", i);
      i = end < 0 ? n : end + 1;
      continue;
    }
    if (text[i + 1] === "/") {
      const m = /^<\/([A-Za-z][^\s>/]*)\s*>/.exec(text.slice(i, i + 200));
      if (!m) {
        i += 2;
        continue;
      }
      const name = m[1].toLowerCase();
      const at = stack.map((s) => s.name).lastIndexOf(name);
      if (VOID.has(name)) add("warning", i, `<${name}> is a void element and has no closing tag.`, `Remove </${name}>.`);
      else if (at < 0) add("error", i, `Unexpected closing tag </${name}>: there is no open <${name}> to close.`);
      else {
        while (stack.length - 1 > at) {
          const open = stack.pop()!;
          if (!OPTIONAL_END.has(open.name)) add("error", open.offset, `<${open.name}> is not closed before </${name}>.`, `Add </${open.name}> where it should end.`);
        }
        stack.pop();
      }
      i += m[0].length;
      continue;
    }
    const tm = /^<([A-Za-z][^\s/>]*)/.exec(text.slice(i, i + 200));
    if (!tm) {
      i++;
      continue;
    }
    const tagStart = i;
    const name = tm[1].toLowerCase();
    elements++;
    let j = i + tm[0].length;
    const attrs = new Map<string, string>();
    let closed = false;
    while (j < n) {
      while (j < n && /\s/.test(text[j])) j++;
      if (text[j] === ">") {
        j++;
        closed = true;
        break;
      }
      if (text.startsWith("/>", j)) {
        j += 2;
        closed = true;
        break;
      }
      const am = /^[^\s=/>]+/.exec(text.slice(j, j + 300));
      if (!am) {
        j++;
        continue;
      }
      const aname = am[0].toLowerCase();
      const aStart = j;
      j += am[0].length;
      let k = j;
      while (k < n && /\s/.test(text[k])) k++;
      let value = "";
      if (text[k] === "=") {
        k++;
        while (k < n && /\s/.test(text[k])) k++;
        const q = text[k];
        if (q === '"' || q === "'") {
          const end = text.indexOf(q, k + 1);
          if (end < 0) {
            add("error", k, `The value of "${aname}" is never closed: the closing ${q} is missing.`);
            j = n;
            break;
          }
          value = text.slice(k + 1, end);
          j = end + 1;
        } else {
          const um = /^[^\s>]+/.exec(text.slice(k, k + 300));
          value = um ? um[0] : "";
          j = k + value.length;
        }
      }
      if (attrs.has(aname)) add("error", aStart, `The attribute "${aname}" appears twice on <${name}>. Browsers ignore the second one.`);
      else attrs.set(aname, value);
    }
    if (!closed) {
      add("error", tagStart, `The <${name}> tag is never closed: the ">" is missing.`);
      break;
    }
    const id = attrs.get("id");
    if (id) {
      if (ids.has(id)) add("warning", tagStart, `The id "${id}" is used more than once (first on line ${lineCol(text, ids.get(id)!).line}). Ids must be unique.`);
      else ids.set(id, tagStart);
    }
    if (name === "img" && !attrs.has("alt")) add("warning", tagStart, "This <img> has no alt attribute.", 'Add alt="description", or alt="" for decorative images.');
    if (OBSOLETE.has(name)) add("warning", tagStart, `<${name}> is obsolete in HTML5.`, "Use CSS for presentation instead.");
    const selfClosing = text[j - 2] === "/" && text[j - 1] === ">";
    if (!VOID.has(name) && !selfClosing) {
      stack.push({ name, offset: tagStart });
      if (RAW.has(name)) {
        const re = new RegExp(`</${name}\\s*>`, "i");
        const m = re.exec(text.slice(j));
        if (!m) {
          add("error", tagStart, `<${name}> is never closed.`, `Add </${name}>.`);
          stack.pop();
          i = n;
          continue;
        }
        j += m.index;
      }
    }
    i = j;
  }
  for (const open of stack) if (!OPTIONAL_END.has(open.name)) add("error", open.offset, `<${open.name}> is never closed.`, `Add </${open.name}>.`);
  if (/<html[\s>]/i.test(text) && !/<!doctype/i.test(text)) add("info", 0, "There is no <!DOCTYPE html> at the top, so browsers use quirks mode.", "Add <!DOCTYPE html> as the first line.");
  issues.sort((a, b) => (a.line ?? 0) - (b.line ?? 0) || (a.column ?? 0) - (b.column ?? 0));
  return { issues, elements };
}

export interface HtmlFormatOptions {
  indent: number | "tab";
  printWidth: number;
  whitespace: "css" | "strict" | "ignore";
  embedded: boolean;
  attributePerLine: boolean;
  bracketSameLine: boolean;
}

export function htmlOptionsFromValues(v: Record<string, unknown>): HtmlFormatOptions {
  const ind = v.indent === "tab" ? "tab" : Number(v.indent);
  const pw = Number(v.printWidth);
  return {
    indent: ind === "tab" ? "tab" : Number.isFinite(ind) && ind > 0 ? ind : 2,
    printWidth: Number.isFinite(pw) && pw >= 40 ? pw : 100,
    whitespace: v.whitespace === "strict" || v.whitespace === "ignore" ? v.whitespace : "css",
    embedded: v.embedded !== false,
    attributePerLine: Boolean(v.attributePerLine),
    bracketSameLine: Boolean(v.bracketSameLine),
  };
}

interface PrettierError {
  message?: string;
  loc?: { start?: { line: number; column: number } };
}

export function cleanPrettierMessage(m: string): string {
  return m
    .split("\n")[0]
    .replace(/\s*\(\d+:\d+\)\s*$/, "")
    .replace(/\s*For more info see https?:\/\/\S+/, "")
    .replace(/^CssSyntaxError:\s*/, "")
    .trim();
}

export async function formatHtml(input: string, o: HtmlFormatOptions): Promise<CodeResult> {
  const check = checkHtml(input);
  let output: string;
  try {
    const [prettier, html, postcss, babel, estree] = await Promise.all([
      import("prettier/standalone"),
      import("prettier/plugins/html"),
      import("prettier/plugins/postcss"),
      import("prettier/plugins/babel"),
      import("prettier/plugins/estree"),
    ]);
    output = await prettier.format(input, {
      parser: "html",
      plugins: [html, postcss, babel, estree],
      tabWidth: o.indent === "tab" ? 2 : o.indent,
      useTabs: o.indent === "tab",
      printWidth: o.printWidth,
      htmlWhitespaceSensitivity: o.whitespace,
      embeddedLanguageFormatting: o.embedded ? "auto" : "off",
      singleAttributePerLine: o.attributePerLine,
      bracketSameLine: o.bracketSameLine,
    });
  } catch (e) {
    const pe = e as PrettierError;
    const line = pe.loc?.start?.line;
    const column = pe.loc?.start ? pe.loc.start.column : undefined;
    const message = cleanPrettierMessage(pe.message ?? "This HTML could not be formatted.");
    return {
      output: "",
      outputLang: "html",
      error: { message: message.endsWith(".") ? message : `${message}.`, line, column },
      snippet: line && column ? errorSnippet(input, line, column) : undefined,
      issues: check.issues.filter((i) => !(i.severity === "error" && i.line === line)),
    };
  }
  output = output.replace(/\n+$/, "");
  const errors = check.issues.filter((i) => i.severity === "error").length;
  return {
    output,
    outputLang: "html",
    issues: check.issues,
    info: errors ? undefined : "No unclosed or unexpected tags found.",
    stats: [
      { label: "Elements", value: check.elements.toLocaleString("en-US") },
      { label: "Problems found", value: String(check.issues.filter((i) => i.severity !== "info").length) },
      { label: "Lines", value: countLinesOf(output).toLocaleString("en-US") },
      { label: "Size", value: `${formatSize(byteLength(input))} → ${formatSize(byteLength(output))}` },
    ],
  };
}
