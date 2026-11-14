import { removeEmptyLines, type EmptyLineOptions, type EmptyLineResult } from "../../_shared/text-p0w2-1/lines";

export type { EmptyLineOptions, EmptyLineResult };

/** Remove blank lines. "all" deletes every one; "one" keeps a single blank line between blocks. */
export function removeBlankLines(input: string, o: EmptyLineOptions): EmptyLineResult {
  return removeEmptyLines(input, o);
}
