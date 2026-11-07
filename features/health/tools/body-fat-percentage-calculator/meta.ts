import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-007",
  slug: "body-fat-percentage-calculator",
  studio: "health",
  name: "Body Fat Percentage Calculator",
  title: "Body Fat Percentage Calculator – US Navy Tape Method",
  description:
    "Estimate your body fat percentage from neck, waist and hip measurements with the US Navy method, then see fat mass, lean mass and your ACE category.",
  category: "Fitness Calculator",
  priority: "P0",
  icon: "Percent",
  keywords: [
    "body fat calculator",
    "body fat percentage calculator",
    "us navy body fat calculator",
    "navy method body fat",
    "tape measure body fat calculator",
    "body fat percentage chart",
    "lean body mass calculator",
    "healthy body fat percentage",
  ],
  intro:
    "This calculator estimates your body fat percentage from simple tape measurements using the US Navy circumference method: neck and waist for men, plus hips for women, along with height. If you add your weight, it also splits your body into fat mass and lean mass, and places your result in the American Council on Exercise categories from essential fat to obese. Metric and imperial units are both supported.",
  howTo: [
    "Choose metric or imperial units and select your gender.",
    "Enter your height, then measure your neck and waist. Women also measure their hips.",
    "Optionally add your weight to see fat mass and lean mass, and your age for a BMI-based second estimate.",
    "Read your body fat percentage and category, and check the donut chart and category table.",
    "Repeat the same measurements every few weeks to track change.",
  ],
  faq: [
    {
      q: "How does the US Navy body fat method work?",
      a: "It estimates body density from circumferences and height. For men it uses 86.010 × log10(waist − neck) − 70.041 × log10(height) + 36.76, with lengths in inches. For women it uses 163.205 × log10(waist + hip − neck) − 97.684 × log10(height) − 78.387. A bigger waist relative to your neck and height means a higher body fat estimate.",
    },
    {
      q: "How do I measure my neck, waist and hips?",
      a: "Stand relaxed and keep the tape snug but not tight. Measure the neck just below the larynx, the waist at the navel for men or the narrowest point for women, and the hips at the widest point of the buttocks. Take each measurement two or three times and use the average.",
    },
    {
      q: "How accurate is the Navy method?",
      a: "It is usually within a few percentage points of lab methods such as DEXA for most people, but it can be off by more for very lean, very muscular or very large bodies. It is best for tracking change over time using the same measuring routine, not for an exact figure.",
    },
    {
      q: "What is a healthy body fat percentage?",
      a: "The American Council on Exercise lists essential fat at 2 to 5% for men and 10 to 13% for women, athletes at 6 to 13% and 14 to 20%, fitness at 14 to 17% and 21 to 24%, average at 18 to 24% and 25 to 31%, and obese at 25% and 32% or more. Women need more essential fat than men.",
    },
    {
      q: "Why does the BMI-based estimate differ from the tape estimate?",
      a: "The BMI-based Deurenberg estimate only uses weight, height, age and gender, so it cannot tell muscle from fat. Muscular people usually get a higher BMI-based number than the tape result. Treat the tape estimate as the main figure and the BMI one as a rough cross-check.",
    },
    {
      q: "Is this medical advice?",
      a: "No. It is a general estimate and cannot diagnose anything or replace advice from a doctor or registered dietitian. If you have a medical condition, are pregnant or have a history of disordered eating, check with a professional before acting on body composition numbers.",
    },
  ],
  examples: [
    {
      title: "Man, 180 cm, neck 38 cm, waist 85 cm, 80 kg",
      body: "The Navy formula gives about 16.2% body fat, in the fitness range. At 80 kg that is roughly 12.9 kg of fat and 67.1 kg of lean mass.",
    },
  ],
  privacy: "local",
});
