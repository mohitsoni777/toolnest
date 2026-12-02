import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-030",
  slug: "bmr-calculator",
  studio: "calculator",
  name: "BMR and Daily Calorie Calculator",
  title: "BMR Calculator – Basal Metabolic Rate & Daily Calories",
  description:
    "Estimate your basal metabolic rate with the Mifflin-St Jeor or Harris-Benedict equation, then see the daily calories you use at each activity level.",
  category: "Health",
  priority: "P0",
  icon: "Flame",
  keywords: [
    "bmr calculator",
    "basal metabolic rate calculator",
    "mifflin st jeor calculator",
    "harris benedict calculator",
    "calories burned at rest",
    "daily calorie needs calculator",
    "resting metabolic rate calculator",
    "maintenance calories calculator",
  ],
  intro:
    "Your basal metabolic rate (BMR) is the energy your body uses at complete rest to keep you alive, breathing and warm. This calculator estimates it from your age, sex, height and weight with the Mifflin-St Jeor equation (the default), or the revised or original Harris-Benedict equation. It then multiplies your BMR by an activity factor to estimate the calories you use in a typical day, and lists all five activity levels so you can compare them. Results are given in kilocalories and kilojoules, and the worked equation shows exactly how the number was found.",
  howTo: [
    "Choose Metric or US units, then select male or female and enter your age.",
    "Enter your height and weight.",
    "Pick the equation. Mifflin-St Jeor is the default; the two Harris-Benedict equations are there for comparison.",
    "Choose the activity level that best describes your week to get your estimated daily calories.",
    "Read your BMR and daily calories, compare the five activity levels in the table, and open the step-by-step box to see the equation with your numbers.",
  ],
  faq: [
    {
      q: "What is BMR?",
      a: "Basal metabolic rate is the number of kilocalories your body burns in a day at complete rest: breathing, circulation, keeping warm and cell repair. It is usually the largest part of daily energy use, and it does not include movement, exercise or digesting food.",
    },
    {
      q: "Which equation should I use?",
      a: "Mifflin-St Jeor (1990) is the default. It was derived from 498 healthy adults aged 19 to 78, and a 2005 systematic review by the American Dietetic Association (now the Academy of Nutrition and Dietetics) found it the most reliable of the common equations. The revised (1984) and original (1919) Harris-Benedict equations are included because many guides still quote them; they usually give slightly higher values.",
    },
    {
      q: "How do I turn BMR into daily calories?",
      a: "Multiply BMR by an activity factor: 1.2 for little or no exercise, 1.375 for light exercise, 1.55 for moderate, 1.725 for hard exercise and 1.9 for very hard exercise or a physical job. A BMR of 1,780 with light activity is 1,780 × 1.375 = about 2,448 kcal a day.",
    },
    {
      q: "How accurate is the result?",
      a: "It is an estimate for healthy adults. Muscle mass, genetics, hormones and medical conditions mean an individual's real resting energy use can be off by 10% or more. The equations are not designed for children, pregnancy or breastfeeding, so use the result as a starting point and ask a doctor or dietitian for personal advice.",
    },
    {
      q: "What is the difference between kcal and kJ?",
      a: "Both measure energy. One kilocalorie, the food Calorie, equals 4.184 kilojoules, so a BMR of 1,780 kcal is 7,448 kJ. The calculator shows both.",
    },
    {
      q: "Is my information stored anywhere?",
      a: "No. Everything is calculated in your browser. Your last entries are remembered in this browser's local storage only, and the Reset button clears them.",
    },
  ],
  examples: [
    { title: "Man, 30 years, 80 kg, 180 cm", body: "Mifflin-St Jeor: 10 × 80 + 6.25 × 180 − 5 × 30 + 5 = 1,780 kcal/day. Lightly active (× 1.375) is about 2,448 kcal/day." },
    { title: "Woman, 25 years, 60 kg, 165 cm", body: "Mifflin-St Jeor: 10 × 60 + 6.25 × 165 − 5 × 25 − 161 = 1,345 kcal/day. Moderately active (× 1.55) is about 2,085 kcal/day." },
  ],
  privacy: "local",
});
