"use client";

import type { FieldDef } from "@/components/tool-kit";
import { CodeTool } from "../../_shared/developer-p0w2-1/code-tool";
import { formatHtml, htmlOptionsFromValues } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "indent",
    label: "Indent",
    default: "2",
    options: [
      { value: "2", label: "2 spaces" },
      { value: "4", label: "4 spaces" },
      { value: "tab", label: "Tab" },
    ],
  },
  {
    type: "select",
    key: "printWidth",
    label: "Line width",
    default: "100",
    options: [
      { value: "80", label: "80 characters" },
      { value: "100", label: "100 characters" },
      { value: "120", label: "120 characters" },
      { value: "200", label: "200 characters" },
    ],
  },
  {
    type: "select",
    key: "whitespace",
    label: "Whitespace",
    default: "css",
    hint: "How spaces between inline elements are treated.",
    options: [
      { value: "css", label: "CSS display rules (default)" },
      { value: "strict", label: "Strict (never change spacing)" },
      { value: "ignore", label: "Ignore (tidiest)" },
    ],
  },
  { type: "toggle", key: "embedded", label: "Format inline CSS and JavaScript", default: true },
  { type: "toggle", key: "attributePerLine", label: "One attribute per line", default: false },
  { type: "toggle", key: "bracketSameLine", label: "Keep > on the last attribute line", default: false },
];

const SAMPLE = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Demo page</title><style>body{font-family:system-ui;margin:0}.card{padding:16px;border:1px solid #ddd}</style></head><body><header id="top"><nav><a href="/">Home</a><a href="/docs">Docs</a><a href="/about">About</a></nav></header><main><h1>Hello, world</h1><p class="card">This is a <strong>minified</strong> page with an <a href="https://example.com">inline link</a>.</p><ul><li>One<li>Two<li>Three</ul><img src="logo.png"></main><script>document.querySelector('.card').addEventListener('click',function(){alert('Hi')})</script></body></html>`;

const run = (input: string, v: Record<string, unknown>) => formatHtml(input, htmlOptionsFromValues(v));

export default function HtmlFormatter() {
  return (
    <CodeTool
      storageKey="html-formatter"
      options={options}
      inputLabel="HTML input"
      outputLabel="Formatted HTML"
      outputLang="html"
      sample={SAMPLE}
      run={run}
      outputFilename="formatted.html"
      outputMime="text/html"
      accept=".html,.htm,.xhtml,.vue,.txt,text/*"
      actionLabel="Format"
      placeholder="Paste HTML here, or drop a file onto this box…"
      idleHint="Your formatted HTML appears here."
    />
  );
}
