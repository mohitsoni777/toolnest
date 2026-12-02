import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-002",
  slug: "bmr-calculator",
  studio: "health",
  name: "BMR Formula Comparison Calculator",
  title: "BMR Calculator – Basal Metabolic Rate (Mifflin-St Jeor)",
  description:
    "Estimate your basal metabolic rate in calories per day with the Mifflin-St Jeor equation, compare other formulas and see calories at each activity level.",
  category: "Nutrition Calculator",
  priority: "P0",
  icon: "Flame",
  keywords: [
    "bmr calculator",
    "basal metabolic rate calculator",
    "mifflin st jeor calculator",
    "resting metabolic rate calculator",
    "how many calories do i burn at rest",
    "katch mcardle calculator",
    "harris benedict calculator",
    "rmr calculator",
  ],
  intro:
    "Your basal metabolic rate (BMR) is the energy your body uses at complete rest to keep you alive: breathing, circulation, temperature control and cell repair. This calculator estimates it from your age, gender, height and weight with the Mifflin-St Jeor equation, and lets you compare the revised Harris-Benedict, Katch-McArdle and Cunningham formulas. A table then shows what your BMR means for daily calories at each activity level.",
  howTo: [
    "Choose metric or imperial units, then enter your gender, age, height and weight.",
    "Leave the formula on Mifflin-St Jeor, or pick another one. Katch-McArdle and Cunningham also need your body fat percentage.",
    "Read your BMR in calories per day, per hour and in kilojoules.",
    "Compare the formulas in the chart to see how much the estimates differ.",
    "Use the activity table to turn BMR into an estimate of your daily calorie needs.",
  ],
  faq: [
    {
      q: "Which BMR formula should I use?",
      a: "Mifflin-St Jeor is the default because reviews have found it the most reliable of the common equations for healthy adults. Katch-McArdle and Cunningham use lean body mass instead, so they can suit very lean or muscular people, but they are only as good as your body fat figure.",
    },
    {
      q: "What is the difference between BMR and RMR?",
      a: "BMR is strictly measured in a lab after fasting and rest, while resting metabolic rate (RMR) is measured under looser conditions and runs a little higher. Online calculators, including this one, use prediction equations that are generally called BMR.",
    },
    {
      q: "How is BMR different from daily calorie needs?",
      a: "BMR covers only what you burn at rest. Total daily energy expenditure (TDEE) adds movement, exercise and digestion, and is estimated by multiplying BMR by an activity factor from 1.2 for a sedentary day to 1.9 for very hard daily training.",
    },
    {
      q: "How accurate is a BMR estimate?",
      a: "The equations are averages from groups of people, so your measured value can differ by 10% or more because of muscle mass, genetics, hormones, medications and recent dieting. Treat the number as a starting point and adjust using real results over several weeks.",
    },
    {
      q: "Is this medical advice?",
      a: "No. It is a general estimate and cannot replace advice from a doctor or registered dietitian. If you have a medical condition, take medication, are pregnant or have a history of disordered eating, check with a professional before changing how much you eat.",
    },
  ],
  examples: [
    {
      title: "30-year-old man, 70 kg, 175 cm",
      body: "Mifflin-St Jeor: 10 × 70 + 6.25 × 175 − 5 × 30 + 5 = 1,648.75, so a BMR of about 1,649 kcal/day. At a lightly active factor of 1.375 that is roughly 2,267 kcal/day.",
    },
  ],
  privacy: "local",
});
