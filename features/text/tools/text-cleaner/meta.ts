import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-017",
  slug: "text-cleaner",
  studio: "text",
  name: "Text Cleaner",
  title: "Text Cleaner – Remove Hidden Characters, Extra Spaces & Empty Lines",
  description:
    "Clean messy pasted text in one step: remove invisible characters, non-breaking spaces, tabs, extra spaces, empty and duplicate lines, and normalize Unicode.",
  category: "Cleaning",
  priority: "P0",
  icon: "SprayCan",
  keywords: ["text cleaner", "clean text online", "remove invisible characters", "remove zero width space", "remove non-breaking spaces", "clean pasted text", "normalize unicode text", "fix pdf text line breaks"],
  intro:
    "Text Cleaner tidies text that came from PDFs, web pages, Word, emails or chat. In one pass it can remove invisible characters such as zero-width spaces and byte order marks, replace non-breaking and other unusual spaces, turn tabs into spaces, collapse extra spaces, trim lines, remove empty and duplicate lines, normalize Unicode, straighten curly quotes and dashes, and join lines that a PDF broke in the middle of a sentence. A short report lists exactly what was changed.",
  howTo: [
    "Paste your messy text, or upload a .txt file.",
    "Leave the default switches on for a safe general clean, or turn individual cleanups on and off.",
    "Optionally unwrap broken lines, straighten curly quotes or remove duplicate lines.",
    "Read the report under the boxes to see what was removed.",
    "Copy or download the cleaned text.",
  ],
  faq: [
    {
      q: "What are invisible characters?",
      a: "Characters that take no visible space, such as the zero-width space (U+200B), soft hyphen (U+00AD), byte order mark (U+FEFF), left-to-right and right-to-left marks, and control codes. They sneak in when copying from web pages and apps and can break searches, comparisons and code.",
    },
    {
      q: "Does it remove emoji or text in other languages?",
      a: "No. Letters from every language, emoji and symbols are kept. Zero-width joiners and non-joiners are also kept on purpose, because emoji sequences and Persian or Indic scripts need them.",
    },
    {
      q: "What does Unicode normalization do?",
      a: "NFC combines letters and accents into single characters, so e plus an accent becomes é, which makes text compare and sort correctly. NFKC also converts look-alike forms such as ligatures (ﬁ to fi), circled numbers and full-width letters to plain ones, which changes the look of some text.",
    },
    {
      q: "How does joining broken lines work?",
      a: "Lines inside a paragraph are joined with a single space. Blank lines mark paragraphs and are kept, and lines starting with a bullet or number stay on their own line. Re-joining hyphenated words only joins a word split as “informa-” and “tion”, and can wrongly join real hyphens, so check the result.",
    },
    {
      q: "Is my text uploaded?",
      a: "No. Cleaning runs in your browser, and the text stays on your device.",
    },
  ],
  examples: [
    {
      title: "Text copied from a web page",
      body: "“Hello  world” with a zero-width space and a tab becomes “Hello world”, and the report says 1 invisible character and 1 unusual space were handled.",
    },
  ],
  privacy: "local",
});
