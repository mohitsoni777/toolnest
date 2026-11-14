import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-014",
  slug: "find-and-replace",
  studio: "text",
  name: "Find & Replace",
  title: "Find & Replace – Search and Replace Text with Regex & Highlighting",
  description:
    "Find and replace text online with case-sensitive, whole-word and regex options, a live match counter, highlighted results, replace one or all, and undo.",
  category: "Editing",
  priority: "P0",
  icon: "Replace",
  keywords: ["find and replace", "find and replace text online", "search and replace tool", "regex replace online", "replace all", "whole word search", "case sensitive replace", "bulk text replace"],
  intro:
    "Search your text, see every match highlighted with a live counter, step through the matches, and replace them one at a time or all at once. Switch on case-sensitive or whole-word matching, or use regular expressions with capture groups such as $1 and escapes like \\n in the replacement. An optional preserve-case mode turns “Color” into “Colour” and “COLOR” into “COLOUR”. Undo and redo work for both typing and replacements, and nothing leaves your browser.",
  howTo: [
    "Paste or type your text into the editor, or upload a .txt file.",
    "Type what to find. Matches are highlighted in the preview and counted.",
    "Use Next and Previous to step through matches. The current match is shown in orange.",
    "Type the replacement, then press Replace to change the current match or Replace all to change every match.",
    "Use Undo if you change your mind, then copy or download the text.",
  ],
  faq: [
    {
      q: "How do I use regular expressions?",
      a: "Turn on Regex and type a JavaScript pattern, for example \\d{3}-\\d{4} for phone numbers or ^\\s+ for leading spaces. In the replacement, $1 is the first group, $& the whole match, $<name> a named group, \\n a line break and \\t a tab. Without Regex, both fields are plain literal text.",
    },
    {
      q: "How do I find or insert a line break?",
      a: "Turn on Regex and use \\n in the search or the replacement. For example, search \\n and replace with a comma and space to join lines into a list.",
    },
    {
      q: "What does whole word do?",
      a: "It only matches the search when it is not part of a longer word, so “cat” matches in “the cat sat” but not in “concatenate”. It understands letters and digits from any language, not only English.",
    },
    {
      q: "What does preserve case do?",
      a: "When the found text is ALL CAPS the replacement is made all caps, when it starts with a capital the replacement starts with a capital, and otherwise your replacement is used as typed. It is useful for spelling changes such as color to colour.",
    },
    {
      q: "Can I undo a Replace all?",
      a: "Yes. Press Undo or Ctrl/Cmd+Z in the editor to step back through replacements and typing, and Redo or Ctrl/Cmd+Shift+Z to move forward again. The history lasts until you reload the page.",
    },
    {
      q: "Is my text uploaded?",
      a: "No. Searching and replacing run in your browser. The text is kept on this device so it is there when you come back, and Clear removes it.",
    },
  ],
  examples: [
    {
      title: "Swap first and last name",
      body: "With Regex on, find (\\w+) (\\w+) and replace with $2, $1 to turn “Ada Lovelace” into “Lovelace, Ada”.",
    },
  ],
  privacy: "local",
});
