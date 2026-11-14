"use client";

import type { FieldDef } from "@/components/tool-kit";
import { CodeTool } from "../../_shared/developer-p0w2-1/code-tool";
import { minifyJson } from "./logic";

const options: FieldDef[] = [
  { type: "toggle", key: "sortKeys", label: "Sort keys A to Z", default: false },
  { type: "toggle", key: "asciiOnly", label: "Escape non-ASCII characters", default: false, hint: "Writes é as \\u00e9 so the result is plain ASCII." },
  { type: "toggle", key: "asString", label: "Copy as an escaped string", default: false, hint: 'Wraps the result in quotes: "{\\"a\\":1}" for pasting into code.', width: "full" },
];

const SAMPLE = `{
  "user": {
    "id": 1024,
    "name": "Ada Lovelace",
    "roles": ["admin", "editor"],
    "profile": {
      "city": "London",
      "joined": "2024-03-18T09:30:00Z"
    }
  },
  "permissions": [
    "read",
    "write",
    "delete"
  ],
  "active": true
}`;

export default function JsonMinifier() {
  return (
    <CodeTool
      storageKey="json-minifier"
      options={options}
      inputLabel="JSON to minify"
      outputLabel="Minified JSON"
      outputLang="json"
      sample={SAMPLE}
      run={minifyJson}
      outputFilename="minified.json"
      outputMime="application/json"
      accept=".json,.txt,application/json,text/*"
      actionLabel="Minify"
      foldable={false}
      inputHeight={340}
      idleHint="Your minified JSON appears here."
    />
  );
}
