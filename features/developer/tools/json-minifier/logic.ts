import { indentOf, runJson } from "../../_shared/developer-p0w2-1/json-tools";
import type { CodeResult } from "../../_shared/developer-p0w2-1/types";

export interface MinifyValues {
  sortKeys?: unknown;
  asciiOnly?: unknown;
  asString?: unknown;
}

export async function minifyJson(input: string, v: MinifyValues): Promise<CodeResult> {
  const r = await runJson(input, { mode: "minify", indent: indentOf(2), sortKeys: Boolean(v.sortKeys), asciiOnly: Boolean(v.asciiOnly) });
  if (r.error || !v.asString) return r;
  return { ...r, output: JSON.stringify(r.output), outputLang: "text", info: "Valid JSON, escaped as a string literal." };
}
