import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-001",
  slug: "bmi-calculator",
  studio: "health",
  name: "Adult BMI and Healthy Weight Calculator",
  title: "BMI Calculator – Body Mass Index, Category & Healthy Weight",
  description:
    "Calculate your Body Mass Index in metric or imperial units, see your WHO category and the healthy weight range for your height. Free, private, no signup.",
  category: "Fitness Calculator",
  priority: "P0",
  icon: "Scale",
  keywords: [
    "bmi calculator",
    "body mass index calculator",
    "bmi calculator for adults",
    "bmi chart",
    "healthy weight range calculator",
    "what is my bmi",
    "bmi calculator kg cm",
    "bmi calculator feet inches",
  ],
  intro:
    "Body Mass Index (BMI) compares your weight with your height to give one number that screens for underweight, overweight and obesity in adults. Enter your height and weight in metric or imperial units to see your BMI, your category, the healthy weight range for your height and how far you are from it. Everything is calculated in your browser.",
  howTo: [
    "Choose metric (cm and kg) or imperial (feet, inches and pounds) units.",
    "Enter your height and weight. Add your age if you like, so the tool can warn you when adult categories do not apply.",
    "Pick the category cut-offs: the international WHO values or the lower Asia-Pacific ones.",
    "Read your BMI, category and healthy weight range, then check the table for the weight limits of every category at your height.",
    "Use Copy results to keep a record of the numbers.",
  ],
  faq: [
    {
      q: "How is BMI calculated?",
      a: "BMI is your weight in kilograms divided by your height in meters squared. For example, 70 kg at 1.75 m gives 70 ÷ 3.0625 = 22.9. In pounds and inches the formula is 703 × weight ÷ height², which gives the same result.",
    },
    {
      q: "What is a healthy BMI range?",
      a: "For adults the WHO defines a normal BMI as 18.5 to 24.9. Below 18.5 is underweight, 25 to 29.9 is overweight and 30 or more is obesity. The Asia-Pacific option uses 23 and 25 as the overweight and obesity thresholds, because health risks start at lower BMI values in many Asian populations.",
    },
    {
      q: "Is BMI accurate for athletes, older adults or pregnancy?",
      a: "BMI is a screening tool only. It cannot tell muscle from fat, so bodybuilders and other muscular people often score as overweight, while older adults who have lost muscle can score as normal. It is not designed for pregnancy. Waist size and body fat percentage add useful detail.",
    },
    {
      q: "Can I use BMI for children and teenagers?",
      a: "No. For anyone under 18, BMI is compared with age- and sex-specific growth charts (CDC or WHO percentiles), so the adult categories on this page do not apply. A pediatrician can interpret a child's BMI.",
    },
    {
      q: "Is this medical advice?",
      a: "No. BMI is a general screening number based on population averages. It cannot diagnose anything or replace advice from a doctor or registered dietitian, so check with a professional before acting on it, especially if you have a health condition.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. The calculation runs in your browser and nothing is uploaded. Your last inputs are remembered on this device only, so you can come back to them.",
    },
  ],
  examples: [
    {
      title: "Adult, metric units",
      body: "70 kg at 175 cm gives a BMI of 22.9, which is normal weight. The healthy range at 175 cm is 56.7–76.3 kg, so no change is needed.",
    },
    {
      title: "Adult, imperial units",
      body: "200 lb at 5 ft 10 in gives a BMI of 28.7, which is overweight. The top of the normal range (BMI 24.9) is about 173.5 lb, a difference of about 26.5 lb.",
    },
  ],
  privacy: "local",
});
