import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-005",
  slug: "case-converter",
  studio: "text",
  name: "Case Converter",
  title: "Case Converter – UPPER, lower, Title, camelCase, snake_case & more",
  description:
    "Convert text to UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case and more. Instant and private.",
  category: "Text Transformation",
  priority: "P0",
  icon: "CaseSensitive",
  keywords: ["case converter", "uppercase to lowercase", "title case converter", "sentence case", "camelcase converter", "snake case converter", "kebab case"],
  intro:
    "Change the letter case of any text in one click. Writers can fix headings with proper Title Case or tidy shouting text into Sentence case, and developers can turn phrases into camelCase, PascalCase, snake_case, kebab-case or CONSTANT_CASE identifiers. Identifier styles convert line by line, so you can paste a whole list of names at once.",
  howTo: [
    "Paste or type your text, or upload a .txt file.",
    "Choose the case you want from the list.",
    "The converted text appears instantly on the right.",
    "Copy it, download it, or use it as new input to convert again.",
  ],
  faq: [
    {
      q: "What is the difference between Title Case and Sentence case?",
      a: "Title Case capitalizes the main words of a heading and keeps short words like “of”, “the” and “and” lowercase in the middle. Sentence case only capitalizes the first letter of each sentence, like normal writing.",
    },
    {
      q: "How does camelCase handle acronyms like HTTP?",
      a: "Acronyms are treated as one word, so “HTTP response code” becomes httpResponseCode in camelCase and HttpResponseCode in PascalCase, which matches most style guides.",
    },
    {
      q: "Can I convert many variable names at once?",
      a: "Yes. For camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE, dot.case and path/case, each line is converted separately, so a list of names stays a list.",
    },
    {
      q: "Does it work with accented letters and other languages?",
      a: "Yes. Upper and lower case use your browser's Unicode rules, so letters like é, ü or Greek and Cyrillic characters convert correctly.",
    },
  ],
  privacy: "local",
});
