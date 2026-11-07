import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-002",
  slug: "compound-interest-calculator",
  studio: "finance",
  name: "Compound Interest Calculator",
  title: "Compound Interest Calculator – Future Value and Growth Chart",
  description:
    "Calculate compound interest and future value with annual, monthly, daily or continuous compounding, optional regular deposits, a growth chart and a yearly table.",
  category: "Investment Calculator",
  priority: "P0",
  icon: "TrendingUp",
  keywords: [
    "compound interest calculator",
    "compound interest formula",
    "future value calculator",
    "compound interest with monthly deposits",
    "daily compound interest calculator",
    "investment growth calculator",
    "effective annual rate calculator",
    "rule of 72 calculator",
  ],
  intro:
    "Compound interest is interest earned on both your original money and on the interest it has already earned, which is why savings and investments grow faster the longer they stay invested. Enter the starting amount, the yearly rate, the duration and how often interest is added, and the calculator shows the future value, the total interest and the year-by-year growth. You can also add regular deposits to see how steady saving builds on top of compounding.",
  howTo: [
    "Enter the starting amount (principal), the annual interest rate and how long the money stays invested.",
    "Pick the compounding frequency: annually, quarterly, monthly, daily or continuously.",
    "Optionally add a regular deposit, how often you make it and whether it goes in at the start or end of each period.",
    "Read the future value, total interest, total invested and the effective annual rate.",
    "Use the chart, the yearly or monthly table and the compounding comparison to see how growth builds over time.",
  ],
  faq: [
    {
      q: "What is the compound interest formula?",
      a: "A = P × (1 + r/n)^(n×t), where P is the principal, r is the annual rate as a decimal, n is the number of compounding periods per year and t is the time in years. Compound interest is A − P. With continuous compounding the formula becomes A = P × e^(r×t).",
    },
    {
      q: "How does the compounding frequency change the result?",
      a: "The more often interest is added, the more interest earns interest. At 7% for 10 years, $10,000 grows to $19,671.51 compounded annually, $20,096.61 monthly and $20,136.18 daily. The effective annual rate shows the true yearly growth for the frequency you choose.",
    },
    {
      q: "How are regular deposits handled?",
      a: "Deposits are added at the start or end of each deposit period (monthly, quarterly, half-yearly or yearly). Interest is added at your chosen compounding frequency. When deposits are more frequent than compounding, the calculator uses the equivalent monthly rate, so growth is smooth between compounding dates.",
    },
    {
      q: "What is the effective annual rate?",
      a: "It is the rate that, compounded once a year, gives the same growth as the nominal rate with more frequent compounding. For example, 12% compounded monthly has an effective annual rate of 12.68%. It lets you compare accounts that compound at different frequencies.",
    },
    {
      q: "How long does it take to double my money?",
      a: "Roughly 72 divided by the interest rate, known as the rule of 72. The calculator shows the exact figure for your effective rate: at 7.2% money doubles in about 10 years, and at 10% in about 7.3 years.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only. Results are projections that assume a constant rate; real returns and fees will differ.",
    },
  ],
  examples: [
    {
      title: "Lump sum for 10 years",
      body: "$10,000 at 7% for 10 years, compounded annually → future value $19,671.51 and interest $9,671.51. Compounded monthly the same money grows to $20,096.61.",
    },
    {
      title: "Saving $500 a month",
      body: "$500 deposited at the end of every month at 6% for 20 years, compounded monthly → future value $231,020 from $120,000 deposited, so about $111,020 is interest.",
    },
  ],
  privacy: "local",
});
