import { byteLength, lineCol, errorSnippet } from "../../_shared/developer-p0w2-1/json-core";
import { formatSize, savedLabel } from "../../_shared/developer-p0w2-1/text-utils";
import type { CodeResult } from "../../_shared/developer-p0w2-1/types";

export interface HtmlMinifyOptions {
  removeComments: boolean;
  collapseWhitespace: boolean;
  /** Keep one space where whitespace collapses between inline elements. */
  conservative: boolean;
  minifyCss: boolean;
  minifyJs: boolean;
  removeRedundantAttributes: boolean;
  collapseBooleanAttributes: boolean;
  removeOptionalTags: boolean;
  removeAttributeQuotes: boolean;
}

export function htmlMinifyOptionsFromValues(v: Record<string, unknown>): HtmlMinifyOptions {
  return {
    removeComments: v.removeComments !== false,
    collapseWhitespace: v.collapseWhitespace !== false,
    conservative: Boolean(v.conservative),
    minifyCss: v.minifyCss !== false,
    minifyJs: v.minifyJs !== false,
    removeRedundantAttributes: Boolean(v.removeRedundantAttributes),
    collapseBooleanAttributes: Boolean(v.collapseBooleanAttributes),
    removeOptionalTags: Boolean(v.removeOptionalTags),
    removeAttributeQuotes: Boolean(v.removeAttributeQuotes),
  };
}

export type MinifyFn = (html: string, options: Record<string, unknown>) => Promise<string>;

/** The browser bundle of html-minifier-terser, loaded only when someone minifies. */
export async function loadBrowserMinifier(): Promise<MinifyFn> {
  const mod = await import("html-minifier-terser/dist/htmlminifier.esm.bundle");
  return mod.minify as unknown as MinifyFn;
}

export async function minifyHtml(input: string, o: HtmlMinifyOptions, load: () => Promise<MinifyFn> = loadBrowserMinifier): Promise<CodeResult> {
  let output: string;
  try {
    const minify = await load();
    output = await minify(input, {
      removeComments: o.removeComments,
      collapseWhitespace: o.collapseWhitespace,
      conservativeCollapse: o.collapseWhitespace && o.conservative,
      minifyCSS: o.minifyCss,
      minifyJS: o.minifyJs,
      removeRedundantAttributes: o.removeRedundantAttributes,
      collapseBooleanAttributes: o.collapseBooleanAttributes,
      removeOptionalTags: o.removeOptionalTags,
      removeAttributeQuotes: o.removeAttributeQuotes,
      continueOnParseError: false,
    });
  } catch (e) {
    const raw = e instanceof Error ? e.message : "This HTML could not be minified.";
    const near = /Parse Error:\s*([\s\S]*)$/.exec(raw)?.[1]?.trim();
    const at = near ? input.indexOf(near.slice(0, 40)) : -1;
    if (near) {
      const lc = at >= 0 ? lineCol(input, at) : null;
      return {
        output: "",
        outputLang: "html",
        error: {
          message: `The HTML could not be parsed near "${near.slice(0, 60).replace(/\s+/g, " ")}${near.length > 60 ? "…" : ""}".`,
          line: lc?.line,
          column: lc?.column,
          hint: "Check for a closing tag that does not match, or a tag that was never closed.",
        },
        snippet: lc ? errorSnippet(input, lc.line, lc.column) : undefined,
      };
    }
    return { output: "", outputLang: "html", error: { message: raw } };
  }
  const before = byteLength(input);
  const after = byteLength(output);
  return {
    output,
    outputLang: "html",
    info: after < before ? `Minified from ${formatSize(before)} to ${formatSize(after)}.` : "The HTML was already as small as these options can make it.",
    stats: [
      { label: "Original size", value: formatSize(before) },
      { label: "Minified size", value: formatSize(after) },
      { label: "Saved", value: savedLabel(before, after) },
      { label: "Lines", value: `${input.split("\n").length.toLocaleString("en-US")} → ${output.split("\n").length.toLocaleString("en-US")}` },
    ],
  };
}
