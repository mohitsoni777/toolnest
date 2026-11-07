import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-003",
  slug: "tdee-calculator",
  studio: "health",
  name: "TDEE Calculator",
  title: "TDEE Calculator – Daily Calorie Needs & Maintenance Calories",
  description:
    "Find your total daily energy expenditure from your BMR and activity level, then see calories to maintain, lose or gain weight at several weekly paces.",
  category: "Nutrition Calculator",
  priority: "P0",
  icon: "Zap",
  keywords: [
    "tdee calculator",
    "total daily energy expenditure calculator",
    "maintenance calories calculator",
    "daily calorie needs calculator",
    "how many calories should i eat a day",
    "calories to maintain weight",
    "activity level multiplier",
    "calorie calculator",
  ],
  intro:
    "Total daily energy expenditure (TDEE) is the number of calories you burn in a typical day: your resting metabolism plus movement, exercise and the energy used to digest food. This calculator multiplies your BMR by the standard activity factor to estimate your maintenance calories, then lists calorie targets for losing or gaining weight at steady weekly paces. You can calculate BMR from your stats or type in a value you already know.",
  howTo: [
    "Choose to calculate your BMR from your stats, or switch to I know my BMR and enter it.",
    "For the stats route, pick metric or imperial units and enter your gender, age, height and weight.",
    "Select the activity level that matches an average week, including your job and daily movement.",
    "Read your maintenance calories, then use the goal table to see targets for slow, steady and fast weight loss or gain.",
    "Compare the chart to see how much each activity level changes your daily calories.",
  ],
  faq: [
    {
      q: "What is TDEE and how is it calculated?",
      a: "TDEE is your estimated total daily calorie burn. It is your BMR multiplied by an activity factor: 1.2 for sedentary, 1.375 for lightly active, 1.55 for moderately active, 1.725 for very active and 1.9 for extra active. Those factors cover movement, exercise and digesting food.",
    },
    {
      q: "Which activity level should I choose?",
      a: "Pick the level that matches an average week, counting your job and daily movement as well as workouts. A desk job with three workouts a week is usually lightly or moderately active. People tend to overestimate how active they are, so choose the lower level when you are unsure.",
    },
    {
      q: "How many calories should I cut or add?",
      a: "A common starting point is about 300 to 500 kcal below maintenance for steady loss, or 250 to 500 kcal above it for gradual gain. The table uses 7,700 kcal per kilogram (about 3,500 per pound) as a rule of thumb. Real results vary, so adjust after a few weeks based on the scale.",
    },
    {
      q: "Can I use a BMR I measured or got from a device?",
      a: "Yes. Choose I know my BMR, enter the value in kcal per day and the calculator applies the activity factor to it. Smart scales and wearables estimate BMR with their own equations, so treat them as estimates too.",
    },
    {
      q: "Is this medical advice?",
      a: "No. It is a general estimate based on population averages and cannot replace advice from a doctor or registered dietitian. If you have a medical condition, take medication, are pregnant or have a history of disordered eating, check with a professional before changing how much you eat.",
    },
  ],
  examples: [
    {
      title: "30-year-old man, 175 cm, 70 kg, moderately active",
      body: "BMR is 1,649 kcal/day (Mifflin-St Jeor). TDEE = 1,649 × 1.55 ≈ 2,556 kcal/day. A steady loss of 0.5 kg per week means about 550 kcal less, or roughly 2,006 kcal/day.",
    },
  ],
  privacy: "local",
});
