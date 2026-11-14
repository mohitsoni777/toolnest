"use client";

import { useState } from "react";
import { TextTool, bool, str, type FieldDef, type Values } from "@/components/tool-kit";
import { Button } from "@/components/ui";
import { useAfterMount } from "@/hooks/useClient";
import { sortLines, type SortMode } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "mode",
    label: "Sort",
    default: "az",
    width: "full",
    options: [
      { value: "az", label: "A → Z" },
      { value: "za", label: "Z → A" },
      { value: "num-asc", label: "Numeric, low → high (first number in each line)" },
      { value: "num-desc", label: "Numeric, high → low" },
      { value: "natural", label: "Natural order (file2 before file10)" },
      { value: "length-asc", label: "Length, shortest first" },
      { value: "length-desc", label: "Length, longest first" },
      { value: "reverse", label: "Reverse the current order" },
      { value: "shuffle", label: "Random shuffle" },
    ],
  },
  { type: "toggle", key: "ignoreCase", label: "Ignore case", default: true },
  { type: "toggle", key: "ignoreEdgeSpaces", label: "Ignore spaces at the start and end", default: true },
  { type: "toggle", key: "removeDuplicates", label: "Remove duplicate lines", default: false },
  { type: "toggle", key: "removeEmpty", label: "Remove empty lines", hint: "Blank lines would otherwise sort to the top.", default: true },
];

function randomSeed(): number[] {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)));
}

export default function SortLines() {
  const [seed, setSeed] = useState<number[]>([1, 2, 3, 4]);
  useAfterMount(() => setSeed(randomSeed()));

  const transform = (input: string, o: Values) => {
    const r = sortLines(input, {
      mode: str(o, "mode", "az") as SortMode,
      ignoreCase: bool(o, "ignoreCase"),
      ignoreEdgeSpaces: bool(o, "ignoreEdgeSpaces"),
      removeDuplicates: bool(o, "removeDuplicates"),
      removeEmpty: bool(o, "removeEmpty"),
      seed,
    });
    const stats = [
      { label: "Lines in", value: r.before },
      { label: "Lines out", value: r.after },
      { label: "Duplicates removed", value: r.duplicatesRemoved },
      { label: "Empty lines removed", value: r.emptyRemoved },
    ];
    const info = r.withoutNumber > 0 ? `${r.withoutNumber} ${r.withoutNumber === 1 ? "line has" : "lines have"} no number and ${r.withoutNumber === 1 ? "was" : "were"} placed last.` : undefined;
    return { output: r.text, stats, info };
  };

  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="sort-lines"
      sample={"banana\nApple\ncherry\nfile10\nfile2\ndate\n\napple\nElderberry"}
      mono
      outputFilename="sorted-lines.txt"
      renderExtra={(_, o) =>
        str(o, "mode") === "shuffle" ? (
          <div>
            <Button variant="outline" onClick={() => setSeed(randomSeed())}>
              Shuffle again
            </Button>
          </div>
        ) : null
      }
    />
  );
}
