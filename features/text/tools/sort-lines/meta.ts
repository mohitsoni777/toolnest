import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-009",
  slug: "sort-lines",
  studio: "text",
  name: "Sort Lines",
  title: "Sort Lines – Alphabetical, Numeric & Natural Sort, Shuffle, Reverse",
  description:
    "Sort lines A to Z or Z to A, by number, in natural order or by length, remove duplicates, reverse the list or shuffle it randomly. Free and private.",
  category: "Editing",
  priority: "P0",
  icon: "ArrowDownAZ",
  keywords: ["sort lines", "sort lines alphabetically", "alphabetize list", "sort text lines online", "numeric sort lines", "natural sort", "shuffle lines", "reverse lines"],
  intro:
    "Paste a list with one item per line and put it in order. Sort alphabetically in either direction, numerically by the first number on each line, in natural order so file2 comes before file10, or by line length. You can also reverse the list or shuffle it randomly, ignore capitalization, drop duplicates and blank lines in the same step, and sort in the order rules of your own language. The original text of each line is never changed.",
  howTo: [
    "Paste one item per line, or upload a .txt file.",
    "Choose how to sort: A to Z, Z to A, numeric, natural, by length, reverse order or random shuffle.",
    "Switch Ignore case on or off, and choose whether to remove duplicate and empty lines.",
    "For a shuffle, press “Shuffle again” until you like the order.",
    "Check the line counts, then copy or download the sorted list.",
  ],
  faq: [
    {
      q: "How does numeric sorting work?",
      a: "Each line is sorted by the first number found in it, so “10 apples” sorts after “2 pears”. Thousands commas, decimals and a leading minus sign are understood. Lines with no number are placed last in alphabetical order and counted for you.",
    },
    {
      q: "What is natural sort order?",
      a: "Natural order compares runs of digits as numbers, so file2 comes before file10 and Chapter 9 before Chapter 10. Plain A to Z compares character by character and puts file10 before file2.",
    },
    {
      q: "Are accented and non-English letters sorted correctly?",
      a: "Alphabetical order uses your browser's language rules, so é sorts next to e and letters follow your locale's conventions. The text of each line is left exactly as you typed it.",
    },
    {
      q: "Is the shuffle truly random?",
      a: "The starting point of each shuffle comes from your browser's secure random generator, and the lines are then mixed with a Fisher-Yates shuffle. It is fine for ordering lists and picking names, but do not use it for lotteries or security.",
    },
    {
      q: "What does Ignore case do?",
      a: "With it on, “apple” and “Apple” are treated as equal when sorting and when removing duplicates. With it off, lowercase letters come before uppercase ones when the words are otherwise the same.",
    },
    {
      q: "Why are blank lines removed by default?",
      a: "Blank lines would otherwise gather at the top of the sorted list. Turn off Remove empty lines to keep them.",
    },
  ],
  examples: [
    {
      title: "Natural vs alphabetical",
      body: "file10, file2, file1 sorts to file1, file10, file2 in A to Z, but to file1, file2, file10 in natural order.",
    },
  ],
  privacy: "local",
});
