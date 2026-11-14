import type { CodeIssue } from "./types";

interface ParseProblem {
  message?: string;
  line?: number;
  column?: number;
}

interface CssoLike {
  minify: (css: string, options?: Record<string, unknown>) => { css: string };
  syntax: { parse: (css: string, options?: Record<string, unknown>) => unknown };
}

/** The browser bundle of csso (parser and minifier), loaded on demand. */
export async function loadCsso(): Promise<CssoLike> {
  return (await import("csso/dist/csso.esm")) as unknown as CssoLike;
}

/** Parts of the stylesheet that a browser would skip, found with csso's forgiving CSS parser. */
export async function cssParseWarnings(css: string, limit = 25): Promise<CodeIssue[]> {
  const { syntax } = await loadCsso();
  const problems: ParseProblem[] = [];
  syntax.parse(css, {
    positions: true,
    onParseError: (e: ParseProblem) => {
      if (problems.length < limit) problems.push(e);
    },
  });
  return problems.map((p) => ({
    severity: "warning" as const,
    message: `${(p.message ?? "Invalid CSS").replace(/\.$/, "")}. A browser would skip this part.`,
    line: p.line,
    column: p.column,
  }));
}
