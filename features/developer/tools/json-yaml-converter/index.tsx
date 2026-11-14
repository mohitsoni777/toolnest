"use client";

import type { FieldDef } from "@/components/tool-kit";
import { CodeTool } from "../../_shared/developer-p0w2-1/code-tool";
import { convertJsonYaml, optionsFromValues } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "direction",
    label: "Direction",
    default: "auto",
    width: "full",
    options: [
      { value: "auto", label: "Auto detect" },
      { value: "json-to-yaml", label: "JSON → YAML" },
      { value: "yaml-to-json", label: "YAML → JSON" },
    ],
  },
  {
    type: "select",
    key: "yamlIndent",
    label: "YAML indent",
    default: "2",
    options: [
      { value: "2", label: "2 spaces" },
      { value: "4", label: "4 spaces" },
    ],
  },
  {
    type: "select",
    key: "jsonIndent",
    label: "JSON indent",
    default: "2",
    options: [
      { value: "2", label: "2 spaces" },
      { value: "4", label: "4 spaces" },
      { value: "tab", label: "Tab" },
      { value: "0", label: "Minified" },
    ],
  },
  {
    type: "select",
    key: "lineWidth",
    label: "Long YAML strings",
    default: "off",
    options: [
      { value: "off", label: "Keep on one line" },
      { value: "80", label: "Wrap at 80 columns" },
    ],
  },
  { type: "toggle", key: "sortKeys", label: "Sort keys A to Z", default: false },
];

const SAMPLE = `# Service configuration
service: api
replicas: 3
image: registry.example.com/api:1.4.2
env:
  LOG_LEVEL: info
  FEATURE_FLAGS: [beta, dark-mode]
ports:
  - 80
  - 443
healthcheck:
  path: /health
  interval: 30
  enabled: true
`;

const run = (input: string, v: Record<string, unknown>) => convertJsonYaml(input, optionsFromValues(v));

export default function JsonYamlConverter() {
  return (
    <CodeTool
      storageKey="json-yaml-converter"
      options={options}
      inputLabel="JSON or YAML"
      outputLabel="Converted"
      outputLang="yaml"
      sample={SAMPLE}
      run={run}
      outputFilename="converted.txt"
      accept=".json,.yaml,.yml,.txt,text/*"
      actionLabel="Convert"
      placeholder="Paste JSON or YAML here, or drop a file onto this box…"
      idleHint="The converted text appears here."
    />
  );
}
