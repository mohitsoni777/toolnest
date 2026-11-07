import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-016",
  slug: "savings-goal-calculator",
  studio: "finance",
  name: "Savings Goal Calculator",
  title: "Savings Goal Calculator – Monthly Savings Needed to Reach a Goal",
  description:
    "Find the monthly savings needed to reach a goal by a date, or how long it takes at a given deposit, with interest, current savings and optional inflation.",
  category: "Personal Finance",
  priority: "P0",
  icon: "Target",
  keywords: [
    "savings goal calculator",
    "how much to save each month",
    "savings calculator",
    "time to reach savings goal",
    "monthly savings needed",
    "save for a house calculator",
    "emergency fund goal calculator",
    "savings goal with interest",
  ],
  intro:
    "Whether you are saving for a house deposit, a car, a wedding, a trip or an emergency fund, this calculator turns a goal into a monthly number. Enter the goal, how long you have and what you already have saved, and it shows how much to deposit every month, taking interest into account. Or enter the amount you can save each month and it shows how long it will take. You can raise the goal for inflation, choose whether you deposit at the start or end of the month, and see a chart and schedule of your progress.",
  howTo: [
    "Choose whether to find the monthly savings needed or the time to reach the goal.",
    "Enter your savings goal and, for the monthly amount, the time you have; for the time, the monthly deposit you can afford.",
    "Enter your current savings and the interest rate your savings earn (use 0 for cash that earns nothing).",
    "Optionally enter an inflation rate to raise the goal over time, and tick the box if you deposit at the start of each month.",
    "Read the result, the interest earned and the weekly equivalent, then check the chart and the yearly or monthly schedule.",
  ],
  faq: [
    {
      q: "How is the monthly savings amount calculated?",
      a: "The calculator grows your current savings at the monthly interest rate and subtracts that from the goal. The remaining amount is divided by the future value of saving 1 a month: Deposit = (goal − current × (1 + i)^n) ÷ [((1 + i)^n − 1) ÷ i], where i is the monthly rate and n is the number of months. Deposits at the start of the month are multiplied by (1 + i).",
    },
    {
      q: "How is the time to reach the goal found?",
      a: "The calculator simulates your balance month by month: it adds interest, adds your deposit and checks whether the goal is reached. The answer is the first whole month in which the balance is at least the goal. If the goal is not reached within 100 years it tells you to raise the deposit or interest rate.",
    },
    {
      q: "Why add inflation to a savings goal?",
      a: "A goal such as a $20,000 down payment may cost more by the time you reach it. When you enter an inflation rate, the goal is treated as today's money and is raised by that rate every month until the target date, so you save enough for what it will actually cost.",
    },
    {
      q: "What interest rate should I use?",
      a: "Use the rate your savings account, deposit or investment actually pays, after tax if you can. Rates change over time, so try a few values. If your money sits in cash at home or in an account that pays nothing, enter 0 and the calculator splits the goal evenly over the months.",
    },
    {
      q: "Does it matter whether I deposit at the start or end of the month?",
      a: "Slightly. A deposit made at the start of the month earns one extra month of interest, so the monthly amount needed is a little lower. The difference grows with the interest rate and the length of the plan.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only.",
    },
  ],
  examples: [
    {
      title: "$20,000 in 3 years",
      body: "Goal $20,000, current savings $2,000, interest 4%, 3 years → deposit about $464.77 a month (about $107 a week). Your deposits total about $16,732 and interest about $1,268.",
    },
    {
      title: "How long with $400 a month?",
      body: "The same goal with $400 a month saved at the end of each month takes 42 months, or 3 years 6 months, ending with about $20,301.",
    },
  ],
  privacy: "local",
});
