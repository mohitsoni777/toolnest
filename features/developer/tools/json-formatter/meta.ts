import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-001",
  slug: "json-formatter",
  studio: "developer",
  name: "JSON Formatter",
  title: "JSON Formatter & Validator – Beautify, Minify, Tree View",
  description: "Format, validate and minify JSON in your browser. Colored code with line numbers, a collapsible tree view, search, error line highlighting and Fix my JSON.",
  category: "JSON Tools",
  priority: "P0",
  icon: "FileJson",
  keywords: ["json formatter", "format json online", "beautify json", "json pretty print", "json validator", "json tree viewer", "minify json", "fix invalid json"],
  intro:
    "JSON Formatter checks your JSON as you type and shows it as indented, color-coded code or as a collapsible tree. If something is wrong it points to the exact line and column, marks that line in the editor and explains the problem in plain English; one click on Fix my JSON repairs common mistakes such as comments, trailing commas, single quotes and cut-off text. Numbers, escapes and key order are printed exactly as written, so big IDs are never rounded. Nothing leaves your browser.",
  howTo: [
    "Paste JSON into the left editor, drop a .json file onto it, or press Upload. Sample loads an example.",
    "Pick Beautify or Minify, then an indent (2, 3, 4 spaces or tab). Turn on Sort keys if you want keys in A to Z order.",
    "Read the result in the Code tab, which has line numbers and Wrap, or switch to the Tree tab and open or close nodes with the mouse or the arrow keys.",
    "Type in the Search box to highlight keys and values, then use Previous and Next (or Enter) to jump between matches.",
    "If the JSON is invalid, read the line and column in the message, or press Fix my JSON and check the repaired text.",
    "Copy the result, download it as a .json file, or press Use as input to keep editing it.",
  ],
  faq: [
    {
      q: "How does it find the error line and column?",
      a: "It reads your text with its own strict JSON parser, which knows the exact position of every character. When it hits a problem it reports the line and column (both start at 1), underlines that line in the editor and adds a hint, for example that a comma is missing or a key needs double quotes.",
    },
    {
      q: "What does Fix my JSON change?",
      a: "It repairs the usual hand-written mistakes: it removes comments and trailing commas, turns single quotes into double quotes, quotes bare keys, adds missing closing brackets and converts Python-style True, False and None. Always read the repaired text, because a guess about cut-off data can be wrong. You can undo the fix with one click.",
    },
    {
      q: "Will formatting change my numbers or key order?",
      a: "No. The text is printed from the parsed structure but number literals such as 1.0, 1e5 or 12345678901234567890 are kept as written, and keys keep their original order, even keys that look like integers. Sorting keys is an option you turn on yourself.",
    },
    {
      q: "What is the difference between the Code and Tree tabs?",
      a: "Code shows the formatted text with colors, line numbers, word wrap and fold arrows in the gutter. Tree shows the same data as nested nodes you can open and close, with the JSON path of the selected node ready to copy. Search works in both.",
    },
    {
      q: "Does it handle large files?",
      a: "Files up to 20 MB can be loaded. Long results are drawn in windows so scrolling stays smooth, and above about 1.5 million characters the page formats only when you press Ctrl or Cmd plus Enter instead of on every keystroke. Very large results turn off colors to stay fast.",
    },
    {
      q: "Is my JSON sent to a server?",
      a: "No. Parsing, formatting, searching and repairing all run in your browser, and your text is not saved anywhere. Only your option choices are remembered on this device.",
    },
  ],
  examples: [
    {
      title: "A typical mistake",
      body: "{'name': 'Ada', langs: ['en', 'fr',],}\n\nThe formatter reports: Line 1, column 2 — Property names must use double quotes. Fix my JSON turns it into valid, indented JSON.",
    },
  ],
  privacy: "local",
});
