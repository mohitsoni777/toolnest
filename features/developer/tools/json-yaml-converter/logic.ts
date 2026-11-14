import { errorSnippet, parseJson, precisionWarnings, repairJson, toValue } from "../../_shared/developer-p0w2-1/json-core";
import { byteLength } from "../../_shared/developer-p0w2-1/json-core";
import { countLinesOf, formatSize } from "../../_shared/developer-p0w2-1/text-utils";
import type { CodeIssue, CodeResult } from "../../_shared/developer-p0w2-1/types";

export type Direction = "auto" | "json-to-yaml" | "yaml-to-json";
export type Format = "json" | "yaml";

export interface ConvertOptions {
  direction: Direction;
  yamlIndent: number;
  /** 0 = minified, "tab" for tabs. */
  jsonIndent: number | "tab";
  sortKeys: boolean;
  /** -1 = never wrap long lines. */
  lineWidth: number;
}

export type ConvertResult = CodeResult & { detected?: Format };

function sortValue(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortValue);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(o).sort()) Object.defineProperty(out, k, { value: sortValue(o[k]), enumerable: true, writable: true, configurable: true });
    return out;
  }
  return v;
}

function nonFinite(v: unknown, path = "$", out: string[] = []): string[] {
  if (out.length >= 5) return out;
  if (typeof v === "number" && !Number.isFinite(v)) out.push(path);
  else if (Array.isArray(v)) v.forEach((x, i) => nonFinite(x, `${path}[${i}]`, out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) nonFinite(x, `${path}.${k}`, out);
  return out;
}

interface YamlErr {
  reason?: string;
  message?: string;
  mark?: { line: number; column: number };
}

function yamlError(input: string, e: unknown): ConvertResult {
  const y = e as YamlErr;
  const line = y.mark ? y.mark.line + 1 : undefined;
  const column = y.mark ? y.mark.column + 1 : undefined;
  const message = (y.reason ?? y.message ?? "Invalid YAML.").replace(/\s*\(\d+:\d+\)\s*$/, "").split("\n")[0];
  const hint = /tab/i.test(message) ? "YAML indents with spaces, not tabs." : /indent/i.test(message) ? "Check that sibling lines start in the same column." : undefined;
  return {
    output: "",
    outputLang: "json",
    error: { message: message.charAt(0).toUpperCase() + message.slice(1) + (message.endsWith(".") ? "" : "."), line, column, hint },
    snippet: line && column ? errorSnippet(input, line, column) : undefined,
  };
}

async function loadYaml(input: string): Promise<{ value: unknown; docs: number }> {
  const yaml = await import("js-yaml");
  const schema = yaml.CORE_SCHEMA.withTags(yaml.mergeTag);
  const docs = yaml.loadAll(input, { schema });
  if (docs.length === 0) return { value: null, docs: 0 };
  return { value: docs.length === 1 ? docs[0] : docs, docs: docs.length };
}

async function yamlToJson(input: string, o: ConvertOptions): Promise<ConvertResult> {
  let loaded: { value: unknown; docs: number };
  try {
    loaded = await loadYaml(input);
  } catch (e) {
    return { ...yamlError(input, e), detected: "yaml" };
  }
  const issues: CodeIssue[] = [];
  const value = o.sortKeys ? sortValue(loaded.value) : loaded.value;
  const bad = nonFinite(value);
  if (bad.length) issues.push({ severity: "warning", message: `JSON cannot hold NaN or Infinity, so the value at ${bad.join(", ")} became null.` });
  if (loaded.docs > 1) issues.push({ severity: "info", message: `The YAML has ${loaded.docs} documents (separated by ---), so the JSON is an array with one item per document.` });
  const text = JSON.stringify(value === undefined ? null : value, null, o.jsonIndent === 0 ? undefined : o.jsonIndent === "tab" ? "\t" : o.jsonIndent);
  return finish(input, text, "json", "yaml", issues);
}

async function jsonToYaml(input: string, o: ConvertOptions): Promise<ConvertResult> {
  const parsed = parseJson(input);
  if (!parsed.ok) {
    const e = parsed.error;
    const fixed = await repairJson(input);
    return {
      output: "",
      outputLang: "yaml",
      detected: "json",
      error: { message: e.message, line: e.line, column: e.column, hint: e.hint },
      snippet: errorSnippet(input, e.line, e.column),
      fix: fixed.ok ? { label: "Fix my JSON", text: fixed.text, note: "Repairs quotes, commas, comments and cut-off text. Check the result before you rely on it." } : undefined,
    };
  }
  const yaml = await import("js-yaml");
  const issues: CodeIssue[] = [];
  for (const w of precisionWarnings(parsed.root, input, 5)) {
    issues.push({ severity: "warning", message: `The number ${w.raw} is too precise for JavaScript and is converted as ${w.becomes}.`, line: w.line, column: w.column });
  }
  const value = o.sortKeys ? sortValue(toValue(parsed.root)) : toValue(parsed.root);
  const text = yaml.dump(value, { indent: o.yamlIndent, lineWidth: o.lineWidth, noRefs: true });
  return finish(input, text, "yaml", "json", issues);
}

function finish(input: string, text: string, to: Format, from: Format, issues: CodeIssue[]): ConvertResult {
  const output = to === "yaml" ? text.replace(/\n$/, "") : text;
  return {
    output,
    outputLang: to,
    filename: to === "yaml" ? "converted.yaml" : "converted.json",
    detected: from,
    issues,
    info: `Converted ${from.toUpperCase()} to ${to.toUpperCase()}.`,
    stats: [
      { label: "Input", value: `${from.toUpperCase()} · ${formatSize(byteLength(input))}` },
      { label: "Output", value: `${to.toUpperCase()} · ${formatSize(byteLength(output))}` },
      { label: "Output lines", value: countLinesOf(output).toLocaleString("en-US") },
    ],
  };
}

/** Decide whether text is JSON or YAML: strict JSON wins; JSON-looking text that is not valid JSON but is valid YAML is YAML. */
export async function detectFormat(input: string): Promise<Format> {
  if (parseJson(input).ok) return "json";
  const t = input.trimStart();
  if (t.startsWith("{") || t.startsWith("[")) {
    // Quoted keys or a trailing comma mean the author meant JSON, even though YAML would accept it.
    if (/"\s*:/.test(input) || /,\s*[}\]]/.test(input)) return "json";
    try {
      await loadYaml(input);
      return "yaml";
    } catch {
      return "json";
    }
  }
  return "yaml";
}

export async function convertJsonYaml(input: string, o: ConvertOptions): Promise<ConvertResult> {
  const from = o.direction === "json-to-yaml" ? "json" : o.direction === "yaml-to-json" ? "yaml" : await detectFormat(input);
  return from === "json" ? jsonToYaml(input, o) : yamlToJson(input, o);
}

export function optionsFromValues(v: Record<string, unknown>): ConvertOptions {
  const ji = v.jsonIndent === "tab" ? "tab" : Number(v.jsonIndent);
  return {
    direction: v.direction === "json-to-yaml" || v.direction === "yaml-to-json" ? v.direction : "auto",
    yamlIndent: Number(v.yamlIndent) === 4 ? 4 : 2,
    jsonIndent: ji === "tab" ? "tab" : Number.isFinite(ji) && ji >= 0 ? ji : 2,
    sortKeys: Boolean(v.sortKeys),
    lineWidth: v.lineWidth === "80" ? 80 : -1,
  };
}
