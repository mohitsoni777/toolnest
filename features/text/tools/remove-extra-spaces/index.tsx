"use client";

import { TextTool, bool, str, type FieldDef, type Values } from "@/components/tool-kit";
import { removeExtraSpaces } from "./logic";

const options: FieldDef[] = [
  { type: "toggle", key: "collapse", label: "Collapse repeated spaces into one", default: true },
  { type: "toggle", key: "trim", label: "Trim spaces at the start and end of each line", default: true },
  {
    type: "select",
    key: "tabs",
    label: "Tabs",
    default: "space",
    options: [
      { value: "space", label: "Replace each tab with a space" },
      { value: "remove", label: "Delete tabs" },
      { value: "keep", label: "Keep tabs" },
    ],
  },
  { type: "toggle", key: "unusual", label: "Normalize unusual spaces", hint: "Non-breaking, thin and full-width spaces become normal spaces.", default: true },
  { type: "toggle", key: "beforePunct", label: "Remove spaces before punctuation", hint: "Turns “word ,” into “word,”. Not for French text.", default: false },
  { type: "toggle", key: "keepLines", label: "Keep line breaks and paragraphs", hint: "Turn off to join everything into one line.", default: true },
];

function transform(input: string, o: Values) {
  const r = removeExtraSpaces(input, {
    collapse: bool(o, "collapse"),
    trim: bool(o, "trim"),
    tabs: str(o, "tabs", "space") as "space" | "remove" | "keep",
    unusual: bool(o, "unusual"),
    beforePunct: bool(o, "beforePunct"),
    keepLines: bool(o, "keepLines"),
  });
  return { output: r.text, info: r.info };
}

export default function RemoveExtraSpaces() {
  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="remove-extra-spaces"
      sample={"  This   text has    extra spaces .  \n\tIt also has a tab,  and non-breaking spaces.   \n\nSecond   paragraph   stays   separate.  "}
      mono
      outputFilename="clean-spacing.txt"
    />
  );
}
