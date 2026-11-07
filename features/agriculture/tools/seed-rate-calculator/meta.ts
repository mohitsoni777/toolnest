import { defineTool } from "@/types/tool";

export default defineTool({
  id: "AGRI-004",
  slug: "seed-rate-calculator",
  studio: "agriculture",
  name: "Seed Rate Calculator",
  title: "Seed Rate Calculator – How Much Seed per Acre, Hectare or Bigha",
  description:
    "Work out how much seed you need for any area from the recommended rate, a target plant population or row spacing, adjusted for germination, purity and seed weight.",
  category: "Crop Tools",
  priority: "P0",
  icon: "Sprout",
  keywords: [
    "seed rate calculator",
    "seed requirement calculator",
    "seed per acre",
    "seed per hectare",
    "seed rate for wheat",
    "germination percentage seed rate",
    "1000 seed weight calculator",
    "kg seed per bigha",
  ],
  intro:
    "Too little seed leaves a thin stand and too much wastes money and crowds the crop. This calculator gives the seed quantity for your area in three ways: from the usual recommended rate, from a target plant population, or from your row and plant spacing. It corrects for the germination and purity printed on your seed tag, the weight of 1,000 seeds and how many seedlings become plants in the field, and reports the answer per acre, hectare and your own area unit, with packs to buy and an optional cost.",
  howTo: [
    "Enter the area to sow and its unit. For bigha, biswa or katha, choose your state or enter your own size.",
    "Pick the crop. Its typical seed rate, seed weight, germination and spacing fill in automatically and remember your edits for each crop.",
    "Choose how to work it out: recommended rate, plant population, or row and plant spacing.",
    "Enter the germination and purity from your seed tag. Poor germination raises the quantity needed.",
    "Optionally add a pack size and a price, then read the seed required, the expected plant stand and the comparison of methods.",
  ],
  faq: [
    {
      q: "How is the seed rate adjusted for germination and purity?",
      a: "Recommended rates assume seed of average quality. If your seed germinates less well or is less pure, the quantity is scaled by (reference germination × reference purity) ÷ (your germination × your purity). Seed with 75% germination instead of 90% needs 20% more by weight.",
    },
    {
      q: "What is the difference between the three methods?",
      a: "The recommended rate is the figure agricultural universities publish and already includes a safety margin. The population and spacing methods start from the number of plants you want and work backwards through germination, field establishment, seed weight and purity, giving the minimum seed for that stand.",
    },
    {
      q: "Why is the 1,000-seed weight important?",
      a: "Seed size varies a lot between varieties, so a kilogram of one lot can hold far fewer seeds than a kilogram of another. The seed count in a kilogram is 1,000,000 ÷ the weight of one seed in grams, so a larger seed means more kilograms per hectare for the same plant stand.",
    },
    {
      q: "Do vegetables and tubers work too?",
      a: "Yes. For nursery crops such as tomato, onion and cabbage the quantity is the seed needed to raise seedlings for the area, and the establishment figure reflects seedlings discarded in the nursery. Potato, garlic, turmeric and sugarcane use the weight of the planting material.",
    },
    {
      q: "Are the crop defaults official recommendations?",
      a: "No. They are typical package-of-practice figures for irrigated fields in the Indian plains. Variety, sowing time, soil and your state's recommendation change them, so edit any value that differs and use your seed tag for germination, purity and seed weight.",
    },
  ],
  examples: [
    {
      title: "Wheat on one acre",
      body: "The typical rate is 100 kg/ha. For 1 acre (0.405 ha) that is 40.5 kg, or 42.5 kg with a 5% reserve. If your seed germinates at 75% instead of 90%, the rate becomes 120 kg/ha and about 51 kg for the acre.",
    },
    {
      title: "Maize by spacing",
      body: "At 75 cm × 20 cm there are about 66,667 hills per hectare. With 90% germination, 90% establishment, 98% purity and 250 g per 1,000 seeds you need about 21 kg/ha, dropping 2 seeds per hill to keep 1 plant.",
    },
  ],
  privacy: "local",
});
