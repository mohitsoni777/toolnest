import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-002",
  slug: "json-validator",
  studio: "developer",
  name: "JSON Validator",
  title: "JSON Validator – Check JSON with Line and Column Errors",
  description: "Check whether JSON is valid. See the exact line, column and a plain-English reason for any error, plus duplicate keys, then copy or download a report.",
  category: "JSON Tools",
  priority: "P0",
  icon: "ShieldCheck",
  keywords: ["json validator", "validate json", "json checker", "json lint", "check json syntax", "json error line number", "find json error"],
  intro:
    "JSON Validator tells you whether your text is valid JSON under the strict standard (RFC 8259) and, if it is not, exactly where it breaks: the line, the column, a short excerpt with a caret and an explanation such as a missing comma or a key without double quotes. For valid JSON it also reports the root type, size, depth and counts, and warns about duplicate keys and numbers that are too precise for JavaScript. You can copy the result or download it as a text, Markdown or JSON report.",
  howTo: [
    "Paste your JSON into the editor, press Paste to read it from the clipboard, or drop a .json file onto the box.",
    "The verdict appears at once: a green Valid JSON card, or a red card with the line, column and reason.",
    "For an error, the offending line is highlighted in the editor and a short excerpt shows the spot with a caret.",
    "Press Fix my JSON to repair common mistakes, check the repaired text, and Undo fix if you do not like it.",
    "Choose Text, Markdown or JSON and press Copy report or Download report to share the result.",
  ],
  faq: [
    {
      q: "What counts as valid JSON here?",
      a: "Text that follows RFC 8259: double-quoted strings and keys, no comments, no trailing commas, numbers without leading zeros or plus signs, and the literals true, false and null in lowercase. A document may be any single value, so a bare number or string is valid too.",
    },
    {
      q: "Why is the error sometimes reported after the real mistake?",
      a: "A parser can only tell something is wrong when it reaches a character that cannot be right. A missing comma between two properties is reported at the start of the second property, and a missing closing bracket is reported where the text ends. The message and excerpt help you look just before the position.",
    },
    {
      q: "Does it find duplicate keys?",
      a: "Yes. JSON.parse in browsers silently keeps the last value of a repeated key, which hides mistakes. Each repeated key is listed as a warning with its path and position, while the document itself still counts as valid because the standard allows it.",
    },
    {
      q: "What is the number precision warning?",
      a: "JavaScript stores numbers as 64-bit floats, so integers above 9007199254740991 and decimals with more than 17 significant digits are rounded when parsed. The text is still valid JSON, but an app that reads it with JSON.parse would see a slightly different number, so the validator flags it.",
    },
    {
      q: "Does it validate against a JSON Schema?",
      a: "No. This tool checks syntax only, meaning that the text is well-formed JSON. It does not check that required properties exist or that types match a schema.",
    },
    {
      q: "Is my data uploaded?",
      a: "No. Validation runs entirely in your browser and your text is not stored. The optional report is generated on your device and downloaded as a file.",
    },
  ],
  examples: [
    {
      title: "A missing comma",
      body: '{\n  "name": "Ada"\n  "age": 36\n}\n\nResult: Invalid at line 3, column 3 — Expected "," or "}" after the value but found a double quote. Separate properties with commas.',
    },
  ],
  privacy: "local",
});
