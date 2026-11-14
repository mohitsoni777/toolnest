import { byteLength, errorSnippet, jsonStats, parseJson, precisionWarnings, printJson, repairJson, type JNode, type PrintOptions } from "./json-core";
import type { CodeIssue, CodeResult } from "./types";
import { countLinesOf, formatSize, savedLabel } from "./text-utils";

export interface JsonRunOptions extends PrintOptions {
  mode: "beautify" | "minify";
}

/** Shared "parse, then print" used by the JSON formatter, beautifier and minifier. */
export type JsonRunResult = CodeResult & { root?: JNode };

export async function runJson(input: string, o: JsonRunOptions): Promise<JsonRunResult> {
  const parsed = parseJson(input);
  if (!parsed.ok) {
    const e = parsed.error;
    const fixed = await repairJson(input);
    return {
      output: "",
      outputLang: "json",
      error: { message: e.message, line: e.line, column: e.column, hint: e.hint },
      snippet: errorSnippet(input, e.line, e.column),
      fix: fixed.ok
        ? {
            label: "Fix my JSON",
            text: fixed.text,
            note: fixed.method === "jsonrepair" ? "Repairs quotes, commas, comments and cut-off text. Check the result before you rely on it." : "Converted from JSON5 syntax to strict JSON.",
          }
        : undefined,
    };
  }
  const print: PrintOptions = { ...o, indent: o.mode === "minify" ? 0 : o.indent };
  const output = printJson(parsed.root, print);
  const issues: CodeIssue[] = [];
  for (const d of parsed.duplicates.slice(0, 20)) {
    issues.push({ severity: "warning", message: `Duplicate key "${d.key}" (${d.path}). Most parsers keep only the last value.`, line: d.line, column: d.column });
  }
  for (const w of precisionWarnings(parsed.root, input, 10)) {
    issues.push({
      severity: "warning",
      message: `The number ${w.raw} is too precise for JavaScript, which would read it as ${w.becomes}. It is kept as written here.`,
      line: w.line,
      column: w.column,
    });
  }
  const st = jsonStats(parsed.root);
  const before = byteLength(input);
  const after = byteLength(output);
  return {
    root: parsed.root,
    output,
    outputLang: "json",
    issues,
    info: "Valid JSON.",
    stats:
      o.mode === "minify"
        ? [
            { label: "Original size", value: formatSize(before) },
            { label: "Minified size", value: formatSize(after) },
            { label: "Saved", value: savedLabel(before, after) },
            { label: "Keys · depth", value: `${st.keys.toLocaleString("en-US")} · ${st.depth}` },
          ]
        : [
            { label: "Size", value: formatSize(after) },
            { label: "Lines", value: countLinesOf(output).toLocaleString("en-US") },
            { label: "Keys", value: st.keys.toLocaleString("en-US") },
            { label: "Depth", value: String(st.depth) },
          ],
  };
}

export function indentOf(v: unknown): number | "tab" {
  if (v === "tab") return "tab";
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 2;
}
