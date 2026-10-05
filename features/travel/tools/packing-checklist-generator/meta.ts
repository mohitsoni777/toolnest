import { defineTool } from "@/types/tool";

export default defineTool({
  id: "TRAVEL-011",
  slug: "packing-checklist-generator",
  studio: "travel",
  name: "Packing Checklist Generator",
  title: "Packing Checklist Generator – Custom Packing List for Any Trip",
  description:
    "Get a packing list tailored to your trip type, length and weather. Tick items off as you pack, add your own, and print or copy the list. Free and private.",
  category: "Packing",
  priority: "P0",
  icon: "Luggage",
  keywords: ["packing list", "packing checklist", "travel packing list", "what to pack", "beach packing list", "business trip packing list", "trekking packing list"],
  intro:
    "Never forget your charger or passport again. Tell the generator what kind of trip you're taking, how many days, and what the weather will be like, and it builds a categorized checklist with sensible quantities — fewer clothes when you have laundry, warm layers for cold places, and extra sections for kids, hiking or road trips. Your ticks are saved on this device until you're done.",
  howTo: [
    "Pick your trip type and number of days.",
    "Choose the expected weather and switch on any options that apply.",
    "Tick items off as you pack and add anything personal with “Add your own item”.",
    "Copy or print the list to take it with you.",
  ],
  faq: [
    {
      q: "How does it decide how many clothes to pack?",
      a: "It suggests one set of underwear and socks per day and slightly fewer tops, since tops can be worn twice. If you have laundry, daily items are capped at seven so you pack light for long trips.",
    },
    {
      q: "Is my checklist saved?",
      a: "Yes, on this device only. Your ticks and custom items are stored in your browser for each trip type and weather combination, so you can pack over several days.",
    },
    {
      q: "Can I use it for international trips?",
      a: "Yes. Turn on “International trip” to add a passport, visa, power adapter and foreign currency to the documents section.",
    },
  ],
  privacy: "local",
});
