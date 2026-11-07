import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-014",
  slug: "retirement-calculator",
  studio: "finance",
  name: "Retirement Calculator",
  title: "Retirement Calculator – Corpus Needed and Monthly Savings Plan",
  description:
    "Plan retirement: see the corpus you need, the monthly savings required and whether your own plan lasts, from your age, expenses, inflation and expected returns.",
  category: "Financial Planning",
  priority: "P0",
  icon: "Sunset",
  keywords: [
    "retirement calculator",
    "retirement corpus calculator",
    "how much do i need to retire",
    "retirement savings calculator",
    "retirement planning calculator",
    "monthly savings for retirement",
    "retirement withdrawal rate",
    "retirement with inflation",
  ],
  intro:
    "This calculator estimates how much money you need on the day you retire and how much you should save each month to get there. It inflates today's monthly expenses to the year you retire, then works out the corpus that can fund those rising expenses until the age you choose, given the return you expect after retirement. It subtracts what your current savings will grow to and turns the remaining gap into a monthly saving. Add your own planned monthly saving to see whether it is enough and the age at which the money would run out.",
  howTo: [
    "Enter your current age, the age you want to retire and your monthly expenses in today's money.",
    "Enter the inflation rate you expect and the age until which the money must last.",
    "Enter your current retirement savings and the returns you expect before and after retirement.",
    "Optionally add a pension or other income, a yearly increase in your savings and the monthly amount you actually plan to save.",
    "Read the corpus needed, the monthly savings required and your starting withdrawal rate, then check the chart and the year-by-year table.",
  ],
  faq: [
    {
      q: "How is the retirement corpus calculated?",
      a: "Today's monthly expenses are raised by inflation until your retirement date. The corpus is the present value, at your expected post-retirement return, of every monthly withdrawal from retirement until the age you plan for, with spending rising each year at the inflation rate. A corpus of exactly that size lasts to the last month of the plan.",
    },
    {
      q: "How is the monthly savings amount worked out?",
      a: "The calculator grows your current savings at the pre-retirement return and subtracts that from the corpus needed. The remaining gap is spread over the months until retirement as a level monthly saving, invested at the start of each month and compounded monthly. If you enter a yearly increase, the first-year amount is lower and rises every year.",
    },
    {
      q: "What return and inflation should I assume?",
      a: "Use conservative long-term figures and compare several. What matters most is the gap between the return and inflation: the calculator shows the real return after inflation. If the return after retirement is below inflation, your savings lose buying power and the corpus needed rises sharply.",
    },
    {
      q: "What is the starting withdrawal rate?",
      a: "It is the first year's spending at retirement divided by the corpus. Rules of thumb often quote 3–4% for a retirement of about 30 years. A higher rate means the money is more likely to run out early, and a longer retirement calls for a lower rate.",
    },
    {
      q: "Does this include pensions, Social Security or taxes?",
      a: "Only if you enter them. Pension or other monthly income, in today's money, reduces the spending that must come from savings. The calculator does not model taxes, fees, one-off costs or changing returns, so treat the result as a planning estimate rather than advice.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only.",
    },
  ],
  examples: [
    {
      title: "Retire at 60 from age 30",
      body: "Spending $4,000 a month in today's money, 3% inflation, plan until 85, returns of 7% before and 5% after retirement, savings of $25,000: the corpus needed at 60 is about $2.25 million (about $0.93 million in today's money) and the monthly saving is about $1,672.",
    },
    {
      title: "Testing your own plan",
      body: "With the same numbers but only $500 a month saved, the projected corpus at 60 is about $816,000, which covers spending only until about age 67 and 7 months.",
    },
  ],
  privacy: "local",
});
