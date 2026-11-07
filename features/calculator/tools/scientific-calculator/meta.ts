import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-002",
  slug: "scientific-calculator",
  studio: "calculator",
  name: "Scientific Calculator",
  title: "Scientific Calculator – Trig, Log, Powers & Factorials Online",
  description:
    "Free online scientific calculator with sin, cos, tan, log, ln, powers, roots, factorials and constants. DEG and RAD modes, memory, history and keyboard input.",
  category: "Mathematics",
  priority: "P0",
  icon: "SquareFunction",
  keywords: [
    "scientific calculator",
    "online scientific calculator",
    "trigonometry calculator",
    "sin cos tan calculator",
    "log and ln calculator",
    "factorial calculator",
    "scientific calculator with degrees and radians",
  ],
  intro:
    "A full scientific calculator for homework, exam practice and engineering work. It covers trigonometry (sin, cos, tan and their inverses and hyperbolic forms), logarithms (log and ln), powers, roots, factorials, permutations and combinations, and the constants π and e. Switch between degrees and radians, use brackets freely, and type expressions on your keyboard. The preview updates as you type, memory and history are built in, and your input is parsed by a built-in math parser, never run as code.",
  howTo: [
    "Choose DEG or RAD at the top of the display. sin(30) is 0.5 in degrees but about −0.988 in radians.",
    "Tap the keys or type on your keyboard. Functions take brackets: sin(30), log(1000), sqrt(2), nCr(5,2). Unclosed brackets at the end are closed for you.",
    "Press 2nd for inverse and alternate keys (sin⁻¹, ∛, x³, ʸ√x) and hyp for the hyperbolic functions sinh, cosh and tanh.",
    "Press = or Enter. Results show 12 significant digits. Use Ans to bring back the previous answer and π or e for constants.",
    "Use MC, MR, M+, M− and MS for memory, and click an entry in History to edit its expression or reuse its result.",
  ],
  faq: [
    {
      q: "What is the difference between DEG and RAD?",
      a: "They are two units for angles. In degrees a full turn is 360; in radians it is 2π, about 6.283. sin(90) is 1 in DEG mode, while in RAD mode the same angle is written π/2. If a trig answer looks wrong, check the mode first.",
    },
    {
      q: "Which functions can I use?",
      a: "sin, cos, tan, sec, csc, cot, their inverses (asin, acos, atan, atan2) and hyperbolic forms (sinh, cosh, tanh, asinh, acosh, atanh), log (base 10, or log(x, base)), ln, log2, sqrt, cbrt, root(x, n), abs, exp, floor, ceil, round, mod, min, max, nCr, nPr and factorial with !. Constants are pi (π), e, tau and phi.",
    },
    {
      q: "How accurate are the results?",
      a: "Calculations use standard double precision, about 15 to 17 significant digits, and results are shown rounded to 12. Exact angles such as sin(180°) or cos(90°) return exactly 0, and tiny floating-point leftovers like sin(π) = 1.2e-16 are cleaned up to 0.",
    },
    {
      q: "Why does a factorial give an error?",
      a: "Factorials are defined here for whole numbers from 0 to 170. 170! is about 7.26e306, the largest value a double can hold, and 171! overflows. Negative and fractional numbers are not accepted.",
    },
    {
      q: "In what order are powers, negatives and percentages evaluated?",
      a: "Powers are evaluated right to left, so 2^3^2 is 2^9 = 512. A power binds tighter than a minus sign in front, so −2^2 is −4 while (−2)^2 is 4, and factorials bind tighter than powers, so 2^3! is 2^6 = 64. A % after + or − takes that percentage of the number before it (200 + 10% is 220); anywhere else it divides by 100. Use mod for remainders.",
    },
    {
      q: "Is my input ever run as code?",
      a: "No. The text is read by a small parser written for this calculator that understands only numbers, operators, brackets and the fixed list of math functions above. Anything else is rejected with an error message.",
    },
  ],
  examples: [
    {
      title: "Angle of a ramp",
      body: "A ramp rises 3 m over a 4 m run. In DEG mode type atan(3/4) and press =: the angle is 36.8699°.",
    },
    {
      title: "Compound growth",
      body: "1000 × 1.05^10 gives 1,628.89, the value of 1,000 after 10 years at 5% a year.",
    },
    {
      title: "Card hands",
      body: "nCr(52,5) = 2,598,960 different five-card poker hands.",
    },
  ],
  privacy: "local",
});
