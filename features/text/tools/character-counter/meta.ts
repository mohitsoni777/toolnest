import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-002",
  slug: "character-counter",
  studio: "text",
  name: "Character Counter",
  title: "Character Counter – Count Characters With & Without Spaces",
  description:
    "Count characters with and without spaces, letters, digits, symbols and emojis, check platform limits like X and SMS, and see Unicode and byte counts.",
  category: "Analysis",
  priority: "P0",
  icon: "CaseSensitive",
  keywords: ["character counter", "character count", "letter counter", "characters without spaces", "twitter character counter", "sms character count", "meta description length", "emoji counter"],
  intro:
    "Type or paste text and see how many characters it has, with and without spaces, and how they split into letters, digits, spaces, symbols, punctuation and emojis. Pick a limit such as an X post, an SMS or a meta description to see how many characters are left. Advanced counts show Unicode code points, UTF-16 units and UTF-8 bytes, which explain why emoji and non-English text can count differently on different platforms.",
  howTo: [
    "Type or paste your text, or upload a .txt file. Counts update as you type.",
    "Read Characters (with spaces) first, then the breakdown into letters, digits, spaces, symbols and emojis.",
    "Choose a limit, for example X post or Meta description, to see a progress bar and how many characters remain.",
    "Open the Unicode counts if you need code points or bytes, and check the most frequent characters table.",
    "Copy the report to share or keep the numbers.",
  ],
  faq: [
    {
      q: "What counts as one character here?",
      a: "One user-perceived character, which is what you see on screen. A letter with an accent, a flag or a family emoji each count once, even though they are stored as several Unicode code points.",
    },
    {
      q: "Why do other tools show a different number for emoji?",
      a: "Many tools count UTF-16 code units, where a simple emoji is 2 and a family emoji can be 11. This tool shows both the character count and the code point and UTF-16 counts, so you can match the platform you are posting to.",
    },
    {
      q: "Are the platform limits exact?",
      a: "They are common published limits, but platforms change them and some count differently, for example X weights links and some scripts, and SMS drops to 70 characters per message when it contains non-GSM characters such as emoji. Check the platform's current rules before publishing.",
    },
    {
      q: "What does the invisible characters count mean?",
      a: "It counts zero-width spaces, soft hyphens, byte order marks and direction marks. They take no visible space but count as characters and often sneak in when copying from web pages or PDFs.",
    },
    {
      q: "Do spaces, tabs and line breaks count as characters?",
      a: "Yes, in Characters (with spaces). Characters (no spaces) leaves out spaces, tabs and line breaks. Windows-style line endings are counted as one line break.",
    },
  ],
  examples: [
    {
      title: "Meta description",
      body: "A description with 158 characters fits a typical 160-character target; at 172 characters the tool shows 12 over the limit, which search engines may cut off.",
    },
  ],
  privacy: "local",
});
