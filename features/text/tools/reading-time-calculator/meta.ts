import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TXT-003",
  slug: "reading-time-calculator",
  studio: "text",
  name: "Reading Time Calculator",
  title: "Reading Time Calculator – How Long to Read or Speak Your Text",
  description:
    "Paste text to get its reading time and speaking time for slow, average, fast or custom speeds, with extra time for images. Free and private.",
  category: "Analysis",
  priority: "P0",
  icon: "Clock",
  keywords: ["reading time calculator", "how long to read", "estimated reading time", "speaking time calculator", "speech length calculator", "blog read time", "words per minute reading"],
  intro:
    "Find out how long your text takes to read silently and to say out loud. The calculator compares slow, average and fast readers and speakers side by side, lets you set your own words-per-minute speed, and can add time for images in a blog post. You also get a ready-to-paste label such as “4 min read”. Everything is calculated from the word count in your browser.",
  howTo: [
    "Paste your article, speech or script, or upload a .txt file.",
    "Choose the reader type that matches your audience, or pick Custom and enter your own words per minute.",
    "If your post has images, enter how many to add reading time for them.",
    "Read the reading time and speaking time at the top, and compare the other speeds in the tables.",
    "Copy the “min read” label or the full report.",
  ],
  faq: [
    {
      q: "What reading speed does the average setting use?",
      a: "238 words per minute, the average silent reading speed of adults for non-fiction found in a 2019 review of studies by Marc Brysbaert. Fiction is read a little faster, and speed varies a lot between people.",
    },
    {
      q: "How is speaking time different from reading time?",
      a: "People speak more slowly than they read. The average speaker setting uses 130 words per minute, a comfortable pace for a talk, and the slow and fast settings use 110 and 160. Pauses, slides and questions are not included.",
    },
    {
      q: "How does the image time work?",
      a: "A common blog convention adds 12 seconds for the first image, 11 for the second, and so on down to 3 seconds for each image after the ninth. The extra time is added to reading time only.",
    },
    {
      q: "How is the “min read” label rounded?",
      a: "Reading time is rounded to the nearest minute with a minimum of 1 minute, so very short texts show “1 min read”. The exact time is shown too, in minutes and seconds.",
    },
    {
      q: "Does it work for other languages?",
      a: "It counts words the same way for any language, but the speeds are English averages. Languages that use fewer words per idea, such as Chinese, read at different words-per-minute rates, so use Custom speed with a rate that fits your readers.",
    },
  ],
  examples: [
    {
      title: "1,200-word blog post with 3 images",
      body: "1,200 words at 238 wpm is 5 min 2 sec, plus 12 + 11 + 10 = 33 seconds for images, about 5 min 35 sec, so the label reads “6 min read”.",
    },
  ],
  privacy: "local",
});
