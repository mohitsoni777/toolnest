import { errorSnippet, lineCol } from "../../_shared/developer-p0w2-1/json-core";
import { byteLength } from "../../_shared/developer-p0w2-1/json-core";
import { countLinesOf, formatSize } from "../../_shared/developer-p0w2-1/text-utils";
import type { CodeIssue, CodeResult } from "../../_shared/developer-p0w2-1/types";

export interface XmlAttr {
  name: string;
  value: string;
  quote: '"' | "'";
}

export type XNode =
  | { type: "element"; name: string; attrs: XmlAttr[]; children: XNode[]; selfClosing: boolean; line: number }
  | { type: "text"; text: string }
  | { type: "comment" | "cdata" | "pi" | "doctype"; text: string };

type XElement = Extract<XNode, { type: "element" }>;

export interface XmlError {
  message: string;
  offset: number;
  line: number;
  column: number;
  hint?: string;
}

export type XmlParse = { ok: true; nodes: XNode[] } | { ok: false; error: XmlError };

class Fail extends Error {
  constructor(
    message: string,
    public offset: number,
    public hint?: string,
  ) {
    super(message);
  }
}

const NAME = /^[\p{L}_:][\p{L}\p{N}_:.\-·]*$/u;
const WS = /\s/;

function checkAmpersands(s: string, base: number): void {
  const re = /&/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (!/^&(?:#\d+|#x[0-9a-fA-F]+|[\p{L}_:][\p{L}\p{N}_:.\-]*);/u.test(s.slice(m.index, m.index + 40))) {
      throw new Fail('A lone "&" is not allowed in XML.', base + m.index, "Write &amp; for an ampersand, or complete the entity (for example &lt; or &#169;).");
    }
  }
}

export function parseXml(input: string): XmlParse {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const n = text.length;
  const root: XNode[] = [];
  const stack: { el: XElement; offset: number }[] = [];
  let rootSeen = false;
  let i = 0;
  const target = (): XNode[] => (stack.length ? stack[stack.length - 1].el.children : root);

  try {
    while (i < n) {
      if (text[i] !== "<") {
        const j = text.indexOf("<", i);
        const seg = text.slice(i, j < 0 ? n : j);
        if (stack.length === 0) {
          const k = seg.search(/\S/);
          if (k >= 0) throw new Fail("Text is not allowed outside the root element.", i + k, "Wrap everything in one root element, for example <root> … </root>.");
        } else {
          checkAmpersands(seg, i);
          target().push({ type: "text", text: seg });
        }
        i = j < 0 ? n : j;
        continue;
      }
      if (text.startsWith("<!--", i)) {
        const end = text.indexOf("-->", i + 4);
        if (end < 0) throw new Fail("This comment is never closed.", i, "End it with -->.");
        target().push({ type: "comment", text: text.slice(i, end + 3) });
        i = end + 3;
      } else if (text.startsWith("<![CDATA[", i)) {
        if (!stack.length) throw new Fail("CDATA sections are only allowed inside an element.", i);
        const end = text.indexOf("]]>", i + 9);
        if (end < 0) throw new Fail("This CDATA section is never closed.", i, "End it with ]]>.");
        target().push({ type: "cdata", text: text.slice(i, end + 3) });
        i = end + 3;
      } else if (text.startsWith("<?", i)) {
        const end = text.indexOf("?>", i + 2);
        if (end < 0) throw new Fail("This processing instruction is never closed.", i, "End it with ?>.");
        target().push({ type: "pi", text: text.slice(i, end + 2) });
        i = end + 2;
      } else if (/^<!doctype/i.test(text.slice(i, i + 9))) {
        if (stack.length || rootSeen) throw new Fail("A DOCTYPE must come before the root element.", i);
        let j = i + 9;
        let depth = 0;
        let quote = "";
        for (; j < n; j++) {
          const c = text[j];
          if (quote) {
            if (c === quote) quote = "";
          } else if (c === '"' || c === "'") quote = c;
          else if (c === "[") depth++;
          else if (c === "]") depth--;
          else if (c === ">" && depth <= 0) break;
        }
        if (j >= n) throw new Fail("This DOCTYPE is never closed.", i, "End it with >.");
        root.push({ type: "doctype", text: text.slice(i, j + 1) });
        i = j + 1;
      } else if (text.startsWith("</", i)) {
        const m = /^<\/([^\s>]*)\s*>/.exec(text.slice(i, i + 400));
        if (!m) throw new Fail("This closing tag is malformed.", i, "A closing tag looks like </name>.");
        if (!stack.length) throw new Fail(`Unexpected closing tag </${m[1]}>: there is no open element to close.`, i);
        const top = stack[stack.length - 1];
        if (top.el.name !== m[1]) {
          throw new Fail(`Expected </${top.el.name}> to close <${top.el.name}> (opened on line ${top.el.line}), but found </${m[1]}>.`, i, "Tags must be closed in the reverse order they were opened. XML is case-sensitive.");
        }
        stack.pop();
        i += m[0].length;
      } else {
        const tagStart = i;
        const m = /^<([^\s/>=<"']+)/.exec(text.slice(i, i + 400));
        if (!m) throw new Fail('A "<" must be followed by a tag name.', i, "Write &lt; for a literal less-than sign.");
        const name = m[1];
        if (!NAME.test(name)) throw new Fail(`"${name}" is not a valid element name.`, i + 1, "Names start with a letter, underscore or colon and contain no spaces or symbols.");
        let j = i + m[0].length;
        const attrs: XmlAttr[] = [];
        let selfClosing = false;
        for (;;) {
          const before = j;
          while (j < n && WS.test(text[j])) j++;
          const spaced = j > before;
          if (j >= n) throw new Fail(`The <${name}> tag is never closed: the ">" is missing.`, tagStart);
          if (text[j] === ">") {
            j++;
            break;
          }
          if (text.startsWith("/>", j)) {
            selfClosing = true;
            j += 2;
            break;
          }
          if (!spaced) throw new Fail("Attributes must be separated by a space.", j);
          const am = /^[^\s=/>"'<]+/.exec(text.slice(j, j + 400));
          if (!am) throw new Fail(`Unexpected "${text[j]}" inside the <${name}> tag.`, j);
          const aname = am[0];
          const nameAt = j;
          if (!NAME.test(aname)) throw new Fail(`"${aname}" is not a valid attribute name.`, nameAt);
          j += aname.length;
          while (j < n && WS.test(text[j])) j++;
          if (text[j] !== "=") throw new Fail(`The attribute "${aname}" has no value.`, nameAt, `XML needs a value for every attribute, for example ${aname}="${aname}".`);
          j++;
          while (j < n && WS.test(text[j])) j++;
          const q = text[j];
          if (q !== '"' && q !== "'") throw new Fail(`The value of "${aname}" must be in quotes.`, j, `Write ${aname}="…" with single or double quotes.`);
          const end = text.indexOf(q, j + 1);
          if (end < 0) throw new Fail(`The value of "${aname}" is never closed: the closing ${q} is missing.`, j);
          const value = text.slice(j + 1, end);
          const lt = value.indexOf("<");
          if (lt >= 0) throw new Fail('A "<" is not allowed inside an attribute value.', j + 1 + lt, "Write &lt; instead.");
          checkAmpersands(value, j + 1);
          if (attrs.some((a) => a.name === aname)) throw new Fail(`The attribute "${aname}" appears twice on <${name}>.`, nameAt);
          attrs.push({ name: aname, value, quote: q });
          j = end + 1;
        }
        const el: XElement = { type: "element", name, attrs, children: [], selfClosing, line: lineCol(text, tagStart).line };
        if (!stack.length) {
          if (rootSeen) throw new Fail("Only one root element is allowed.", tagStart, "Wrap the elements in a single parent element.");
          rootSeen = true;
        }
        target().push(el);
        if (!selfClosing) stack.push({ el, offset: tagStart });
        i = j;
      }
    }
    if (stack.length) {
      const top = stack[stack.length - 1];
      throw new Fail(`The <${top.el.name}> element opened on line ${top.el.line} is never closed.`, top.offset, `Add </${top.el.name}> where it should end.`);
    }
    if (!rootSeen) throw new Fail(text.trim() ? "There is no root element." : "There is nothing to format: the input is empty.", 0);
    return { ok: true, nodes: root };
  } catch (e) {
    if (e instanceof Fail) {
      const lc = lineCol(text, e.offset);
      return { ok: false, error: { message: e.message, offset: e.offset, line: lc.line, column: lc.column, hint: e.hint } };
    }
    throw e;
  }
}

export interface XmlPrintOptions {
  indent: number | "tab";
  /** Write elements without content as <a/>. */
  selfClose: boolean;
  /** Trim spaces around text that sits alone inside an element. */
  trimText: boolean;
  /** Put each attribute on its own line when the tag is longer than 100 characters. */
  wrapAttributes: boolean;
}

const WIDTH = 100;

function attrText(a: XmlAttr): string {
  return `${a.name}=${a.quote}${a.value}${a.quote}`;
}

function serializeInline(n: XNode): string {
  if (n.type !== "element") return n.type === "text" ? n.text : n.text;
  const open = `<${n.name}${n.attrs.map((a) => ` ${attrText(a)}`).join("")}`;
  if (n.selfClosing && n.children.length === 0) return `${open}/>`;
  return `${open}>${n.children.map(serializeInline).join("")}</${n.name}>`;
}

export function printXml(nodes: XNode[], o: XmlPrintOptions): string {
  const unit = o.indent === "tab" ? "\t" : " ".repeat(o.indent);
  const out: string[] = [];

  const tagLines = (el: XElement, pad: string, close: string): string[] => {
    const attrs = el.attrs.map(attrText);
    const single = `${pad}<${el.name}${attrs.map((a) => ` ${a}`).join("")}${close}`;
    if (!o.wrapAttributes || attrs.length < 2 || single.length <= WIDTH) return [single];
    const lines = [`${pad}<${el.name}`];
    attrs.forEach((a, k) => lines.push(`${pad}${unit}${a}${k === attrs.length - 1 ? close : ""}`));
    return lines;
  };

  const printNode = (n: XNode, depth: number): void => {
    const pad = unit.repeat(depth);
    if (n.type !== "element") {
      if (n.type === "text") {
        const t = n.text.trim();
        if (t) out.push(`${pad}${t}`);
      } else out.push(`${pad}${n.text}`);
      return;
    }
    const kids = n.children;
    if (kids.length === 0) {
      out.push(...tagLines(n, pad, n.selfClosing || o.selfClose ? "/>" : `></${n.name}>`));
      return;
    }
    const hasElement = kids.some((k) => k.type === "element");
    const hasOther = kids.some((k) => k.type === "comment" || k.type === "pi");
    const hasText = kids.some((k) => (k.type === "text" && k.text.trim() !== "") || k.type === "cdata");
    if (!hasElement && !hasOther) {
      let content = kids.map((k) => (k.type === "text" ? k.text : k.type === "cdata" ? k.text : "")).join("");
      if (o.trimText) content = content.trim();
      if (content === "") out.push(...tagLines(n, pad, n.selfClosing || o.selfClose ? "/>" : `></${n.name}>`));
      else {
        const lines = tagLines(n, pad, ">");
        lines[lines.length - 1] += `${content}</${n.name}>`;
        out.push(...lines);
      }
      return;
    }
    if (hasText) {
      const lines = tagLines(n, pad, ">");
      lines[lines.length - 1] += `${kids.map(serializeInline).join("")}</${n.name}>`;
      out.push(...lines);
      return;
    }
    out.push(...tagLines(n, pad, ">"));
    for (const k of kids) printNode(k, depth + 1);
    out.push(`${pad}</${n.name}>`);
  };

  for (const n of nodes) printNode(n, 0);
  return out.join("\n");
}

export interface XmlStats {
  elements: number;
  attributes: number;
  comments: number;
  depth: number;
  namespaces: string[];
}

export function xmlStats(nodes: XNode[]): XmlStats {
  const s: XmlStats = { elements: 0, attributes: 0, comments: 0, depth: 0, namespaces: [] };
  const ns = new Set<string>();
  const walk = (n: XNode, d: number) => {
    if (n.type === "comment") s.comments++;
    if (n.type !== "element") return;
    s.elements++;
    s.attributes += n.attrs.length;
    s.depth = Math.max(s.depth, d);
    for (const a of n.attrs) if (a.name === "xmlns" || a.name.startsWith("xmlns:")) ns.add(a.value);
    for (const k of n.children) walk(k, d + 1);
  };
  for (const n of nodes) walk(n, 1);
  s.namespaces = [...ns];
  return s;
}

export async function formatXml(input: string, o: XmlPrintOptions): Promise<CodeResult> {
  const parsed = parseXml(input);
  if (!parsed.ok) {
    const e = parsed.error;
    return { output: "", outputLang: "xml", error: { message: e.message, line: e.line, column: e.column, hint: e.hint }, snippet: errorSnippet(input.replace(/^﻿/, ""), e.line, e.column) };
  }
  const output = printXml(parsed.nodes, o);
  const issues: CodeIssue[] = [];
  try {
    const { XMLValidator } = await import("fast-xml-parser");
    const v = XMLValidator.validate(input);
    if (v !== true) issues.push({ severity: "warning", message: `Extra check (fast-xml-parser): ${v.err.msg}`, line: v.err.line, column: v.err.col });
  } catch {
    // the extra check is optional
  }
  const st = xmlStats(parsed.nodes);
  return {
    output,
    outputLang: "xml",
    issues,
    info: "Well-formed XML.",
    stats: [
      { label: "Elements", value: st.elements.toLocaleString("en-US") },
      { label: "Attributes", value: st.attributes.toLocaleString("en-US") },
      { label: "Max depth", value: String(st.depth) },
      { label: "Size", value: `${formatSize(byteLength(input))} → ${formatSize(byteLength(output))} · ${countLinesOf(output).toLocaleString("en-US")} lines` },
    ],
  };
}

export function xmlOptionsFromValues(v: Record<string, unknown>): XmlPrintOptions {
  const ind = v.indent === "tab" ? "tab" : Number(v.indent);
  return { indent: ind === "tab" ? "tab" : Number.isFinite(ind) && ind > 0 ? ind : 2, selfClose: Boolean(v.selfClose), trimText: v.trimText !== false, wrapAttributes: Boolean(v.wrapAttributes) };
}
