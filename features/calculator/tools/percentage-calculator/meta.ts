import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-003",
  slug: "percentage-calculator",
  studio: "calculator",
  name: "Percentage Calculator",
  title: "Percentage Calculator – % Of, % Change, Increase & Decrease",
  description:
    "Find X% of a number, what percent one number is of another, percentage increase or decrease, and percentage difference, with worked steps. Free and private.",
  category: "Mathematics",
  priority: "P0",
  icon: "Percent",
  keywords: [
    "percentage calculator",
    "percent calculator",
    "what is x percent of y",
    "percentage increase calculator",
    "percentage decrease calculator",
    "percentage change calculator",
    "percentage difference calculator",
    "reverse percentage calculator",
  ],
  intro:
    "Eight everyday percentage questions in one calculator: what is X% of Y, X is what percent of Y, the percentage change from one number to another, increasing or decreasing a number by a percentage, the percentage difference between two numbers, finding the whole from a part, and working back to the original value before a discount or increase. Choose the question, enter two numbers and read the answer with the formula worked out step by step.",
  howTo: [
    "Pick the question you want answered from the list at the top, for example \"What is X% of Y?\" or \"Percentage increase or decrease from A to B\".",
    "Enter the numbers. Each option has defaults, so you see a result straight away and can edit it.",
    "Read the highlighted answer, then the related values below it, such as the amount added or taken off.",
    "Open the step-by-step box to see the formula with your numbers filled in, and use Copy results to take the answers with you.",
  ],
  faq: [
    {
      q: "How do I calculate a percentage of a number?",
      a: "Multiply the number by the percentage and divide by 100. For example, 15% of 200 is 15 × 200 ÷ 100 = 30. To add the percentage on, multiply by 1.15 instead; to take it off, multiply by 0.85.",
    },
    {
      q: "How is percentage increase or decrease calculated?",
      a: "Subtract the old value from the new one, divide by the old value, and multiply by 100: (new − old) ÷ |old| × 100. From 80 to 100 that is 20 ÷ 80 × 100 = +25%. A negative answer is a decrease. A change from zero is undefined, so the calculator asks for a non-zero old value.",
    },
    {
      q: "Why is a 25% rise not undone by a 25% fall?",
      a: "Because the base changes. 80 rising by 25% gives 100, but 100 falling by 25% gives 75, not 80. To get back from 100 to 80 you need a fall of 20%. The percentage change option shows the change needed to go back, and the original value option works it out from the final price.",
    },
    {
      q: "What is the difference between percentage change and percentage difference?",
      a: "Percentage change has a starting point: it divides by the old value, so going from A to B gives a different percentage than going from B to A. Percentage difference is symmetric: it divides by the average of the two numbers, so 20 and 30 differ by 40% whichever order you enter them.",
    },
    {
      q: "Can I use negative numbers or percentages above 100?",
      a: "Yes. 150% of 80 is 120, and decreasing a number by more than 100% gives a negative result, which the calculator flags. When the old value is negative, the percentage change is divided by its absolute value so that a positive result always means the number went up.",
    },
    {
      q: "How do I find the original price before a discount?",
      a: "Use the original value option. If a price is 170 after a 15% discount, the original is 170 ÷ (1 − 0.15) = 200. For a price after an increase, such as 230 after a 15% rise, divide by 1.15 to get 200.",
    },
  ],
  examples: [
    { title: "Percentage of a number", body: "15% of 200 = 15 × 200 ÷ 100 = 30." },
    { title: "Price change", body: "A price rises from 80 to 100: (100 − 80) ÷ 80 × 100 = +25%. Falling back from 100 to 80 is −20%." },
    { title: "Sale price", body: "1,250 decreased by 15% = 1,250 − 187.50 = 1,062.50." },
    { title: "Percentage difference", body: "20 and 30 differ by |20 − 30| ÷ 25 × 100 = 40%." },
  ],
  privacy: "local",
});
