import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-006",
  slug: "json-yaml-converter",
  studio: "developer",
  name: "JSON ⇄ YAML Converter",
  title: "JSON to YAML & YAML to JSON Converter – Auto Detect",
  description: "Convert JSON to YAML or YAML to JSON in your browser. It detects the format, shows line and column errors, and supports multi-document YAML and sorted keys.",
  category: "JSON Tools",
  priority: "P0",
  icon: "ArrowRightLeft",
  keywords: ["json to yaml", "yaml to json", "json yaml converter", "convert yaml to json online", "yaml converter", "kubernetes yaml to json", "openapi yaml to json"],
  intro:
    "This converter turns JSON into YAML and YAML into JSON. Leave it on Auto detect and it works out which one you pasted: valid JSON is converted to YAML, anything else is read as YAML 1.2 and written as JSON. Errors come with a line, a column and a short excerpt. YAML features such as anchors, aliases, merge keys and several documents separated by --- are handled, and long strings can be kept on one line. Conversion uses the js-yaml library in your browser, so nothing is uploaded.",
  howTo: [
    "Paste JSON or YAML into the left box, drop a .json, .yaml or .yml file onto it, or press Upload.",
    "Leave Direction on Auto detect, or force JSON to YAML or YAML to JSON.",
    "Set the YAML indent, the JSON indent (or Minified) and whether to sort keys.",
    "Read the converted text on the right. Collapse parts of it with the arrows in the gutter if it is long.",
    "Copy the result, download it with the right extension, or press Use as input to convert it back.",
  ],
  faq: [
    {
      q: "How does Auto detect decide between JSON and YAML?",
      a: "If the text is valid JSON it is treated as JSON. Text that starts with a brace or bracket and has quoted keys or a trailing comma is also treated as JSON, so you see a JSON error instead of a silent guess. Everything else is read as YAML. You can always override the choice with the Direction setting.",
    },
    {
      q: "Which YAML version and features are supported?",
      a: "It reads YAML 1.2 using the core schema, so true, false, null, integers and floats are typed, and 2024-01-15 stays a string. Anchors, aliases and merge keys (<<) are expanded, and multi-document files become a JSON array. Custom tags such as !!binary or !!set are not supported and produce an error.",
    },
    {
      q: "Is any information lost in conversion?",
      a: "Comments and anchors in YAML have no JSON equivalent, so they are dropped or expanded. JSON numbers larger than 9007199254740991 are rounded because the converter uses JavaScript numbers; a warning tells you when that happens. YAML .nan and .inf become null in JSON, with a warning.",
    },
    {
      q: "Why are some strings quoted in the YAML output?",
      a: "Strings that YAML could read as another type are quoted so they convert back unchanged. For example the string 'yes', 'null', '123' or 'no' is written with quotes, as are keys like n or y, which older YAML parsers read as booleans.",
    },
    {
      q: "Does it convert YAML files with several documents?",
      a: "Yes. Documents separated by --- are returned as a JSON array with one item per document. Converting that array back gives a single YAML list, not several documents.",
    },
    {
      q: "Is my data sent to a server?",
      a: "No. Detection and conversion run in your browser and your text is not saved. Only your option choices are remembered on this device.",
    },
  ],
  examples: [
    {
      title: "JSON to YAML",
      body: '{"service":"api","ports":[80,443],"debug":false}\n\nBecomes:\nservice: api\nports:\n  - 80\n  - 443\ndebug: false',
    },
  ],
  privacy: "local",
});
