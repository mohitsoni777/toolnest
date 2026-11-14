"use client";

import { TextTool, bool, str, type FieldDef, type Values } from "@/components/tool-kit";
import { reverseText, type ReverseMode } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "mode",
    label: "Reverse",
    default: "chars",
    width: "full",
    options: [
      { value: "chars", label: "Characters (whole text backwards)" },
      { value: "each-word", label: "Letters inside each word" },
      { value: "words", label: "Word order" },
      { value: "sentences", label: "Sentence order" },
      { value: "paragraphs", label: "Paragraph order" },
      { value: "custom", label: "Items split by a custom separator" },
    ],
  },
  { type: "text", key: "separator", label: "Separator", default: ", ", optional: true, placeholder: "e.g. ,  |  ;  \\n", hint: "Use \\n for a line break and \\t for a tab.", showIf: (v) => v.mode === "custom" },
  {
    type: "toggle",
    key: "perLine",
    label: "Keep line breaks in place",
    hint: "Reverse each line on its own.",
    default: true,
    showIf: (v) => v.mode === "chars" || v.mode === "words" || v.mode === "sentences" || v.mode === "custom",
  },
];

function transform(input: string, o: Values) {
  const r = reverseText(input, { mode: str(o, "mode", "chars") as ReverseMode, perLine: bool(o, "perLine"), separator: str(o, "separator") });
  return r.error ? { output: "", error: r.error } : { output: r.text };
}

export default function ReverseText() {
  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="reverse-text"
      sample={"The quick brown fox jumps over the lazy dog.\nDr. Smith asked a question. Nobody answered!"}
      outputFilename="reversed.txt"
    />
  );
}
