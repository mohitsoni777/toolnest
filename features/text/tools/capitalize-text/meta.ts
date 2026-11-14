import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-006",
  slug: "capitalize-text",
  studio: "text",
  name: "Capitalize Text",
  title: "Capitalize Text – Words, Sentences & Headline Title Rules",
  description:
    "Capitalize every word, the start of each sentence or line, or format headlines with AP, APA, Chicago and MLA title rules. Keeps brands like iPhone intact.",
  category: "Text Transformation",
  priority: "P0",
  icon: "ALargeSmall",
  keywords: ["capitalize text", "capitalize first letter of each word", "capitalize sentences", "title capitalization tool", "headline capitalizer", "ap style title case", "chicago title case", "capitalize first letter of every line"],
  intro:
    "Capitalize Text fixes capital letters without flattening your writing. Capitalize each word, the first letter of each sentence or line, or format a headline with the small-word rules of AP and APA, Chicago and MLA, or a basic style. It leaves words that already have capitals inside, such as iPhone or NASA, as typed, lets you list brand names to keep exactly, and can repair text typed in all capitals.",
  howTo: [
    "Paste or type your text, or upload a .txt file.",
    "Choose what to capitalize: each word, sentences, lines or a title.",
    "For titles, pick a style. For words, you can keep small words like “of” and “the” lowercase.",
    "List any brand names or terms to keep exactly as typed, for example eBay, iPhone.",
    "Copy or download the result. The message below the boxes tells you how many words changed.",
  ],
  faq: [
    {
      q: "How is this different from the Case Converter?",
      a: "Case Converter changes the whole text into a fixed case style such as Title Case or camelCase. Capitalize Text only adds capitals where they belong, keeps names and acronyms, offers editorial title styles, and works on sentences and lines.",
    },
    {
      q: "What is the difference between the title styles?",
      a: "AP and APA lowercase articles, short conjunctions and prepositions of three letters or fewer, so “through” and “with” are capitalized. Chicago and MLA lowercase every preposition, so it becomes “A Walk through the Park”. Basic only lowercases a, an, the, and, but, or and nor. All styles capitalize the first and last word and the word after a colon.",
    },
    {
      q: "Will it break acronyms and brand names?",
      a: "No. Words with capitals inside, such as NASA, iPhone or McDonald’s, stay as typed, and you can list others under keep as typed. If the whole text is in capitals, it is treated as shouted text and fixed instead.",
    },
    {
      q: "Does sentence mode lowercase the rest of my text?",
      a: "Only if you turn on the option to lowercase everything first. By default it only capitalizes the first letter after . ! ? and line breaks, so names in the middle of a sentence are untouched. It can also change a lone “i” to “I”.",
    },
    {
      q: "Is my text uploaded?",
      a: "No. The text is processed in your browser and saved only on this device so it is there when you return.",
    },
  ],
  examples: [
    {
      title: "Headline in AP style",
      body: "the lord of the rings: a journey through middle-earth → The Lord of the Rings: A Journey Through Middle-Earth",
    },
  ],
  privacy: "local",
});
