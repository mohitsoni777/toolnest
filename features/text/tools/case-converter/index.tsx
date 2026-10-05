"use client";

import { TextTool, str, type FieldDef, type Values } from "@/components/tool-kit";
import { convertCase, type CaseKind } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "kind",
    label: "Convert to",
    default: "title",
    width: "full",
    options: [
      { value: "upper", label: "UPPERCASE" },
      { value: "lower", label: "lowercase" },
      { value: "title", label: "Title Case" },
      { value: "sentence", label: "Sentence case" },
      { value: "camel", label: "camelCase" },
      { value: "pascal", label: "PascalCase" },
      { value: "snake", label: "snake_case" },
      { value: "kebab", label: "kebab-case" },
      { value: "constant", label: "CONSTANT_CASE" },
      { value: "dot", label: "dot.case" },
      { value: "path", label: "path/case" },
      { value: "alternating", label: "aLtErNaTiNg cAsE" },
      { value: "inverse", label: "iNVERSE cASE" },
    ],
  },
];

const transform = (input: string, o: Values) => convertCase(input, str(o, "kind", "title") as CaseKind);

export default function CaseConverter() {
  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="case-converter"
      sample={"the quick brown fox jumps over the lazy dog\nuserAccountId\nHTTP response code"}
      outputFilename="converted.txt"
    />
  );
}
