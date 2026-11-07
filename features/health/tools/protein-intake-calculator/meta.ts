import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-009",
  slug: "protein-intake-calculator",
  studio: "health",
  name: "Protein Intake Calculator",
  title: "Protein Intake Calculator – Daily Protein Target in Grams",
  description:
    "Calculate how much protein you need per day from your weight, activity level and goal, with a per-meal split and a comparison across goals.",
  category: "Nutrition Calculator",
  priority: "P0",
  icon: "Beef",
  keywords: [
    "protein intake calculator",
    "how much protein do i need",
    "daily protein calculator",
    "protein calculator for muscle gain",
    "protein per kg body weight",
    "protein for weight loss",
    "protein requirement calculator",
    "grams of protein per day",
  ],
  intro:
    "How much protein you need depends on your body weight, how active you are and what you are trying to achieve. This calculator turns those three inputs into a daily protein target in grams, a practical range, a per-meal amount and the share of your calories it represents. A chart compares your target across goals, so you can see how much more protein building muscle or dieting calls for than maintaining your weight.",
  howTo: [
    "Pick metric or imperial units and enter your body weight.",
    "Choose the activity level that matches your typical week.",
    "Select your goal: maintain, lose fat, build muscle or train for endurance. Turn on the 65-and-older option if it applies.",
    "Set how many meals you eat a day, and optionally your daily calories to see protein as a share of them.",
    "Read your daily target and range, then use the chart and table to compare goals and activity levels.",
  ],
  faq: [
    {
      q: "How much protein do I need per day?",
      a: "The RDA for healthy adults is 0.8 g per kg of body weight, which prevents deficiency. People who exercise are usually advised 1.2 to 2.0 g per kg. This calculator picks a value in that range from your goal and activity level, then multiplies it by your weight.",
    },
    {
      q: "How much protein should I eat to build muscle?",
      a: "Studies of resistance training suggest muscle gains level off around 1.6 g per kg a day, with about 2.2 g per kg as the upper end of the range. The calculator uses 1.4 to 2.2 g per kg depending on your activity level, so a moderately active 70 kg person gets about 126 g.",
    },
    {
      q: "Do I need more protein when I am losing fat?",
      a: "Usually yes. In a calorie deficit, a higher protein intake of roughly 1.6 to 2.4 g per kg helps you keep muscle while you lose fat, and protein also keeps you fuller. The calculator uses 1.2 to 2.2 g per kg for the lose-fat goal.",
    },
    {
      q: "Is a high-protein diet safe?",
      a: "Sports nutrition position stands describe intakes of about 1.4 to 2.0 g per kg as safe for healthy exercising adults. People with kidney disease or other medical conditions may need to limit protein, so check with your doctor before raising it.",
    },
    {
      q: "How should I spread protein through the day?",
      a: "Research suggests three to five meals with roughly 0.25 to 0.4 g per kg each, which is about 20 to 40 g for most people. The per-meal figure divides your daily target by the number of meals you enter.",
    },
    {
      q: "Is this medical advice?",
      a: "No. It is a general estimate and cannot replace advice from a doctor or registered dietitian. If you have a medical condition, are pregnant or breastfeeding, or have a history of disordered eating, check with a professional before changing your protein intake.",
    },
  ],
  examples: [
    {
      title: "70 kg, moderately active, building muscle",
      body: "The target is 1.8 g per kg, which is 126 g a day (practical range 112 to 140 g). Over four meals that is about 32 g each, and 504 kcal from protein.",
    },
  ],
  privacy: "local",
});
