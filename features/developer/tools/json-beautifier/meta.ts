import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-005",
  slug: "json-beautifier",
  studio: "developer",
  name: "JSON Beautifier",
  title: "JSON Beautifier – Make Minified JSON Readable Online",
  description: "Turn compressed JSON into clean, indented, color-coded text. Pick the indent, sort keys, keep short arrays on one line and see line numbers.",
  category: "JSON Tools",
  priority: "P0",
  icon: "Braces",
  keywords: ["json beautifier", "beautify json", "json pretty print", "unminify json", "format minified json", "json indent", "make json readable"],
  intro:
    "JSON Beautifier turns a single-line or minified JSON payload into readable, indented text with color-coded keys, strings and numbers. It reads your text with a strict JSON parser, so a missing comma or quote is reported with its line and column instead of being guessed at. Numbers, string escapes and key order are written back exactly as you typed them, so a big ID like 12345678901234567890 is never rounded. Everything runs in your browser.",
  howTo: [
    "Paste your JSON into the left box, drop a .json file onto it, or press Upload. The Sample button loads an example.",
    "Choose an indent: 2, 3, 4 or 8 spaces, or a tab. The result updates as you type.",
    "Turn on Sort keys, Keep short arrays on one line or Show readable characters if you want them.",
    "Use Collapse all, Expand all or the arrows in the gutter to fold parts of the result, and Wrap for long lines.",
    "Copy the result, download it as a .json file, or press Use as input to keep working on it.",
  ],
  faq: [
    {
      q: "What is the difference between beautifying and formatting JSON?",
      a: "They mean the same thing here: adding line breaks and indentation so a person can read the data. This page is tuned for compressed input: it has a compact-arrays option and a readable-characters option. The JSON Formatter adds a tree view and search.",
    },
    {
      q: "Does beautifying change my data?",
      a: "No. Only whitespace is added. Numbers like 1.0 or 12345678901234567890, string escapes such as \\u00e9 and the order of keys stay as written. The only exceptions are options you turn on yourself: Sort keys and Show readable characters.",
    },
    {
      q: "What does Keep short arrays on one line do?",
      a: "Arrays and objects that hold only simple values, like [1, 2, 3] or {\"x\": 1, \"y\": 2}, stay on one line when they fit within 80 characters. Anything that contains other arrays or objects is still spread over several lines.",
    },
    {
      q: "Why does it say my JSON is invalid when it works in my code?",
      a: "The parser follows the JSON standard (RFC 8259). Comments, single quotes, unquoted keys, trailing commas and values like undefined or NaN are not allowed. The error shows the line and column, and Fix my JSON can rewrite most of these problems for you.",
    },
    {
      q: "Is my JSON uploaded anywhere?",
      a: "No. Parsing and printing happen in your browser. Nothing is sent to a server, and your text is not saved. Only your option choices are remembered on this device.",
    },
  ],
  examples: [
    {
      title: "Minified input",
      body: '{"name":"Ada","langs":["en","fr"],"active":true}\n\nBecomes (2 spaces):\n{\n  "name": "Ada",\n  "langs": [\n    "en",\n    "fr"\n  ],\n  "active": true\n}',
    },
  ],
  privacy: "local",
});
