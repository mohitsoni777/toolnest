import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-026",
  slug: "text-repeater",
  studio: "text",
  name: "Text Repeater",
  title: "Text Repeater – Repeat Text N Times with Separators & Numbering",
  description:
    "Repeat any text up to 100,000 times with a custom separator, prefix, suffix and automatic numbering. Ideal for test data, placeholders and mock content.",
  category: "Generators",
  priority: "P0",
  icon: "Repeat",
  keywords: ["text repeater", "repeat text online", "repeat string n times", "duplicate text", "repeat text generator", "test data generator", "number each line", "repeat word multiple times"],
  intro:
    "Text Repeater copies a word, a sentence or a whole block of text as many times as you need. Put anything between the copies, such as a new line, a comma or a blank line, wrap each copy with a prefix and suffix, and number every copy automatically. Type {n} inside your text to insert the repetition number, so “user{n}@example.com” becomes a list of numbered test emails. It is handy for QA, placeholder data, mock content and quick lists.",
  howTo: [
    "Type or paste the text to repeat. It can be one word or many lines.",
    "Set how many times to repeat it and choose the separator between copies.",
    "Optionally add a prefix and suffix, or switch on numbering and pick a number pattern such as “{n}. ”.",
    "Use {n} in the text, prefix or suffix to place the number anywhere, for example user{n}@example.com.",
    "Copy the result or download it as a text file.",
  ],
  faq: [
    {
      q: "How many times can I repeat the text?",
      a: "Up to 100,000 times, as long as the whole result is no longer than 2,000,000 characters, so the page stays responsive. If a setting would go over, you get a message instead of a frozen browser.",
    },
    {
      q: "How does the {n} placeholder work?",
      a: "Every {n} in your text, prefix, suffix or number pattern is replaced by the number of that copy, starting at the value you choose. With zero-padding on, numbers share one width, so 8, 9 and 10 become 08, 09 and 10.",
    },
    {
      q: "Can I use line breaks and tabs in the separator?",
      a: "Yes. The separator, prefix, suffix and number pattern accept \\n for a line break and \\t for a tab. The text itself is taken exactly as typed, including its line breaks.",
    },
    {
      q: "How is numbering different from {n}?",
      a: "Numbering adds a number in front of every copy using a pattern such as “{n}. ” or “#{n} - ”. The {n} placeholder puts the number anywhere inside the copy, and both can be used together.",
    },
    {
      q: "Is anything uploaded?",
      a: "No. The text is repeated in your browser and never sent anywhere.",
    },
  ],
  examples: [
    {
      title: "Numbered test emails",
      body: "Text “user{n}@example.com”, repeat 3, new-line separator → user1@example.com, user2@example.com, user3@example.com, one per line.",
    },
  ],
  privacy: "local",
});
