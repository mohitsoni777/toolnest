"use client";

import { TextTool, bool, str, type FieldDef, type Values } from "@/components/tool-kit";
import { capitalizeText, parseKeep, type CapMode, type TitleStyle } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "mode",
    label: "Capitalize",
    default: "words",
    options: [
      { value: "words", label: "Each word" },
      { value: "sentences", label: "First letter of each sentence" },
      { value: "lines", label: "First letter of each line" },
      { value: "title", label: "Headline / title (style rules)" },
    ],
  },
  {
    type: "select",
    key: "style",
    label: "Title style",
    default: "short",
    showIf: (v) => v.mode === "title",
    options: [
      { value: "short", label: "AP / APA (words of 4+ letters capitalized)" },
      { value: "chicago", label: "Chicago / MLA (all prepositions lowercase)" },
      { value: "basic", label: "Basic (only a, an, the, and, but, or, nor)" },
    ],
  },
  { type: "toggle", key: "skipSmall", label: "Keep small words lowercase", hint: "a, an, the, and, of, in, to… unless first.", default: false, showIf: (v) => v.mode === "words" },
  { type: "toggle", key: "lower", label: "Make other letters lowercase", hint: "With inner capitals not kept, “wORLD” becomes “World”.", default: true, showIf: (v) => v.mode === "words" || v.mode === "title" },
  { type: "toggle", key: "lowerAll", label: "Lowercase everything first", hint: "Fixes shouted text; may lowercase names.", default: false, showIf: (v) => v.mode === "sentences" || v.mode === "lines" },
  { type: "toggle", key: "fixI", label: "Write a lone “i” as “I”", default: true, showIf: (v) => v.mode === "sentences" },
  { type: "toggle", key: "keepExisting", label: "Keep words with inner capitals", hint: "iPhone, NASA, McDonald’s. Ignored if all text is capitals.", default: true },
  { type: "text", key: "keep", label: "Always keep as typed (optional)", default: "", optional: true, placeholder: "eBay, GitHub, API", hint: "Separate words with commas.", width: "full" },
];

function transform(input: string, o: Values) {
  const r = capitalizeText(input, {
    mode: str(o, "mode", "words") as CapMode,
    style: str(o, "style", "short") as TitleStyle,
    skipSmall: bool(o, "skipSmall"),
    lower: bool(o, "lower"),
    lowerAll: bool(o, "lowerAll"),
    keepExisting: bool(o, "keepExisting"),
    fixI: bool(o, "fixI"),
    keep: parseKeep(str(o, "keep")),
  });
  return { output: r.text, info: r.changed === 0 ? "No capital letters needed to change." : `${r.changed} ${r.changed === 1 ? "word" : "words"} changed.` };
}

export default function CapitalizeText() {
  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="capitalize-text"
      sample={"the lord of the rings: a journey through middle-earth\nmy iPhone arrived on monday. i think it's great!\nnasa and esa plan a joint mission"}
      outputFilename="capitalized.txt"
    />
  );
}
