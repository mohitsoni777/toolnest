import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-001",
  slug: "word-counter",
  studio: "text",
  name: "Word Counter",
  title: "Word Counter – Count Words, Characters, Sentences & Reading Time",
  description:
    "Count words, characters, sentences and paragraphs as you type, with reading time, speaking time and keyword density. Free, private and instant.",
  category: "Analysis",
  priority: "P0",
  icon: "Hash",
  keywords: ["word counter", "word count", "count words online", "character count", "keyword density checker", "essay word counter", "reading time calculator", "sentence counter"],
  intro:
    "Paste or type your text and see the word count update instantly, together with characters, characters without spaces, sentences, paragraphs, average word length, the longest and shortest word, estimated reading and speaking time, and a keyword density table. Students can check essay limits, bloggers can size posts, and SEO writers can spot over-used phrases. Everything runs in your browser, so your text is never uploaded.",
  howTo: [
    "Type or paste your text, or upload a .txt file. Use Sample to see an example.",
    "Read the totals under the box: words are the big number, with characters, sentences and paragraphs next to it.",
    "Optionally enter a word goal to see a progress bar and how many words you have left.",
    "Scroll to Keyword density to see your most repeated words or two- and three-word phrases.",
    "Copy the report, or download it as a text file or a CSV of keywords.",
  ],
  faq: [
    {
      q: "How does this tool count words?",
      a: "A word is any run of characters between spaces that contains a letter or a digit, so “well-known” and “don’t” are one word each, and a lone dash is not counted. Chinese and Japanese text is counted per character, the way Microsoft Word counts Asian characters.",
    },
    {
      q: "Why is my count different from Word or Google Docs?",
      a: "Small differences come from how numbers, symbols, hyphens and line breaks are treated. This tool ignores stand-alone punctuation such as a dash between spaces, which Microsoft Word counts as a word, so totals can differ by a few words.",
    },
    {
      q: "How are reading and speaking time estimated?",
      a: "Reading time uses 238 words per minute, the average silent reading speed of adults for non-fiction found in a 2019 review of studies by Marc Brysbaert. Speaking time uses 130 words per minute, a comfortable pace for a talk. Use the Reading Time Calculator for other speeds.",
    },
    {
      q: "How is keyword density calculated?",
      a: "Density is the number of times a word or phrase appears divided by the total number of words, times 100. With “Ignore common words” on, words like the, and and of are left out of the list, and phrases cannot start or end with one. Only keywords used at least twice are listed.",
    },
    {
      q: "What counts as a paragraph or a sentence?",
      a: "Every non-empty line is a paragraph, like pressing Enter in a word processor. Sentences end at . ! ? or … followed by a space, and the counter skips common abbreviations such as Dr. and e.g., initials and decimals like 3.14.",
    },
    {
      q: "Is my text sent anywhere?",
      a: "No. Counting happens in your browser. The text you type is kept only on this device so it is still there when you come back, and the Clear button removes it.",
    },
  ],
  examples: [
    {
      title: "Essay limit check",
      body: "A 500-word essay has about 2,800 characters, takes roughly 2 minutes to read at 238 words per minute and about 4 minutes to read aloud at 130 words per minute.",
    },
  ],
  privacy: "local",
});
