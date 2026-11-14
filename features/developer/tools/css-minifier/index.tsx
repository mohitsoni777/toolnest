"use client";

import type { FieldDef } from "@/components/tool-kit";
import { CodeTool } from "../../_shared/developer-p0w2-1/code-tool";
import { cssMinifyOptionsFromValues, minifyCss } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "comments",
    label: "Comments",
    default: "none",
    options: [
      { value: "none", label: "Remove all" },
      { value: "license", label: "Keep /*! license */" },
    ],
  },
  { type: "toggle", key: "restructure", label: "Merge and reorder rules", default: true, hint: "Smallest output. Turn off if rule order matters for your cascade." },
];

const SAMPLE = `/* Layout */
.container {
  max-width: 960px;
  margin: 0px auto;
  padding: 0px 16px 0px 16px;
}

/* Buttons */
.btn {
  display: inline-block;
  padding: 8px 16px;
  color: #ffffff;
  background-color: #0b5fff;
  border: 0px;
}

.btn-primary {
  color: #ffffff;
  background-color: #0b5fff;
}

.btn:hover {
  background-color: #0847c2;
}

@media (max-width: 600px) {
  .container {
    padding: 0px 8px;
  }
}

/*! Sample Theme v1.0 | MIT License */`;

const run = (input: string, v: Record<string, unknown>) => minifyCss(input, cssMinifyOptionsFromValues(v));

export default function CssMinifier() {
  return (
    <CodeTool
      storageKey="css-minifier"
      options={options}
      inputLabel="CSS to minify"
      outputLabel="Minified CSS"
      outputLang="css"
      sample={SAMPLE}
      run={run}
      outputFilename="minified.css"
      outputMime="text/css"
      accept=".css,.txt,text/*"
      actionLabel="Minify"
      foldable={false}
      inputHeight={360}
      placeholder="Paste CSS here, or drop a file onto this box…"
      idleHint="Your minified CSS appears here."
    />
  );
}
