import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-003",
  slug: "json-compare",
  studio: "developer",
  name: "JSON Compare",
  title: "Compare JSON Files and Ignore Key or Array Order",
  description: "Diff two JSON files side by side. Ignore key or array order, see which values changed by JSON path, and export the differences. Both files stay in your browser.",
  category: "JSON Tools",
  priority: "P0",
  icon: "GitCompare",
  keywords: ["json compare", "json diff", "compare json online", "json difference", "diff two json files", "json diff checker", "compare json ignore order"],
  intro:
    "JSON Compare shows exactly what changed between two JSON documents. Paste an original and a changed version and you get a side-by-side or inline diff with the changed words highlighted, plus a list of every added, removed and changed value by JSON path, such as $.user.roles[1]. Because both documents are parsed first, you can ignore formatting, key order and even array order so that only real data changes are flagged. Everything runs in your browser.",
  howTo: [
    "Paste the original JSON into the left box and the changed JSON into the right box. You can also drop files onto the boxes or use Upload.",
    "Choose what to ignore: formatting (whitespace and indentation), key order, or array order. The diff updates as you type.",
    "Read the summary line, then pick Side by side, Inline or Changes. Changes lists each difference with its JSON path and the old and new value.",
    "Use Hide unchanged lines to focus on the differences, and Swap to exchange the two documents.",
    "Choose Unified diff, Change list (text) or Change list (JSON), then Copy or Download the diff.",
  ],
  faq: [
    {
      q: "What does Ignore formatting do?",
      a: "Both documents are parsed and printed again with the same 2-space indentation before they are compared, so spaces, tabs, line breaks and the style of numbers like 1.0 and 1 do not show up as differences. Turn it off to compare the text exactly as you typed it, line by line.",
    },
    {
      q: "What do Ignore key order and Ignore array order mean?",
      a: "JSON objects are unordered by definition, so with Ignore key order on, keys are sorted before comparing and a reordered object counts as identical. Arrays are ordered, so Ignore array order is off by default; when you turn it on, items are sorted by their content, which suits lists of IDs or tags where position has no meaning.",
    },
    {
      q: "How are the changes counted?",
      a: "Each added key or array item, removed key or array item, and changed value counts once, at the deepest path where it differs. Replacing a whole object with a string counts as one change at that path. A key order difference is listed separately as reordered.",
    },
    {
      q: "What is in the unified diff download?",
      a: "It is a standard unified diff, as produced by git diff, with three lines of context around each change. Lines starting with a minus sign exist only in the original and lines starting with a plus sign exist only in the changed version.",
    },
    {
      q: "Does it merge or resolve conflicts?",
      a: "No. It only shows differences. To apply a change, edit the JSON in the box and the comparison updates immediately.",
    },
    {
      q: "Is my JSON uploaded anywhere?",
      a: "No. Parsing and comparing happen in your browser and nothing is stored. If one document is invalid, the error names the side, the line and the column so you can fix it first.",
    },
  ],
  examples: [
    {
      title: "Compare two API responses when tags arrive in a different order",
      body: "Paste {\"tags\":[\"red\",\"blue\"],\"count\":2} on the left and {\"tags\":[\"blue\",\"red\"],\"count\":3} on the right. Turn on Ignore formatting and Ignore array order. In Changes, only $.count should change, from 2 to 3. Leave array order on its default setting when positions matter, such as steps in a recipe.",
    },
    {
      title: "Spot the change",
      body: 'Original: {"name":"Ada","roles":["admin"],"active":true}\nChanged:  {"name":"Ada","roles":["admin","editor"],"active":false}\n\nChanges: + $.roles[1]: "editor" and ~ $.active: true -> false.',
    },
  ],
  privacy: "local",
});
