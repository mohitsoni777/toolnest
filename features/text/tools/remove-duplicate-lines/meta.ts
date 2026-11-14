import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-010",
  slug: "remove-duplicate-lines",
  studio: "text",
  name: "Remove Duplicate Lines",
  title: "Remove Duplicate Lines – Delete Repeated Lines & Count Duplicates",
  description:
    "Find and remove duplicate lines, keep the first or last copy, ignore case and spaces, and see which lines repeat and how often. Free and private.",
  category: "Cleaning",
  priority: "P0",
  icon: "CopyMinus",
  keywords: ["remove duplicate lines", "delete duplicate lines online", "remove repeated lines", "duplicate line remover", "unique lines", "dedupe list", "find duplicate lines", "remove duplicates from list"],
  intro:
    "Paste a list, a log or any text with one item per line and remove every repeated line in one step. Choose whether to keep the first or last copy of each line, ignore differences in capitalization or spaces, and keep or drop blank lines. A report lists each repeated line with how many times it appears, and a line-by-line view highlights what was kept and what was removed, so you can check the result before copying it.",
  howTo: [
    "Paste or type one item per line, or upload a .txt file.",
    "Choose to keep the first or the last copy of each repeated line.",
    "Switch on Ignore case if “Apple” and “apple” should match, and pick how to treat spaces.",
    "Read the totals, then open “Duplicates found” for counts or “Line by line” to see highlights.",
    "Copy or download the cleaned text.",
  ],
  faq: [
    {
      q: "What counts as a duplicate?",
      a: "Two lines that are identical after the comparison rules you choose. By default spaces at the start and end are ignored, so “apple” and “apple ” match, while “Apple” and “apple” are different until you turn on Ignore case.",
    },
    {
      q: "What do keep first and keep last do?",
      a: "Keep first leaves the earliest copy of each line in its original place. Keep last leaves the final copy instead, which is useful when later lines are newer. The order of the remaining lines is never changed.",
    },
    {
      q: "What happens to blank lines?",
      a: "Blank lines are not treated as duplicates of each other, so paragraph spacing survives. Turn on Remove blank lines to delete them all.",
    },
    {
      q: "Does it sort the lines?",
      a: "No, the original order is kept. Use the Sort Lines tool if you also want the list sorted, which has its own remove-duplicates option.",
    },
    {
      q: "How many lines can it handle?",
      a: "It compares lines in your browser using a hash lookup, so lists of hundreds of thousands of lines work. The line-by-line view shows only the first 500 lines to keep the page fast; the cleaned text always covers everything.",
    },
  ],
  examples: [
    {
      title: "Email list",
      body: "Five lines, “a@x.com, b@x.com, a@x.com, c@x.com, b@x.com”, become three: a@x.com, b@x.com, c@x.com, with a report that a@x.com and b@x.com appeared twice.",
    },
  ],
  privacy: "local",
});
