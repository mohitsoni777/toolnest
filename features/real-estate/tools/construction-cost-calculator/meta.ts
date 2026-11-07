import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-017",
  slug: "construction-cost-calculator",
  studio: "real-estate",
  name: "Construction Cost Calculator",
  title: "Construction Cost Calculator – Area × Rate with Material Split",
  description:
    "Estimate a house construction budget from built-up area and cost per sq ft, add design fees, site works and contingency, and see a material and labour breakdown.",
  category: "Builder Tools",
  priority: "P0",
  icon: "HardHat",
  keywords: [
    "construction cost calculator",
    "house construction cost calculator",
    "building cost per square foot",
    "construction budget estimator",
    "cost of building a house",
    "material and labour cost breakup",
    "home construction cost estimate",
  ],
  intro:
    "A construction budget starts with the built-up area multiplied by the cost per sq ft that local builders quote. This calculator does that, then adds the costs that sit outside the rate, such as the architect's fee, site works like a boundary wall or borewell, and a contingency for price rises. It also splits the build cost into cement, steel, other materials, labour and contractor overheads using a rule-of-thumb share that you can edit, so you can see where the money goes.",
  howTo: [
    "Pick your currency, enter the total built-up area for all floors and its unit, and the construction cost per sq ft from local quotes.",
    "Enter the architect and design fee, any site and other works as a fixed amount, and a contingency percentage.",
    "Turn on Edit the cost split if your builder's breakup differs from the default shares.",
    "Read the total budget, the all-in cost per sq ft and the materials, labour and overhead totals.",
    "Use the table and charts to see the amount and the cost per sq ft for each head, and copy or download them.",
  ],
  faq: [
    {
      q: "How is the construction cost calculated?",
      a: "Base cost = built-up area in sq ft × cost per sq ft. The design fee is a percentage of the base cost, site works are a fixed amount, and contingency is a percentage of all three. The budget is the base cost plus the design fee, site works and contingency.",
    },
    {
      q: "Where do I get the cost per sq ft?",
      a: "Ask two or three local builders or architects for current rates for the same specification, and check recent projects nearby. The rate varies a lot by city, the structure, the quality of finishes and whether materials are included.",
    },
    {
      q: "What is the default material split based on?",
      a: "It is a rule of thumb for a reinforced-concrete residential house: roughly two-thirds materials, about 28% labour and 6% contractor overheads. The real split changes with the design and market, so edit the shares to match your builder's estimate. The shares are only used to divide the base cost.",
    },
    {
      q: "What does the budget not include?",
      a: "The land, interior furnishing, taxes such as GST, loan interest and any increase in material prices after you fix the budget. Add them separately, or raise the contingency if you expect prices to rise.",
    },
    {
      q: "Does built-up area include all floors?",
      a: "Enter the total built-up area across every floor, including walls and balconies as your builder counts them. For example, a 750 sq ft footprint on two floors is 1,500 sq ft.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "1,500 sq ft house at ₹2,000 per sq ft",
      body: "Build cost ₹30,00,000. A 3% design fee adds ₹90,000 and 5% contingency adds ₹1,54,500, so the budget is ₹32,44,500, or ₹2,163 per sq ft. About ₹19.8 lakh of the build cost is materials and ₹8.4 lakh is labour.",
    },
  ],
  privacy: "local",
});
