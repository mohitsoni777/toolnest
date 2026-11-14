import { indentOf, runJson } from "../../_shared/developer-p0w2-1/json-tools";
import type { CodeResult } from "../../_shared/developer-p0w2-1/types";

export interface BeautifyValues {
  indent?: unknown;
  sortKeys?: unknown;
  compact?: unknown;
  decodeUnicode?: unknown;
}

export function beautifyJson(input: string, v: BeautifyValues): Promise<CodeResult> {
  return runJson(input, {
    mode: "beautify",
    indent: indentOf(v.indent),
    sortKeys: Boolean(v.sortKeys),
    compactWidth: v.compact ? 80 : 0,
    decodeUnicode: Boolean(v.decodeUnicode),
  });
}
