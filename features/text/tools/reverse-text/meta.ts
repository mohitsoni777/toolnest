import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-011",
  slug: "reverse-text",
  studio: "text",
  name: "Reverse Text",
  title: "Reverse Text – Reverse Letters, Words, Sentences or Paragraphs",
  description:
    "Reverse the letters of your text, the letters in each word, the order of words, sentences or paragraphs, or items split by any separator. Live and private.",
  category: "Text Transformation",
  priority: "P0",
  icon: "FlipHorizontal2",
  keywords: ["reverse text", "reverse string online", "reverse words", "reverse sentence order", "backwards text generator", "reverse letters in each word", "reverse paragraphs", "reverse list"],
  intro:
    "Reverse Text turns your text around in six ways: reverse every character so “Hello” becomes “olleH”, reverse only the letters inside each word, reverse the order of words, sentences or paragraphs, or reverse a list split by any separator such as a comma. Line breaks can stay in place so each line is reversed separately. Emoji, flags and accented letters stay intact because the tool reverses what you see, not raw code units.",
  howTo: [
    "Paste or type your text, or upload a .txt file.",
    "Pick what to reverse: characters, letters in each word, word order, sentence order, paragraph order or a custom separator.",
    "Choose whether line breaks stay in place so each line is reversed on its own.",
    "For a custom separator, type it, for example a comma and space; use \\n for a line break.",
    "Copy or download the result.",
  ],
  faq: [
    {
      q: "What is the difference between reversing characters and reversing words?",
      a: "Reversing characters flips the whole text, so “one two” becomes “owt eno”. Reversing word order swaps the words but keeps each one readable, so it becomes “two one”. “Letters in each word” reverses each word in place, so it becomes “eno owt”.",
    },
    {
      q: "Does it break emoji or accented letters?",
      a: "No. Text is split into user-perceived characters before reversing, so an emoji with skin tone, a flag or a letter with a combining accent is kept together instead of being scrambled.",
    },
    {
      q: "What does keeping line breaks in place do?",
      a: "With it on, each line is reversed on its own and the lines stay in their original order. With it off, the whole text is treated as one piece, so reversing characters also flips the order of the lines.",
    },
    {
      q: "How does sentence reversal split sentences?",
      a: "Sentences end at . ! ? or …, and abbreviations such as Dr. and initials are not treated as endings. Spacing between sentences stays where it was, and each sentence keeps its own punctuation.",
    },
    {
      q: "Can it reverse a comma-separated list?",
      a: "Yes. Choose the custom separator option, type a comma and a space, and “a, b, c” becomes “c, b, a”. Any separator works, including | or ; and \\n for one item per line.",
    },
  ],
  examples: [
    {
      title: "Four ways to reverse one sentence",
      body: "“The cat sat.” → characters: “.tas tac ehT” · letters in each word: “ehT tac .tas” · word order: “sat. cat The”.",
    },
  ],
  privacy: "local",
});
