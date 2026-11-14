"use client";

import { TextTool, bool, str, type FieldDef, type Values } from "@/components/tool-kit";
import { cleanText, type CleanOptions } from "./logic";

const options: FieldDef[] = [
  { type: "heading", key: "h-chars", label: "Characters" },
  { type: "toggle", key: "invisible", label: "Remove invisible characters", hint: "Zero-width spaces, soft hyphens, BOM, control codes.", default: true },
  {
    type: "select",
    key: "unicode",
    label: "Normalize Unicode",
    default: "nfc",
    options: [
      { value: "nfc", label: "NFC (recommended)" },
      { value: "nfkc", label: "NFKC (also ligatures, full-width)" },
      { value: "off", label: "Off" },
    ],
  },
  { type: "toggle", key: "straighten", label: "Straighten curly quotes and dashes", hint: "“ ” ‘ ’ – — … become \" ' - ...", default: false, width: "full" },
  { type: "heading", key: "h-spaces", label: "Spaces" },
  { type: "toggle", key: "unusualSpaces", label: "Replace non-breaking and unusual spaces", default: true },
  { type: "toggle", key: "tabs", label: "Replace tabs with spaces", default: true },
  { type: "toggle", key: "collapse", label: "Collapse repeated spaces", default: true },
  { type: "toggle", key: "trim", label: "Trim each line", default: true },
  { type: "heading", key: "h-lines", label: "Lines" },
  {
    type: "select",
    key: "emptyLines",
    label: "Empty lines",
    default: "one",
    options: [
      { value: "one", label: "Collapse several into one" },
      { value: "all", label: "Remove all" },
      { value: "keep", label: "Keep as they are" },
    ],
  },
  { type: "toggle", key: "duplicates", label: "Remove duplicate lines", default: false },
  { type: "toggle", key: "unwrap", label: "Join broken lines in paragraphs", hint: "Fixes hard-wrapped text from PDFs and emails.", default: false, width: "full" },
  { type: "toggle", key: "dehyphen", label: "Re-join words split by a hyphen at line end", default: false, width: "full", showIf: (v) => Boolean(v.unwrap) },
];

function transform(input: string, o: Values) {
  const opts: CleanOptions = {
    unicode: str(o, "unicode", "nfc") as CleanOptions["unicode"],
    invisible: bool(o, "invisible"),
    unusualSpaces: bool(o, "unusualSpaces"),
    tabs: bool(o, "tabs"),
    collapse: bool(o, "collapse"),
    trim: bool(o, "trim"),
    straighten: bool(o, "straighten"),
    unwrap: bool(o, "unwrap"),
    dehyphen: bool(o, "dehyphen") && bool(o, "unwrap"),
    emptyLines: str(o, "emptyLines", "one") as CleanOptions["emptyLines"],
    duplicates: bool(o, "duplicates"),
  };
  const r = cleanText(input, opts);
  const said = r.summary.length ? `Cleaned: ${r.summary.join("; ")}.` : "Nothing to clean with these settings.";
  return {
    output: r.text,
    info: said,
    stats: [
      { label: "Characters before", value: r.charsBefore },
      { label: "Characters after", value: r.charsAfter },
      { label: "Invisible removed", value: r.counts.invisible },
      { label: "Unusual spaces fixed", value: r.counts.unusualSpaces },
    ],
  };
}

export default function TextCleaner() {
  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="text-cleaner"
      sample={"  Hello  world​, this    text came\tfrom a web page.  \n\n\n\n“Smart” quotes – and dashes…\nrepeat line\nrepeat line\n  \nThe end.  "}
      outputFilename="cleaned.txt"
    />
  );
}
