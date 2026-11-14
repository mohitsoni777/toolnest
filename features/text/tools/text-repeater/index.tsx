"use client";

import { TextTool, bool, num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { repeatText } from "./logic";

const SEPARATORS: Record<string, string> = {
  newline: "\\n",
  blank: "\\n\\n",
  space: " ",
  comma: ", ",
  commaOnly: ",",
  tab: "\\t",
  none: "",
};

const options: FieldDef[] = [
  { type: "number", key: "count", label: "Repeat count", default: 5, min: 1, max: 100000, suffix: "times", hint: "Up to 100,000 copies." },
  {
    type: "select",
    key: "sep",
    label: "Separator between copies",
    default: "newline",
    options: [
      { value: "newline", label: "New line" },
      { value: "blank", label: "Blank line" },
      { value: "space", label: "Space" },
      { value: "comma", label: "Comma and space" },
      { value: "commaOnly", label: "Comma" },
      { value: "tab", label: "Tab" },
      { value: "none", label: "Nothing" },
      { value: "custom", label: "Custom…" },
    ],
  },
  { type: "text", key: "custom", label: "Custom separator", default: " | ", optional: true, hint: "Use \\n for a line break and \\t for a tab.", showIf: (v) => v.sep === "custom" },
  { type: "text", key: "prefix", label: "Prefix (before each copy)", default: "", optional: true },
  { type: "text", key: "suffix", label: "Suffix (after each copy)", default: "", optional: true },
  { type: "toggle", key: "numbering", label: "Number each copy", default: false },
  { type: "text", key: "pattern", label: "Number pattern", default: "{n}. ", optional: true, hint: "{n} is replaced by the number.", showIf: (v) => Boolean(v.numbering) },
  { type: "number", key: "start", label: "Start numbering at", default: 1, optional: true, hint: "Also used by {n} anywhere in your text." },
  { type: "toggle", key: "pad", label: "Zero-pad numbers (001, 002…)", default: false },
  { type: "toggle", key: "trailing", label: "Add the separator after the last copy", default: false },
];

function transform(input: string, o: Values) {
  const sepKey = str(o, "sep", "newline");
  const separator = sepKey === "custom" ? str(o, "custom") : SEPARATORS[sepKey] ?? "\\n";
  const count = num(o, "count", 0);
  const r = repeatText(input, {
    count,
    separator,
    prefix: str(o, "prefix"),
    suffix: str(o, "suffix"),
    numbering: bool(o, "numbering"),
    numberPattern: str(o, "pattern", "{n}. "),
    start: num(o, "start", 1),
    pad: bool(o, "pad"),
    trailingSeparator: bool(o, "trailing"),
  });
  if (r.error) return { output: "", error: r.error };
  return { output: r.text, info: `Repeated ${Math.floor(count).toLocaleString("en-US")} ${Math.floor(count) === 1 ? "time" : "times"}, ${r.text.length.toLocaleString("en-US")} characters in total.` };
}

export default function TextRepeater() {
  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="text-repeater"
      inputLabel="Text to repeat"
      placeholder="Type the text to repeat, for example: user{n}@example.com"
      sample="user{n}@example.com"
      inputRows={6}
      mono
      outputFilename="repeated-text.txt"
    />
  );
}
