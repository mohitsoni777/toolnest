import { byteLength, errorSnippet, jsonStats, parseJson, precisionWarnings, repairJson, type JsonStats } from "../../_shared/developer-p0w2-1/json-core";
import { countLinesOf, formatSize } from "../../_shared/developer-p0w2-1/text-utils";

export interface ReportWarning {
  kind: "duplicate-key" | "precision";
  message: string;
  line: number;
  column: number;
}

export interface ValidationReport {
  valid: boolean;
  bytes: number;
  lines: number;
  error?: { message: string; line: number; column: number; hint?: string; snippet: string };
  rootType?: string;
  stats?: JsonStats;
  warnings: ReportWarning[];
  fix?: { text: string; method: "jsonrepair" | "json5" };
}

const ROOT: Record<string, string> = { object: "Object", array: "Array", string: "String", number: "Number" };

export async function validateJson(input: string): Promise<ValidationReport> {
  const bytes = byteLength(input);
  const lines = countLinesOf(input);
  const parsed = parseJson(input);
  if (!parsed.ok) {
    const e = parsed.error;
    const fixed = await repairJson(input);
    return {
      valid: false,
      bytes,
      lines,
      error: { message: e.message, line: e.line, column: e.column, hint: e.hint, snippet: errorSnippet(input, e.line, e.column) },
      warnings: [],
      fix: fixed.ok ? { text: fixed.text, method: fixed.method } : undefined,
    };
  }
  const warnings: ReportWarning[] = [
    ...parsed.duplicates.map((d) => ({
      kind: "duplicate-key" as const,
      message: `Duplicate key "${d.key}" at ${d.path}. Most parsers keep only the last value.`,
      line: d.line,
      column: d.column,
    })),
    ...precisionWarnings(parsed.root, input).map((w) => ({
      kind: "precision" as const,
      message: `The number ${w.raw} is too precise for JavaScript, which reads it as ${w.becomes}.`,
      line: w.line,
      column: w.column,
    })),
  ].sort((a, b) => a.line - b.line || a.column - b.column);
  const rootType = parsed.root.kind === "literal" ? (parsed.root.raw === "null" ? "Null" : "Boolean") : ROOT[parsed.root.kind];
  return { valid: true, bytes, lines, rootType, stats: jsonStats(parsed.root), warnings };
}

function summaryRows(r: ValidationReport): [string, string][] {
  const rows: [string, string][] = [
    ["Result", r.valid ? "Valid JSON" : "Invalid JSON"],
    ["Size", `${formatSize(r.bytes)} (${r.bytes.toLocaleString("en-US")} bytes)`],
    ["Lines", r.lines.toLocaleString("en-US")],
  ];
  if (r.valid && r.stats) {
    const s = r.stats;
    rows.push(
      ["Root type", r.rootType ?? ""],
      ["Maximum depth", String(s.depth)],
      ["Objects", String(s.objects)],
      ["Arrays", String(s.arrays)],
      ["Keys", String(s.keys)],
      ["Strings", String(s.strings)],
      ["Numbers", String(s.numbers)],
      ["Booleans", String(s.booleans)],
      ["Nulls", String(s.nulls)],
    );
  }
  return rows;
}

export function reportToText(r: ValidationReport, when: Date): string {
  const out = ["JSON validation report", `Generated: ${when.toISOString()}`, ""];
  for (const [k, v] of summaryRows(r)) out.push(`${k}: ${v}`);
  if (r.error) {
    out.push("", `Error at line ${r.error.line}, column ${r.error.column}`, r.error.message);
    if (r.error.hint) out.push(`Hint: ${r.error.hint}`);
    out.push("", r.error.snippet);
  }
  if (r.warnings.length) {
    out.push("", `Warnings (${r.warnings.length})`);
    for (const w of r.warnings) out.push(`- Line ${w.line}, column ${w.column}: ${w.message}`);
  }
  return out.join("\n");
}

export function reportToMarkdown(r: ValidationReport, when: Date): string {
  const out = ["# JSON validation report", "", `Generated: ${when.toISOString()}`, "", `**${r.valid ? "Valid JSON" : "Invalid JSON"}**`, "", "| Property | Value |", "| --- | --- |"];
  for (const [k, v] of summaryRows(r).slice(1)) out.push(`| ${k} | ${v} |`);
  if (r.error) {
    out.push("", `## Error at line ${r.error.line}, column ${r.error.column}`, "", r.error.message);
    if (r.error.hint) out.push("", `Hint: ${r.error.hint}`);
    out.push("", "```", r.error.snippet, "```");
  }
  if (r.warnings.length) {
    out.push("", `## Warnings (${r.warnings.length})`, "");
    for (const w of r.warnings) out.push(`- Line ${w.line}, column ${w.column}: ${w.message}`);
  }
  return out.join("\n");
}

export function reportToJson(r: ValidationReport, when: Date): string {
  return JSON.stringify(
    {
      generated: when.toISOString(),
      valid: r.valid,
      bytes: r.bytes,
      lines: r.lines,
      rootType: r.rootType ?? null,
      stats: r.stats ?? null,
      error: r.error ? { message: r.error.message, line: r.error.line, column: r.error.column, hint: r.error.hint ?? null } : null,
      warnings: r.warnings,
    },
    null,
    2,
  );
}
