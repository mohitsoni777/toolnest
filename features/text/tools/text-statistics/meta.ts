import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-004",
  slug: "text-statistics",
  studio: "text",
  name: "Text Statistics",
  title: "Text Statistics – Word Frequency, Sentence Length & Readability",
  description:
    "Analyze text in depth: word frequency, vocabulary size, lexical density, sentence lengths, repeated words, keyword counts and readability scores.",
  category: "Analysis",
  priority: "P0",
  icon: "ChartNoAxesColumn",
  keywords: ["text statistics", "word frequency counter", "text analyzer", "lexical density calculator", "vocabulary size", "average sentence length", "repeated words checker", "text analysis tool"],
  intro:
    "Text Statistics goes beyond a word count. It shows how many different words you use, how varied and dense your vocabulary is, how long your sentences are (with the longest and shortest quoted), which words you use most, how often chosen keywords appear, and which words are accidentally repeated back to back. For English text it also gives Flesch reading ease and grade level. Use it to edit essays, check content for SEO, or study a writing sample, all in your browser.",
  howTo: [
    "Paste or type your text, or upload a .txt file.",
    "Choose how many top words to list and whether to skip common words such as the and of.",
    "Optionally type keywords or phrases, separated by commas, to track how often each one appears.",
    "Read the overview, sentence, vocabulary and readability sections, then the word frequency table.",
    "Check the back-to-back repeats list for typos, then copy the report or download the frequency list as CSV.",
  ],
  faq: [
    {
      q: "What is lexical density and how is it estimated here?",
      a: "Lexical density is the share of words that carry meaning (nouns, verbs, adjectives, adverbs) rather than grammar (the, of, and). Without a grammar tagger, this tool treats common English function words as grammar words and everything else as content words, so it is an estimate for English text.",
    },
    {
      q: "What do vocabulary size and lexical diversity mean?",
      a: "Vocabulary size is the number of different words used, ignoring capitalization. Lexical diversity is that number divided by the total words. It falls as texts get longer, so compare texts of similar length.",
    },
    {
      q: "How are the readability scores calculated?",
      a: "Flesch reading ease is 206.835 minus 1.015 times words per sentence minus 84.6 times syllables per word. The Flesch-Kincaid grade is 0.39 times words per sentence plus 11.8 times syllables per word minus 15.59. Syllables are estimated, so treat scores as a guide. They are shown only for text that is mostly English.",
    },
    {
      q: "What are back-to-back repeats?",
      a: "They are the same word twice in a row, such as “the the”, which is usually a typing slip. A few are legitimate, for example “had had”, so check the quoted context before you fix them.",
    },
    {
      q: "How does keyword tracking work?",
      a: "Each keyword or phrase you enter is matched whole-word and without regard to capitalization anywhere in the text, and its share is its count times its length in words divided by all words.",
    },
    {
      q: "Is my text uploaded?",
      a: "No. All analysis runs in your browser and the text stays on your device.",
    },
  ],
  privacy: "local",
});
