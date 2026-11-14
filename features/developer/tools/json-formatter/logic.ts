import { indentOf, runJson, type JsonRunResult } from "../../_shared/developer-p0w2-1/json-tools";

export interface FormatterValues {
  mode?: unknown;
  indent?: unknown;
  sortKeys?: unknown;
}

export function formatJson(input: string, v: FormatterValues): Promise<JsonRunResult> {
  return runJson(input, {
    mode: v.mode === "minify" ? "minify" : "beautify",
    indent: indentOf(v.indent),
    sortKeys: Boolean(v.sortKeys),
  });
}

/** 1-based numbers of the lines that contain `term` (case-insensitive), once per line. */
export function lineMatches(text: string, term: string): number[] {
  const t = term.toLowerCase();
  if (!t || !text) return [];
  const out: number[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) if (lines[i].toLowerCase().includes(t)) out.push(i + 1);
  return out;
}
