import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-015",
  slug: "inflation-calculator",
  studio: "finance",
  name: "Inflation Calculator",
  title: "Inflation Calculator – Future Cost and Purchasing Power",
  description:
    "Calculate what an amount will cost after inflation, what a future sum is worth in today's money, or the average inflation rate between two prices.",
  category: "Finance Utility",
  priority: "P0",
  icon: "Flame",
  keywords: [
    "inflation calculator",
    "future value after inflation",
    "purchasing power calculator",
    "inflation adjusted value",
    "average inflation rate calculator",
    "real rate of return calculator",
    "cost of living calculator inflation",
    "value of money in future",
  ],
  intro:
    "Inflation raises prices over time, so the same amount of money buys less each year. This calculator has three modes: it shows what something that costs a given amount today will cost after a number of years, what a future sum is worth in today's money, and the average yearly inflation rate implied by two prices. Enter your own inflation rate, because it depends on the country, the period and what you buy. A year-by-year table and chart show how fast buying power erodes, and an optional return on savings gives your real return after inflation.",
  howTo: [
    "Choose a mode: future cost, purchasing power or inflation rate.",
    "Enter the amount (or the two prices), the inflation rate and the number of years.",
    "Optionally enter the return you earn on your savings to see the real return after inflation.",
    "Read the result, the loss of purchasing power and how long prices take to double.",
    "Open the table or the chart to see the effect year by year, and copy the results or download the table as CSV.",
  ],
  faq: [
    {
      q: "How is the future cost calculated?",
      a: "Future cost = amount × (1 + inflation rate)^years. For example, something that costs $10,000 today costs $13,439 after 10 years at 3% inflation. Each year's price rise is applied on top of the previous year's higher price, which is why the increase compounds.",
    },
    {
      q: "What does purchasing power mean?",
      a: "Purchasing power is how much you can buy with a sum of money. A future amount divided by (1 + inflation)^years gives its worth in today's money. At 3% inflation, $10,000 received in 10 years buys what about $7,441 buys today, a loss of roughly 26%.",
    },
    {
      q: "How is the average inflation rate found?",
      a: "In the inflation rate mode the calculator uses average rate = (ending price ÷ starting price)^(1 ÷ years) − 1. A price that rose from 100 to 160 in 10 years implies about 4.81% a year. This is a compound average, not the simple average of yearly changes.",
    },
    {
      q: "Which inflation rate should I use?",
      a: "Official figures come from your country's statistics office or central bank, and they differ between countries, years and categories such as food, housing, health and education. The calculator does not fetch live data, so enter the rate you want to test; trying a few values is a good way to see the range.",
    },
    {
      q: "What is the real rate of return?",
      a: "It is your return after inflation: (1 + nominal return) ÷ (1 + inflation) − 1. If your savings earn 7% while prices rise 3%, your real return is about 3.88%, not 4%. Enter your return in the optional field to see it.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only.",
    },
  ],
  examples: [
    {
      title: "Cost in 10 years",
      body: "$10,000 today at 3% inflation → $13,439 in 10 years. Today's $10,000 will buy only about $7,441 worth of today's goods, and prices double in about 23.4 years.",
    },
    {
      title: "Average inflation between two prices",
      body: "A basket that cost 100 ten years ago and costs 160 now → prices rose 60% in total, an average of about 4.81% a year.",
    },
  ],
  privacy: "local",
});
