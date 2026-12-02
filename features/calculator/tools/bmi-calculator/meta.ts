import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-029",
  slug: "bmi-calculator",
  studio: "calculator",
  name: "BMI Calculator for WHO and Asia-Pacific Categories",
  title: "BMI Calculator – Compare WHO and Asia-Pacific BMI Categories",
  description:
    "Calculate your BMI from height and weight in metric or US units, see your category on the WHO or Asia-Pacific scale, and find your healthy weight range.",
  category: "Health",
  priority: "P0",
  icon: "Scale",
  keywords: [
    "bmi calculator",
    "body mass index calculator",
    "bmi calculator for adults",
    "healthy weight calculator",
    "bmi categories",
    "bmi chart",
    "ideal bmi for my height",
    "asian bmi calculator",
  ],
  intro:
    "Body mass index (BMI) compares your weight with your height: weight in kilograms divided by height in meters squared. Enter your height and weight in metric or US units and this calculator shows your BMI, your category, the BMI limits for every category as weights at your height, and the weight range that counts as healthy. Choose the WHO adult classification or the Asia-Pacific classification, which uses lower limits for overweight and obesity. BMI is a quick screening number, not a diagnosis, and it does not apply to children and teens.",
  howTo: [
    "Choose Metric (centimeters and kilograms) or US (feet, inches and pounds).",
    "Enter your height and weight. Optionally enter your age: under 18 the adult categories don't apply, so none is shown.",
    "Pick the category scale: the WHO adult classification, or the Asia-Pacific classification with lower limits for overweight and obesity.",
    "Read your BMI and category, then the healthy weight range for your height and how much you would need to gain or lose to reach it.",
    "Look at the colored bar and the table to see where your BMI falls and what weight each category means at your height.",
  ],
  faq: [
    {
      q: "How is BMI calculated?",
      a: "BMI = weight in kilograms ÷ height in meters squared. A person who is 70 kg and 175 cm tall has a BMI of 70 ÷ 1.75² = 22.9. With pounds and inches the formula is 703 × weight ÷ height², and this calculator converts units exactly before applying it.",
    },
    {
      q: "What do the BMI categories mean?",
      a: "On the WHO adult scale, below 18.5 is underweight, 18.5 to 24.9 is normal weight, 25 to 29.9 is overweight, and 30 or more is obesity, split into class I (30 to 34.9), class II (35 to 39.9) and class III (40 or more). On the Asia-Pacific scale the limits are 23 for overweight and 25 for obesity class I.",
    },
    {
      q: "Which scale should I choose?",
      a: "The WHO scale is the international standard for adults. The Asia-Pacific scale was proposed because many Asian populations have higher health risks at a lower BMI, so it flags overweight from 23 and obesity from 25. Your doctor or national guideline can tell you which applies to you.",
    },
    {
      q: "Is BMI accurate for athletes, older adults or children?",
      a: "Not always. BMI cannot tell muscle from fat, so muscular people can read as overweight, and it may understate fat in older adults. For children and teens under 18 BMI is read against growth charts by age and sex, so this calculator shows no adult category if you enter an age under 18.",
    },
    {
      q: "How is the healthy weight range worked out?",
      a: "It is the weight that gives a BMI from 18.5 to 24.9 at your height (18.5 to 22.9 on the Asia-Pacific scale), which is the BMI limits multiplied by your height in meters squared. At 175 cm that is 56.7 to 76.3 kg on the WHO scale.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. The calculation happens in your browser, and your last entries are remembered in this browser's local storage so they are still there next time. Press Reset to clear them.",
    },
  ],
  examples: [
    { title: "Metric", body: "70 kg and 175 cm: BMI = 70 ÷ 3.0625 = 22.9, normal weight. The healthy range at 175 cm is 56.7 to 76.3 kg." },
    { title: "US units", body: "5 ft 9 in and 154 lb: converted to 175.26 cm and 69.85 kg, the BMI is 22.7, normal weight." },
  ],
  privacy: "local",
});
