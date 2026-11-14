import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-016",
  slug: "slug-generator",
  studio: "text",
  name: "Slug Generator",
  title: "Slug Generator – Turn Titles into Clean, SEO-Friendly URL Slugs",
  description:
    "Turn titles into clean URL slugs: lowercase, symbols removed, accents fixed, custom separators, optional Unicode letters, stop words and length limit.",
  category: "SEO",
  priority: "P0",
  icon: "Link",
  keywords: ["slug generator", "url slug generator", "seo friendly url", "title to slug", "permalink generator", "slugify text", "kebab case url", "remove special characters from url"],
  intro:
    "A slug is the readable last part of a web address, such as hello-world in example.com/blog/hello-world. This tool converts any title into a clean slug: it lowercases the text, removes symbols and apostrophes, replaces spaces with a separator you choose, and turns accented letters into plain English letters. It can also keep letters from other scripts such as Hindi or Chinese, drop filler words like “the” and “of”, and cap the length at a whole word. Paste several titles, one per line, to get one slug per line.",
  howTo: [
    "Type or paste a title, or several titles with one per line.",
    "Choose a separator: hyphen, underscore, dot, none, or your own.",
    "Pick how to treat letters: English letters only, keep accents, or keep every script.",
    "Optionally turn on stop word removal and set a maximum length to keep slugs short.",
    "Copy the slugs, or download them as a text file.",
  ],
  faq: [
    {
      q: "Should I use hyphens or underscores in URLs?",
      a: "Hyphens. Google's documentation recommends separating words in URLs with hyphens, because it treats a hyphen as a word separator, while underscores can join words together. Underscores are fine for file names and database keys.",
    },
    {
      q: "How long should a slug be?",
      a: "Short and descriptive, usually three to five words. There is no hard limit, but long URLs are harder to read and share and may be shortened in search results. Use the maximum length option to cut at a whole word.",
    },
    {
      q: "What happens to non-English letters?",
      a: "With “English letters only”, accented Latin letters become plain ones (é to e, ß to ss) and other scripts are dropped, with a message telling you how many characters were left out. Choose “Keep all letters” to keep scripts such as Hindi, Arabic, Cyrillic or Chinese; browsers show them correctly, though the address is percent-encoded when copied.",
    },
    {
      q: "Should I remove stop words like “the” and “a”?",
      a: "It is optional. Removing them makes slugs shorter, for example “the-best-of-the-rest” becomes “best-rest”, but it can make them less natural. If every word is a stop word, the tool keeps them so you never get an empty slug.",
    },
    {
      q: "What happens to ampersands and apostrophes?",
      a: "An ampersand becomes the word “and” unless you switch that off, in which case it is dropped. Apostrophes are removed without splitting the word, so “don't” becomes “dont”.",
    },
  ],
  examples: [
    {
      title: "Title to slug",
      body: "“Crème Brûlée & Café: A Beginner's Guide (2026)” → creme-brulee-and-cafe-a-beginners-guide-2026",
    },
  ],
  privacy: "local",
});
