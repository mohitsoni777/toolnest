import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-007",
  slug: "remove-extra-spaces",
  studio: "text",
  name: "Remove Extra Spaces",
  title: "Remove Extra Spaces – Clean Double Spaces, Tabs & Trailing Spaces",
  description:
    "Remove double spaces, tabs and trailing spaces from text instantly. Trim every line, fix odd space characters and keep your paragraphs. Free and private.",
  category: "Cleaning",
  priority: "P0",
  icon: "Eraser",
  keywords: ["remove extra spaces", "remove double spaces", "remove multiple spaces", "trim whitespace online", "remove tabs from text", "remove trailing spaces", "normalize spaces", "clean spacing"],
  intro:
    "Text copied from PDFs, emails, web pages and spreadsheets often carries double spaces, tabs, spaces at the ends of lines and odd space characters such as non-breaking spaces. This tool collapses repeated spaces into one, trims each line, turns tabs into spaces or removes them, normalizes unusual spaces, and can fix spaces before punctuation. Your line breaks and paragraphs stay exactly where they are unless you choose to join everything into one line.",
  howTo: [
    "Paste or type your text, or upload a .txt file.",
    "Leave the defaults on to collapse repeated spaces, trim each line and convert tabs and unusual spaces to normal spaces.",
    "Choose what to do with tabs, and switch on “Remove spaces before punctuation” if you need it.",
    "Turn off “Keep line breaks and paragraphs” if you want the whole text as a single line.",
    "Read the message under the boxes to see how much was removed, then copy or download the clean text.",
  ],
  faq: [
    {
      q: "Does it remove line breaks or blank lines?",
      a: "No, not by default. Each line is cleaned on its own and paragraphs stay separate. To drop blank lines use the Remove Empty Lines tool, or turn off “Keep line breaks and paragraphs” here to join everything into one line.",
    },
    {
      q: "What are unusual spaces?",
      a: "Characters that look like spaces but are different, such as the non-breaking space (U+00A0), thin and en/em spaces, and the full-width space used in Chinese and Japanese. They often cause double-space problems after copying from the web, and are replaced with a normal space.",
    },
    {
      q: "What happens to tabs?",
      a: "You can replace each tab with a single space (the default), delete tabs, or keep them. Replaced tabs are collapsed together with neighboring spaces when collapsing is on.",
    },
    {
      q: "Why is “Remove spaces before punctuation” off by default?",
      a: "Some languages, such as French, put a space before marks like ; : ! and ?. Turning it on removes any spaces before , . ; : ! and ?, so only use it for text where that is wrong.",
    },
    {
      q: "Is my text uploaded?",
      a: "No. The cleaning happens in your browser and the text never leaves your device.",
    },
  ],
  examples: [
    {
      title: "Before and after",
      body: "“  Hello    world .  How   are you?  ” becomes “Hello world . How are you?” with the defaults, and “Hello world. How are you?” with spaces before punctuation removed.",
    },
  ],
  privacy: "local",
});
