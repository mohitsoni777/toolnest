import { byteLength, errorSnippet } from "../../_shared/developer-p0w2-1/json-core";
import { cssParseWarnings } from "../../_shared/developer-p0w2-1/css-core";
import { countLinesOf, formatSize } from "../../_shared/developer-p0w2-1/text-utils";
import type { CodeIssue, CodeResult } from "../../_shared/developer-p0w2-1/types";

export type CssLanguage = "css" | "scss" | "less";

export interface CssFormatOptions {
  language: CssLanguage;
  indent: number | "tab";
  singleQuote: boolean;
}

export function cssOptionsFromValues(v: Record<string, unknown>): CssFormatOptions {
  const ind = v.indent === "tab" ? "tab" : Number(v.indent);
  return {
    language: v.language === "scss" || v.language === "less" ? v.language : "css",
    indent: ind === "tab" ? "tab" : Number.isFinite(ind) && ind > 0 ? ind : 2,
    singleQuote: v.quotes === "single",
  };
}

interface PrettierError {
  message?: string;
  loc?: { start?: { line: number; column: number } };
}

function cleanMessage(m: string): string {
  const first = m.split("\n")[0].replace(/\s*\(\d+:\d+\)\s*$/, "").replace(/^CssSyntaxError:\s*/, "").trim();
  return first.endsWith(".") ? first : `${first}.`;
}

export async function formatCss(input: string, o: CssFormatOptions): Promise<CodeResult> {
  let output: string;
  try {
    const [prettier, postcss] = await Promise.all([import("prettier/standalone"), import("prettier/plugins/postcss")]);
    output = await prettier.format(input, {
      parser: o.language,
      plugins: [postcss],
      tabWidth: o.indent === "tab" ? 2 : o.indent,
      useTabs: o.indent === "tab",
      singleQuote: o.singleQuote,
    });
  } catch (e) {
    const pe = e as PrettierError;
    const at = /\((\d+):(\d+)\)/.exec((pe.message ?? "").split("\n")[0]);
    const line = pe.loc?.start?.line ?? (at ? Number(at[1]) : undefined);
    const column = pe.loc?.start?.column ?? (at ? Number(at[2]) : undefined);
    return {
      output: "",
      outputLang: "css",
      error: { message: cleanMessage(pe.message ?? "This stylesheet could not be formatted."), line, column, hint: o.language === "css" ? "If this is SCSS or Less, choose that language above." : undefined },
      snippet: line && column ? errorSnippet(input, line, column) : undefined,
    };
  }
  output = output.replace(/\n+$/, "");
  let issues: CodeIssue[] = [];
  if (o.language === "css") {
    try {
      issues = await cssParseWarnings(input);
    } catch {
      // the extra check is optional
    }
  }
  const blocks = (output.match(/\{/g) ?? []).length;
  return {
    output,
    outputLang: "css",
    issues,
    info: issues.length ? undefined : "Formatted. No invalid CSS found.",
    stats: [
      { label: "Blocks", value: blocks.toLocaleString("en-US") },
      { label: "Lines", value: countLinesOf(output).toLocaleString("en-US") },
      { label: "Size", value: `${formatSize(byteLength(input))} → ${formatSize(byteLength(output))}` },
      { label: "Problems found", value: String(issues.length) },
    ],
  };
}
