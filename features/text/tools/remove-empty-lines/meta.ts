import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-008",
  slug: "remove-empty-lines",
  studio: "text",
  name: "Remove Empty Lines",
  title: "Remove Empty Lines – Delete Blank Lines or Keep One Between Paragraphs",
  description:
    "Delete blank lines from text, or shrink several blank lines to one so paragraphs stay separate. Treats whitespace-only lines as empty. Free and private.",
  category: "Cleaning",
  priority: "P0",
  icon: "ListX",
  keywords: ["remove empty lines", "remove blank lines", "delete empty lines online", "remove multiple blank lines", "remove line breaks between paragraphs", "strip empty lines", "clean up lines"],
  intro:
    "Remove Empty Lines deletes the blank lines in your text in one step. Choose to remove every empty line, which is ideal for lists, logs and code, or to keep a single blank line between blocks so paragraphs stay readable while stacks of blank lines collapse. Lines that contain only spaces or tabs can be treated as empty too, and the tool shows how many lines it started with, how many remain and how many were removed.",
  howTo: [
    "Paste or type your text, or upload a .txt file.",
    "Choose “Remove all empty lines” or “Keep one blank line between blocks”.",
    "Leave “Treat lines with only spaces as empty” on to catch lines that look blank but contain spaces or tabs.",
    "Check the counts for lines before, after and removed.",
    "Copy or download the result.",
  ],
  faq: [
    {
      q: "What is the difference between the two modes?",
      a: "Remove all empty lines joins everything into consecutive lines with no gaps. Keep one blank line turns runs of several blank lines into a single blank line, so paragraphs stay separated, and removes blank lines at the very start and end.",
    },
    {
      q: "Why does a line that looks empty survive?",
      a: "It probably contains spaces or tabs. Keep “Treat lines with only spaces as empty” on to remove those too. Invisible characters such as zero-width spaces are not spaces, so use the Text Cleaner tool for those.",
    },
    {
      q: "Does it change the text on the other lines?",
      a: "No. Lines that have content are kept exactly as they are, including their leading and trailing spaces. Use Remove Extra Spaces if you also want to tidy spacing.",
    },
    {
      q: "Does it handle Windows line endings?",
      a: "Yes. Windows (CRLF), old Mac (CR) and Unix (LF) line endings are all recognized, and the output uses simple line feeds.",
    },
  ],
  examples: [
    {
      title: "Keep one blank line",
      body: "“Intro”, three blank lines, “Details”, one blank line, “End” becomes “Intro”, one blank line, “Details”, one blank line, “End”.",
    },
  ],
  privacy: "local",
});
