"use client";

import type { FieldDef } from "@/components/tool-kit";
import { CodeTool } from "../../_shared/developer-p0w2-1/code-tool";
import { beautifyJson } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "indent",
    label: "Indent",
    default: "2",
    options: [
      { value: "2", label: "2 spaces" },
      { value: "3", label: "3 spaces" },
      { value: "4", label: "4 spaces" },
      { value: "8", label: "8 spaces" },
      { value: "tab", label: "Tab" },
    ],
  },
  { type: "toggle", key: "sortKeys", label: "Sort keys A to Z", default: false, hint: "Sorts object keys at every level." },
  { type: "toggle", key: "compact", label: "Keep short arrays on one line", default: false, hint: "Simple arrays and objects stay on one line if they fit in 80 characters." },
  { type: "toggle", key: "decodeUnicode", label: "Show readable characters", default: false, hint: "Turns \\u00e9 into é inside strings." },
];

const SAMPLE = '{"name":"ToolNest","version":"1.4.2","tags":["json","developer","free"],"author":{"name":"Ada Lovelace","email":"ada@example.com"},"scores":[98,87.5,100],"active":true,"notes":null}';

export default function JsonBeautifier() {
  return (
    <CodeTool
      storageKey="json-beautifier"
      options={options}
      inputLabel="Minified or messy JSON"
      outputLabel="Beautified JSON"
      outputLang="json"
      sample={SAMPLE}
      run={beautifyJson}
      outputFilename="beautified.json"
      outputMime="application/json"
      accept=".json,.txt,application/json,text/*"
      actionLabel="Beautify"
      idleHint="Your beautified JSON appears here."
    />
  );
}
