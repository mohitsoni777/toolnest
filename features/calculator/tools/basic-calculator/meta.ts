import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-001",
  slug: "basic-calculator",
  studio: "calculator",
  name: "Basic Calculator",
  title: "Basic Calculator – Free Online Calculator with Memory & History",
  description:
    "Free online calculator for everyday math: add, subtract, multiply, divide, percentages and decimals, with keyboard input, memory keys and a saved history.",
  category: "Mathematics",
  priority: "P0",
  icon: "Calculator",
  keywords: [
    "basic calculator",
    "online calculator",
    "simple calculator",
    "free online calculator",
    "calculator with percentage",
    "calculator with memory",
    "calculator with history",
  ],
  intro:
    "This basic calculator handles everyday arithmetic: addition, subtraction, multiplication, division, percentages and decimals. Tap the keypad or type on your keyboard, and a gray preview shows the answer before you press equals. It follows the standard order of operations, so 2 + 3 × 4 is 14. Memory keys (MC, MR, M+, M−, MS) hold a number between calculations, and the history list keeps recent results on this device so you can reuse them.",
  howTo: [
    "Tap the keys, or click the display and type with your keyboard. Use + − × ÷ for operators and . for decimals.",
    "Watch the gray preview under the display: it shows the answer as you type, before you press equals.",
    "Press = (or Enter) to finish. Then press an operator to keep calculating with the result, or a digit to start a new sum.",
    "Use % after a number. 200 + 10% adds 10% of 200 and gives 220, while 200 × 10% gives 20.",
    "Store a number with M+ or MS and bring it back with MR. Click any history entry to edit its expression or reuse its result.",
  ],
  faq: [
    {
      q: "How does the percent key work?",
      a: "After a plus or minus, % means a percentage of the number before it: 200 + 10% is 220 and 200 − 10% is 180. On its own, or after × or ÷, it simply divides by 100: 50% is 0.5 and 200 × 10% is 20. This is how most phone calculators behave.",
    },
    {
      q: "Why does 0.1 + 0.2 show 0.3 and not 0.30000000000000004?",
      a: "Computers store decimals in binary, which makes 0.1 + 0.2 come out as 0.30000000000000004 internally. This calculator rounds results to 12 significant digits, so everyday sums look the way they do on paper. Whole numbers keep every digit up to 15 digits; larger or very small results switch to scientific notation such as 1.5e+20.",
    },
    {
      q: "Does it follow the order of operations?",
      a: "Yes. The whole expression is evaluated at once, with multiplication and division before addition and subtraction, so 2 + 3 × 4 is 14. To change the order, type brackets from your keyboard: (2 + 3) × 4 is 20. The Scientific Calculator has bracket keys.",
    },
    {
      q: "What happens if I divide by zero?",
      a: "The calculator shows \"Cannot divide by zero\" and keeps your expression on the display, so you can correct the number and press equals again.",
    },
    {
      q: "Are my calculations stored anywhere?",
      a: "Only in your own browser. The history and memory value are saved in this browser's local storage so they survive a page reload, and nothing is sent to a server. The Clear button in the History panel removes the saved list.",
    },
  ],
  examples: [
    {
      title: "Bill with tip",
      body: "A $48.50 meal plus an 18% tip: type 48.50 + 18% and press =. The tip is $8.73 and the total is $57.23.",
    },
    {
      title: "Sale price",
      body: "A $1,250 item with 15% off: type 1250 − 15% and press =. You pay 1,062.50 and save 187.50.",
    },
  ],
  privacy: "local",
});
