"use client";

import type { FieldDef } from "@/components/tool-kit";
import { CodeTool } from "../../_shared/developer-p0w2-1/code-tool";
import { htmlMinifyOptionsFromValues, minifyHtml } from "./logic";

const options: FieldDef[] = [
  { type: "toggle", key: "removeComments", label: "Remove comments", default: true },
  { type: "toggle", key: "collapseWhitespace", label: "Collapse whitespace", default: true },
  { type: "toggle", key: "conservative", label: "Keep one space between inline elements", default: false, hint: "Use this if words run together after minifying.", showIf: (v) => v.collapseWhitespace !== false },
  { type: "toggle", key: "minifyCss", label: "Compress inline CSS", default: true },
  { type: "toggle", key: "minifyJs", label: "Compress inline JavaScript", default: true },
  { type: "heading", key: "more", label: "More savings (less forgiving)" },
  { type: "toggle", key: "collapseBooleanAttributes", label: "Collapse boolean attributes", default: false, hint: 'disabled="disabled" becomes disabled' },
  { type: "toggle", key: "removeRedundantAttributes", label: "Remove redundant attributes", default: false, hint: 'Drops type="text" on inputs and similar defaults.' },
  { type: "toggle", key: "removeAttributeQuotes", label: "Remove attribute quotes", default: false, hint: 'class="a" becomes class=a where allowed.' },
  { type: "toggle", key: "removeOptionalTags", label: "Remove optional tags", default: false, hint: "Leaves out end tags such as </li> and </p>." },
];

const SAMPLE = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Sample page</title>
    <!-- Page styles -->
    <style>
      body {
        font-family: system-ui, sans-serif;
        margin: 0px;
        color: #333333;
      }
      .card {
        padding: 16px;
        border: 1px solid #dddddd;
      }
    </style>
  </head>
  <body>
    <!-- Main content -->
    <main>
      <h1>Hello,    world</h1>

      <p class="card">
        This page has   extra spaces, blank lines and comments.
      </p>

      <input type="text" disabled="disabled">
    </main>

    <script>
      // Greet the visitor
      function greet(name) {
        const message = "Hello, " + name;
        console.log(message);
      }
      greet("visitor");
    </script>
  </body>
</html>`;

const run = (input: string, v: Record<string, unknown>) => minifyHtml(input, htmlMinifyOptionsFromValues(v));

export default function HtmlMinifier() {
  return (
    <CodeTool
      storageKey="html-minifier"
      options={options}
      inputLabel="HTML to minify"
      outputLabel="Minified HTML"
      outputLang="html"
      sample={SAMPLE}
      run={run}
      outputFilename="minified.html"
      outputMime="text/html"
      accept=".html,.htm,.xhtml,.txt,text/*"
      actionLabel="Minify"
      foldable={false}
      inputHeight={360}
      placeholder="Paste HTML here, or drop a file onto this box…"
      idleHint="Your minified HTML appears here."
    />
  );
}
