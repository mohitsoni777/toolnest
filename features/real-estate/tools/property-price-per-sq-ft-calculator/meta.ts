import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-008",
  slug: "property-price-per-sq-ft-calculator",
  studio: "real-estate",
  name: "Property Price Per Sq Ft Calculator",
  title: "Price Per Sq Ft Calculator – Property Rate by Area",
  description:
    "Divide a property's total price by its area to get the price per sq ft, sq m and sq yd, plus the carpet-area rate, all-in rate and a market comparison.",
  category: "Property Analysis",
  priority: "P0",
  icon: "Ruler",
  keywords: [
    "price per square foot calculator",
    "property price per sq ft",
    "cost per square foot calculator",
    "rate per sq ft calculator",
    "carpet area price calculator",
    "plot rate per sq yard",
    "compare property rates",
  ],
  intro:
    "The price per square foot is the quickest way to compare properties of different sizes. Enter the total price and the area in square feet, square meters, square yards, acres or Indian land units and this calculator returns the rate per sq ft, sq m and sq yd. Add the carpet area to see what you pay for usable space, add extra charges for an all-in rate, or enter a local market rate to see whether the price is high or low.",
  howTo: [
    "Pick your currency and enter the total price of the property.",
    "Enter the area and choose its unit, such as sq ft, sq m, sq yd (gaj), acre, guntha or cent.",
    "Optionally enter the carpet area, any charges that are not in the price, and a typical local rate per sq ft.",
    "Read the price per sq ft, sq m and sq yd, and the carpet, all-in and market comparisons.",
    "Use the table to see the same price expressed per unit for every supported area unit.",
  ],
  faq: [
    {
      q: "How is price per square foot calculated?",
      a: "Price per sq ft = total price ÷ area in square feet. If you enter another unit, the area is converted first: 1 sq m = 10.7639 sq ft, 1 sq yd = 9 sq ft and 1 acre = 43,560 sq ft.",
    },
    {
      q: "Which area should I use, carpet or super built-up?",
      a: "Use the area the seller quotes the price on, then also enter the carpet area. Super built-up area includes shares of common spaces, so the price per carpet sq ft is higher. Comparing properties only works when both use the same area basis.",
    },
    {
      q: "What does the all-in price include?",
      a: "The all-in price per sq ft adds the extra charges you enter, such as parking, club membership, deposits, GST, stamp duty and registration, to the quoted price before dividing by the area.",
    },
    {
      q: "How should I get a market rate to compare with?",
      a: "Look at recent deals or listings for similar properties in the same locality, ideally the same age and type. The tool compares your property against whatever rate you type, so a rough or outdated rate gives a rough comparison.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "₹85 lakh flat of 1,200 sq ft",
      body: "₹85,00,000 ÷ 1,200 sq ft = ₹7,083 per sq ft (about ₹76,244 per sq m). With a carpet area of 900 sq ft the price per carpet sq ft is ₹9,444.",
    },
  ],
  privacy: "local",
});
