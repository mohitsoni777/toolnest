import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-010",
  slug: "property-value-estimator",
  studio: "real-estate",
  name: "Property Value Estimator",
  title: "Property Value Estimator – Area × Rate with Location Factor",
  description:
    "Estimate a property's market value from its area, the local rate per sq ft and a location factor, with age, condition and add-on adjustments and a likely range.",
  category: "Property Analysis",
  priority: "P0",
  icon: "ChartNoAxesCombined",
  keywords: [
    "property value estimator",
    "house value calculator",
    "estimate property value",
    "flat value calculator",
    "property valuation calculator",
    "area into rate calculator",
    "location factor property price",
  ],
  intro:
    "The simplest way to value a property is area times the going rate per sq ft, adjusted for how the property differs from the average in its area. This estimator does exactly that. Enter the area and the local market rate, choose a location factor, and optionally adjust for condition, age, a premium or discount and fixed add-ons. You get an estimated value, a likely range and a step-by-step breakdown, so you can see which factors matter most.",
  howTo: [
    "Pick your currency, enter the area and its unit, and enter the market rate per sq ft for similar properties nearby.",
    "Choose a location factor, or enter a custom percentage if your property is better or worse placed than the area average.",
    "Optionally set the condition, age and yearly depreciation, any other premium or discount, and fixed add-ons.",
    "Choose how wide a range you want around the estimate.",
    "Read the estimated value and the range, then check the table to see how each step contributes.",
  ],
  faq: [
    {
      q: "How is the property value estimated?",
      a: "Base value = area in sq ft × market rate per sq ft. Location, condition, age and other adjustments are each a percentage of the base value and are added together, then fixed add-ons are included to give the estimated value.",
    },
    {
      q: "Where do I get the market rate?",
      a: "Use recent registered sale deals, broker quotes or genuine listings for similar properties in the same locality and building type. A city-wide average is too broad, so the estimate would be off.",
    },
    {
      q: "What does the location factor mean?",
      a: "It adjusts the area rate for how the property's micro-location compares with the average, for example frontage on a main road, distance to a metro station or a quiet, well-maintained street. The presets of ±10% and ±20% are rules of thumb, and you can enter any custom percentage.",
    },
    {
      q: "Is this a valuation I can use for a loan or legal matter?",
      a: "No. It is a quick estimate for planning and negotiation. Lenders, courts and tax authorities use registered valuers who inspect the property and compare recent transactions.",
    },
    {
      q: "Why is age depreciation capped?",
      a: "Land and location keep their value even as a building ages, so the total age deduction here never exceeds 30% of the base value. You can offset it with the other premium or discount field if your market behaves differently.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "1,200 sq ft flat at ₹6,500 per sq ft",
      body: "Base value ₹78,00,000. A 10% better location adds ₹7,80,000 and 8 years of age at 1% a year deducts ₹6,24,000, so the estimate is ₹79,56,000, with a range of about ₹73.2 lakh to ₹85.9 lakh at ±8%.",
    },
  ],
  privacy: "local",
});
