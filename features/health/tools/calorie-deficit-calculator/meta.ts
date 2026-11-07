import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-004",
  slug: "calorie-deficit-calculator",
  studio: "health",
  name: "Calorie Deficit Calculator",
  title: "Calorie Deficit Calculator – Daily Deficit & Target Calories",
  description:
    "Plan a calorie deficit from your maintenance calories and goal weight: daily deficit, target calories, weekly loss rate and a week-by-week projection.",
  category: "Weight Management",
  priority: "P0",
  icon: "TrendingDown",
  keywords: [
    "calorie deficit calculator",
    "how big should my calorie deficit be",
    "calorie deficit for weight loss",
    "500 calorie deficit",
    "weight loss calorie calculator",
    "calories to lose weight",
    "daily calorie deficit",
    "calorie deficit plan",
  ],
  intro:
    "A calorie deficit means eating fewer calories than your body burns, which is what drives fat loss. Enter your maintenance calories, current weight and goal weight, then choose either a weekly loss rate or a target timeline. The calculator returns the daily deficit, your target calories, how long the plan takes and a week-by-week projection, and warns you when the pace or the calorie target looks too aggressive.",
  howTo: [
    "Pick metric or imperial units and your gender, which sets the minimum-calorie warning.",
    "Enter your maintenance calories. If you do not know them, estimate them with the TDEE Calculator first.",
    "Enter your current weight and your goal weight.",
    "Choose Weekly loss rate and set a pace, or choose Target timeline and set the number of weeks.",
    "Read your daily deficit and target calories, then check the projection chart and the table of ways to split the deficit between food and exercise.",
  ],
  faq: [
    {
      q: "How is the calorie deficit calculated?",
      a: "Weekly loss is multiplied by about 7,700 kcal per kilogram (3,500 per pound) and divided by seven to get the daily deficit. For example, 0.5 kg a week needs 0.5 × 7,700 ÷ 7 = 550 kcal a day below maintenance.",
    },
    {
      q: "How big should my calorie deficit be?",
      a: "A loss of 0.5 to 1 kg (1 to 2 lb) per week is the range most guidance calls steady and sustainable. A smaller deficit of 10 to 20% of maintenance is easier to keep up and helps protect muscle. The calculator warns above 1% of body weight per week or a deficit over 25% of maintenance.",
    },
    {
      q: "Why does weight loss slow down over time?",
      a: "As you lose weight your maintenance calories fall, and your body also adapts by moving less without you noticing. The 7,700 kcal rule therefore overstates long-term loss. Recalculate with your new weight every four to six weeks.",
    },
    {
      q: "What is the lowest calorie target that is safe?",
      a: "Commonly cited minimums are about 1,200 kcal a day for women and 1,500 kcal for men without medical supervision. The calculator shows a warning when your target falls below the figure for your gender, and individual needs can be higher.",
    },
    {
      q: "Is this medical advice?",
      a: "No. It is a general estimate and cannot replace advice from a doctor or registered dietitian. If you have a medical condition, take medication, are pregnant or have a history of disordered eating, check with a professional before starting a calorie deficit.",
    },
  ],
  examples: [
    {
      title: "Lose 8 kg at 0.5 kg per week",
      body: "Maintenance 2,300 kcal, 80 kg down to 72 kg. The deficit is 550 kcal a day, so the target is 1,750 kcal a day and the plan takes 16 weeks.",
    },
  ],
  privacy: "local",
});
