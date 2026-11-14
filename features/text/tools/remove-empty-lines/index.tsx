"use client";

import { TextTool, bool, str, type FieldDef, type Values } from "@/components/tool-kit";
import { removeBlankLines } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "mode",
    label: "What to remove",
    default: "all",
    width: "full",
    options: [
      { value: "all", label: "Remove all empty lines" },
      { value: "one", label: "Keep one blank line between blocks" },
    ],
  },
  { type: "toggle", key: "whitespaceOnly", label: "Treat lines with only spaces or tabs as empty", default: true, width: "full" },
];

function transform(input: string, o: Values) {
  const r = removeBlankLines(input, { mode: str(o, "mode", "all") === "one" ? "one" : "all", whitespaceOnly: bool(o, "whitespaceOnly") });
  return {
    output: r.text,
    stats: [
      { label: "Lines before", value: r.before },
      { label: "Lines after", value: r.after },
      { label: "Lines removed", value: r.removed },
    ],
  };
}

export default function RemoveEmptyLines() {
  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="remove-empty-lines"
      sample={"Shopping list\n\n\napples\nbread\n   \n\nmilk\n\n\n\neggs\n"}
      mono
      outputFilename="no-empty-lines.txt"
    />
  );
}
