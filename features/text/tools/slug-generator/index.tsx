"use client";

import { TextTool, bool, numOrNull, str, type FieldDef, type Values } from "@/components/tool-kit";
import { slugifyLines, type LetterMode } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "sep",
    label: "Separator",
    default: "-",
    options: [
      { value: "-", label: "Hyphen ( - )" },
      { value: "_", label: "Underscore ( _ )" },
      { value: ".", label: "Dot ( . )" },
      { value: "none", label: "None" },
      { value: "custom", label: "Custom…" },
    ],
  },
  { type: "text", key: "custom", label: "Custom separator", default: "+", optional: true, maxLength: 5, showIf: (v) => v.sep === "custom" },
  {
    type: "select",
    key: "letters",
    label: "Letters",
    default: "ascii",
    options: [
      { value: "ascii", label: "English letters only (é → e)" },
      { value: "latin", label: "Keep accents (é stays é)" },
      { value: "all", label: "Keep all letters (Hindi, 中文, Русский…)" },
    ],
  },
  { type: "number", key: "max", label: "Maximum length (optional)", default: null, min: 1, optional: true, suffix: "chars", hint: "Cuts at a whole word." },
  { type: "toggle", key: "lowercase", label: "Lowercase", default: true },
  { type: "toggle", key: "and", label: "Write & as “and”", default: true },
  { type: "toggle", key: "stop", label: "Remove stop words (the, a, of…)", default: false },
];

function transform(input: string, o: Values) {
  const sepKey = str(o, "sep", "-");
  const separator = sepKey === "none" ? "" : sepKey === "custom" ? str(o, "custom") : sepKey;
  const { slugs, dropped } = slugifyLines(input, {
    separator,
    lowercase: bool(o, "lowercase"),
    letters: str(o, "letters", "ascii") as LetterMode,
    andWord: bool(o, "and"),
    removeStopWords: bool(o, "stop"),
    maxLength: numOrNull(o, "max"),
  });
  const filled = slugs.filter(Boolean);
  const longest = filled.reduce((m, s) => Math.max(m, s.length), 0);
  const info =
    dropped > 0
      ? `${dropped} ${dropped === 1 ? "character was" : "characters were"} left out because ${dropped === 1 ? "it" : "they"} can't be kept with this letter setting. Choose “Keep all letters” to keep them.`
      : undefined;
  return {
    output: slugs.join("\n"),
    info,
    stats: [
      { label: slugs.length === 1 ? "Slug" : "Slugs", value: filled.length },
      { label: "Longest (characters)", value: longest },
      { label: "Words in first slug", value: filled[0] ? filled[0].split(/[-_. +]/).filter(Boolean).length : 0 },
    ],
  };
}

export default function SlugGenerator() {
  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="slug-generator"
      inputLabel="Title (one per line)"
      outputLabel="Slug"
      placeholder="Type or paste a title, e.g. How to Build a Website in 2026"
      sample={"Crème Brûlée & Café: A Beginner's Guide (2026)\nHow to Build a Website in 2026!\nनमस्ते दुनिया"}
      inputRows={8}
      mono
      outputFilename="slugs.txt"
    />
  );
}
