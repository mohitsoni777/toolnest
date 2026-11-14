import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-004",
  slug: "json-minifier",
  studio: "developer",
  name: "JSON Minifier",
  title: "JSON Minifier – Compress JSON and See the Size Saved",
  description: "Strip spaces and line breaks from JSON to make it smaller, with a live preview, exact size savings and an option to copy it as an escaped string.",
  category: "JSON Tools",
  priority: "P0",
  icon: "Minimize2",
  keywords: ["json minifier", "minify json", "compress json", "json minify online", "remove whitespace from json", "json to one line", "stringify json"],
  intro:
    "JSON Minifier removes every space, tab and line break that is not part of a value, so API payloads, config files and fixtures take fewer bytes. Your text is checked with a strict JSON parser first, then only whitespace is removed: numbers such as 1.0 or 12345678901234567890, string escapes and the order of keys come out exactly as they went in. You see the original size, the minified size and the percentage saved as you type.",
  howTo: [
    "Paste your JSON into the left box, drop a .json file onto it, or press Upload.",
    "The minified result appears on the right straight away, with the bytes saved shown underneath.",
    "Optional: turn on Sort keys, Escape non-ASCII characters, or Copy as an escaped string to paste it into code.",
    "Press Copy or Download to take the result, or Use as input to run it through again.",
    "If the JSON is invalid, read the line and column in the message, or press Fix my JSON to repair common problems.",
  ],
  faq: [
    {
      q: "Does minifying change my data?",
      a: "No. Only whitespace outside strings is removed. Values, string contents, number formatting and key order stay exactly as written. Sort keys and Escape non-ASCII are separate options that you turn on yourself.",
    },
    {
      q: "How much smaller will my JSON get?",
      a: "It depends on how much indentation it had. Pretty-printed JSON with 2-space indentation usually shrinks by 20 to 40 percent. JSON that is already one line only shrinks by the spaces after colons and commas. The page shows the exact numbers for your text.",
    },
    {
      q: "What does Copy as an escaped string do?",
      a: "It wraps the minified JSON in double quotes and escapes the quotes and backslashes inside, so you can paste it as a string literal in JavaScript, Java, Python or a shell script. The result is the same as running JSON.stringify on the minified text.",
    },
    {
      q: "Can it minify JSON with comments or trailing commas?",
      a: "Not directly, because those are not valid JSON. The error message points to the exact spot, and the Fix my JSON button removes comments, trailing commas and single quotes. After the fix you can minify the repaired text.",
    },
    {
      q: "Is there a size limit, and is anything uploaded?",
      a: "Nothing is uploaded: the work happens in your browser. Files up to 20 MB can be loaded. Above about 1.5 million characters the page waits for you to press the button instead of updating on every keystroke, to stay responsive.",
    },
  ],
  examples: [
    {
      title: "Before and after",
      body: '{\n  "id": 7,\n  "tags": ["a", "b"]\n}\n\nBecomes (14 bytes saved):\n{"id":7,"tags":["a","b"]}',
    },
  ],
  privacy: "local",
});
