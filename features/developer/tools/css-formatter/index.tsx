"use client";

import type { FieldDef } from "@/components/tool-kit";
import { CodeTool } from "../../_shared/developer-p0w2-1/code-tool";
import { cssOptionsFromValues, formatCss } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "language",
    label: "Language",
    default: "css",
    options: [
      { value: "css", label: "CSS" },
      { value: "scss", label: "SCSS" },
      { value: "less", label: "Less" },
    ],
  },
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
    type: "segmented",
    key: "quotes",
    label: "Quotes in strings",
    default: "double",
    options: [
      { value: "double", label: 'Double "' },
      { value: "single", label: "Single '" },
    ],
  },
];

const SAMPLE = `:root{--brand:#0b5fff;--radius:8px}*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#1a1a1a;background:#fff}.card{display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid #e5e5e5;border-radius:var(--radius)}.card:hover,.card:focus-within{box-shadow:0 4px 12px rgba(0,0,0,.08)}.btn{background:var(--brand);color:#fff;padding:8px 16px;border-radius:calc(var(--radius) - 2px)}@media (max-width:600px){.card{padding:12px}.btn{width:100%}}`;

const run = (input: string, v: Record<string, unknown>) => formatCss(input, cssOptionsFromValues(v));

export default function CssFormatter() {
  return (
    <CodeTool
      storageKey="css-formatter"
      options={options}
      inputLabel="CSS input"
      outputLabel="Formatted CSS"
      outputLang="css"
      sample={SAMPLE}
      run={run}
      outputFilename="formatted.css"
      outputMime="text/css"
      accept=".css,.scss,.sass,.less,.txt,text/*"
      actionLabel="Format"
      placeholder="Paste CSS here, or drop a file onto this box…"
      idleHint="Your formatted CSS appears here."
    />
  );
}
