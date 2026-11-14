import { byteLength, errorSnippet } from "../../_shared/developer-p0w2-1/json-core";
import { cssParseWarnings, loadCsso } from "../../_shared/developer-p0w2-1/css-core";
import { formatSize, savedLabel } from "../../_shared/developer-p0w2-1/text-utils";
import type { CodeResult } from "../../_shared/developer-p0w2-1/types";

export interface CssMinifyOptions {
  /** "none" removes every comment; "license" keeps /*! ... *\/ comments. */
  comments: "none" | "license";
  /** Merge and reorder rules for extra savings. */
  restructure: boolean;
}

export function cssMinifyOptionsFromValues(v: Record<string, unknown>): CssMinifyOptions {
  return { comments: v.comments === "license" ? "license" : "none", restructure: v.restructure !== false };
}

export async function minifyCss(input: string, o: CssMinifyOptions): Promise<CodeResult> {
  const csso = await loadCsso();
  let output: string;
  try {
    output = csso.minify(input, { comments: o.comments === "license" ? "exclamation" : false, restructure: o.restructure }).css;
  } catch (e) {
    const err = e as { message?: string; line?: number; column?: number };
    return {
      output: "",
      outputLang: "css",
      error: { message: `${(err.message ?? "This stylesheet could not be minified").replace(/\.$/, "")}.`, line: err.line, column: err.column },
      snippet: err.line && err.column ? errorSnippet(input, err.line, err.column) : undefined,
    };
  }
  const issues = (await cssParseWarnings(input)).map((i) => ({ ...i, message: i.message.replace("A browser would skip this part.", "It was left out of the minified CSS.") }));
  const before = byteLength(input);
  const after = byteLength(output);
  return {
    output,
    outputLang: "css",
    issues,
    info: output === "" ? undefined : `Minified from ${formatSize(before)} to ${formatSize(after)}.`,
    stats: [
      { label: "Original size", value: formatSize(before) },
      { label: "Minified size", value: formatSize(after) },
      { label: "Saved", value: savedLabel(before, after) },
      { label: "Parts left out", value: String(issues.length) },
    ],
  };
}
