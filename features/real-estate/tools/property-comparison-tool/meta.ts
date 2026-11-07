import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-019",
  slug: "property-comparison-tool",
  studio: "real-estate",
  name: "Property Comparison Tool",
  title: "Property Comparison Tool – Compare Price, Area, Location & Returns",
  description:
    "Compare several properties side by side on price, area, price per sq ft, rental yield, growth and location, and rank them with weights that reflect your priorities.",
  category: "Buying Tools",
  priority: "P0",
  icon: "GitCompareArrows",
  keywords: [
    "property comparison tool",
    "compare properties",
    "compare houses side by side",
    "real estate comparison chart",
    "which property to buy",
    "price per sq ft comparison",
    "rental yield comparison",
  ],
  intro:
    "Choosing between properties is easier when the facts sit in one table. List each property with its price, area, expected rent, price growth and a location score, and this tool works out the price per sq ft, the gross rental yield and the yearly return for each. It highlights the cheapest, the best-yielding and the largest, draws comparison charts, and ranks everything with weights you set for price, returns and location, so the ranking reflects what matters to you. Your list is saved on this device and can be exported to CSV or printed.",
  howTo: [
    "Replace the example rows with your own properties, or add more with the Add property button.",
    "For each property enter the price, area in sq ft and, if relevant, the monthly rent, expected price growth and a location score from 1 to 10.",
    "Read the price per sq ft, gross yield and yearly return that are calculated for every row.",
    "Set the weights for price, returns and location to match your priorities and read the ranking.",
    "Check the highlights and charts, then export the table to CSV or print it to share.",
  ],
  faq: [
    {
      q: "How is the ranking score calculated?",
      a: "Each factor is put on a 0 to 1 scale across your properties: the lowest price per sq ft scores 1, the highest return scores 1 and the location score is divided by ten. The weighted average of those scores, scaled to 100, is the overall score. A factor on which all properties are equal is left out.",
    },
    {
      q: "What do the calculated columns mean?",
      a: "Price per sq ft is price ÷ area. Gross yield is annual rent ÷ price. The return a year adds your expected price growth to the gross yield. They ignore vacancy, costs, loan interest and taxes.",
    },
    {
      q: "How should I score a location?",
      a: "Use a consistent 1 to 10 scale based on what matters to you, for example commute, schools, amenities, safety and future development. A blank score counts as 5, which is neutral.",
    },
    {
      q: "Can I compare properties in different units or currencies?",
      a: "Enter areas in square feet and prices in the currency chosen above the table. If a listing uses square meters or another unit, convert it first with the Area Conversion Calculator so every row uses the same basis.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Your properties and weights are saved automatically in this browser only. Nothing is uploaded, and you can export the table to CSV or print it.",
    },
  ],
  examples: [
    {
      title: "Three properties, one winner",
      body: "A ₹85 lakh 1,000 sq ft flat (₹8,500 per sq ft), an ₹1.1 crore 1,500 sq ft flat (₹7,333) and a ₹1.5 crore 2,400 sq ft house (₹6,250). With weights of 40 for price, 30 for returns and 30 for location, the house scores highest on price and growth while the first flat leads on location.",
    },
  ],
  privacy: "local",
});
