import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-010",
  slug: "water-intake-calculator",
  studio: "health",
  name: "Water Intake Calculator",
  title: "Water Intake Calculator – How Much Water to Drink a Day",
  description:
    "Estimate how much water to drink each day from your weight, exercise, climate and pregnancy or breastfeeding, in liters, cups or ounces.",
  category: "Wellness Tools",
  priority: "P0",
  icon: "Droplets",
  keywords: [
    "water intake calculator",
    "how much water should i drink a day",
    "daily water intake calculator",
    "water intake by weight",
    "hydration calculator",
    "how many liters of water per day",
    "water intake for exercise",
    "drink more water calculator",
  ],
  intro:
    "How much water you need depends mostly on your body size and how much you sweat. This calculator starts from your body weight, adds fluid for your exercise, adjusts for hot weather and for pregnancy or breastfeeding, and gives a daily target in liters or fluid ounces, plus cups, bottles and a simple schedule for spreading it through the day. It is an estimate for healthy adults, not a prescription.",
  howTo: [
    "Choose metric or imperial units and enter your body weight.",
    "Pick your activity level. If you know how long you exercise on a typical day, type the minutes to override the default.",
    "Select your climate, and whether you are pregnant or breastfeeding.",
    "Read your daily water target, with the number of glasses or cups and bottles it equals.",
    "Use the schedule table to spread the water through your day.",
  ],
  faq: [
    {
      q: "How is daily water intake calculated?",
      a: "The baseline is 33 mL per kg of body weight, the middle of the common 30 to 35 mL per kg guideline. About 500 mL is added per hour of exercise, 10% or 20% more is added for hot weather, and pregnancy or breastfeeding adds 300 or 700 mL. The total is rounded to the nearest 50 mL.",
    },
    {
      q: "Does the target include water from food and other drinks?",
      a: "The target is for water and other drinks such as tea, coffee and milk. Food usually supplies around 20% of daily water, so total intake including food will be a little higher than the number shown.",
    },
    {
      q: "How do I know whether I am drinking enough?",
      a: "Thirst and urine color are the simplest checks. Pale yellow urine and rarely feeling thirsty usually mean you are well hydrated, while dark urine suggests you need more. You may need extra in heat, at altitude, during illness with fever, vomiting or diarrhea, and when you sweat heavily.",
    },
    {
      q: "Can you drink too much water?",
      a: "Yes, although it is rare. Drinking very large amounts in a short time can dilute the sodium in your blood, which is called hyponatremia. Spread your water through the day and drink to thirst during long endurance events.",
    },
    {
      q: "Why is my result different from 8 glasses a day or from national guidelines?",
      a: "The 8 glasses rule is a rough habit, not a measurement. The US National Academies give adequate total water intake, including food, of about 3.7 L for men and 2.7 L for women. This calculator is personalized to your body weight, exercise and climate, and counts drinks only.",
    },
    {
      q: "Is this medical advice?",
      a: "No. It is a general estimate for healthy adults. If you have kidney, heart or liver disease, take diuretics or have been told to limit fluids, follow your doctor's advice instead. Pregnant and breastfeeding women should confirm their needs with their care provider.",
    },
  ],
  examples: [
    {
      title: "70 kg, moderately active, temperate climate",
      body: "Baseline 70 × 33 = 2,310 mL, plus 333 mL for 40 minutes of exercise, gives 2,643 mL, which rounds to about 2.65 liters or roughly 10.6 glasses of 250 mL.",
    },
  ],
  privacy: "local",
});
