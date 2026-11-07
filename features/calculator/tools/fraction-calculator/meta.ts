import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-011",
  slug: "fraction-calculator",
  studio: "calculator",
  name: "Fraction Calculator",
  title: "Fraction Calculator – Add, Subtract, Multiply & Divide Fractions",
  description:
    "Add, subtract, multiply and divide fractions and mixed numbers, simplify to lowest terms, and see the decimal, percent and step-by-step working. Exact and private.",
  category: "Mathematics",
  priority: "P0",
  icon: "Divide",
  keywords: [
    "fraction calculator",
    "add fractions calculator",
    "subtract fractions calculator",
    "multiply fractions calculator",
    "divide fractions calculator",
    "mixed number calculator",
    "simplify fractions calculator",
    "fraction to decimal",
  ],
  intro:
    "This fraction calculator adds, subtracts, multiplies and divides fractions and mixed numbers, and always reduces the answer to lowest terms. Enter each fraction with an optional whole number (so 2 3/4 works), choose the operation, and read the answer as a fraction, mixed number, decimal and percent, together with the working: the common denominator, the arithmetic and the simplification. A second mode simplifies and converts a single fraction, mixed number or decimal. The arithmetic is exact, so large numerators and denominators are never rounded.",
  howTo: [
    "Enter the first fraction: a whole number in the first box if it is a mixed number, then the numerator on top and the denominator below. Leave the whole box empty for a plain fraction, and use the minus button for a negative value.",
    "Choose +, −, × or ÷ and enter the second fraction.",
    "Read the answer as a simplified fraction, mixed number, decimal and percent. Repeating decimals show the repeating digits in brackets, such as 0.(3).",
    "Open the step-by-step box to see the common denominator, the arithmetic and how the answer was simplified. Press Use as first fraction to keep calculating with the result.",
    "Switch to Simplify & convert to reduce a single fraction, mixed number or decimal such as 18/24, 2 3/4 or 0.375.",
  ],
  faq: [
    {
      q: "How do you add fractions with different denominators?",
      a: "Rewrite both fractions over a common denominator, add the numerators, then simplify. The calculator uses the least common multiple of the two denominators. For 1/2 + 1/3 the common denominator is 6, so 3/6 + 2/6 = 5/6.",
    },
    {
      q: "How do you divide one fraction by another?",
      a: "Multiply the first fraction by the reciprocal of the second: 1/2 ÷ 1/4 = 1/2 × 4/1 = 4/2 = 2. If the second fraction is zero, the division is impossible and the calculator shows an error instead of a result.",
    },
    {
      q: "How do I enter a mixed number or a negative fraction?",
      a: "For 2 3/4, type 2 in the whole box, 3 on top and 4 below. For negative values use the − button: a negative mixed number such as −2 3/4 means −(2 + 3/4) = −11/4, and a negative plain fraction puts the sign on the numerator. In Simplify & convert mode you can simply type -2 3/4.",
    },
    {
      q: "What do the brackets in a decimal mean?",
      a: "Digits in brackets repeat forever. 1/3 is 0.(3), meaning 0.333…, and 1/6 is 0.1(6), meaning 0.1666…. 1/7 is 0.(142857), a six-digit block that repeats. Percentages of repeating values are shown as an approximation, marked with ≈.",
    },
    {
      q: "Is the answer rounded?",
      a: "No. Fractions are calculated with exact whole-number arithmetic of any size, so the fraction and mixed number are always exact. Only the decimal and percent conversions can be approximations, and the calculator marks them when they are.",
    },
  ],
  examples: [
    { title: "Different denominators", body: "1/2 + 1/3 = 3/6 + 2/6 = 5/6." },
    { title: "Mixed numbers", body: "2 3/4 + 1 1/2 = 11/4 + 6/4 = 17/4 = 4 1/4." },
    { title: "Dividing fractions", body: "3/5 ÷ 9/10 = 3/5 × 10/9 = 30/45 = 2/3." },
    { title: "Simplifying", body: "18/24: the greatest common divisor of 18 and 24 is 6, so 18/24 = 3/4 = 0.75 = 75%." },
  ],
  privacy: "local",
});
