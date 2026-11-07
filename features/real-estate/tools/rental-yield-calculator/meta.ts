import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-011",
  slug: "rental-yield-calculator",
  studio: "real-estate",
  name: "Rental Yield Calculator",
  title: "Rental Yield Calculator – Gross, Net, Cap Rate & Cash-on-Cash",
  description:
    "Calculate gross and net rental yield, cap rate and cash-on-cash return from the property value and monthly rent, after vacancy, costs and an optional loan.",
  category: "Investment Tools",
  priority: "P0",
  icon: "TrendingUp",
  keywords: [
    "rental yield calculator",
    "gross rental yield",
    "net rental yield calculator",
    "cap rate calculator",
    "cash on cash return calculator",
    "rental property return",
    "gross rent multiplier",
  ],
  intro:
    "Rental yield tells you how much a property earns each year compared with what it costs. This calculator starts with the classic formula, annual rent divided by property value, and goes further: it deducts vacancy, management fees, property tax, insurance and maintenance to give the net yield and cap rate, and, if you are buying with a loan, the cash-on-cash return, loan payments and cash flow. Use it to compare rental properties on the same footing.",
  howTo: [
    "Pick your currency and enter the property value and the monthly rent.",
    "Enter vacancy, management fee, property tax and insurance, maintenance and the purchase costs you pay when buying.",
    "Switch on financing if you are using a loan, then enter the down payment, interest rate and term.",
    "Read the gross yield, net yield, cap rate and, with a loan, the cash-on-cash return and monthly cash flow.",
    "Check the yearly income statement and the charts to see where the rent goes.",
  ],
  faq: [
    {
      q: "How is rental yield calculated?",
      a: "Gross rental yield = annual rent ÷ property value × 100. For example, rent of ₹25,000 a month is ₹3,00,000 a year, and on a ₹75,00,000 property that is a 4% gross yield.",
    },
    {
      q: "What is the difference between gross yield, net yield and cap rate?",
      a: "Gross yield uses rent only. Net operating income (NOI) subtracts vacancy and running costs. Cap rate is NOI divided by the property value, and net yield is NOI divided by the price plus purchase costs. Cap rate and net yield ignore your loan.",
    },
    {
      q: "What is cash-on-cash return?",
      a: "It is the yearly cash flow after loan payments divided by the cash you invested, which is the down payment plus purchase costs. It shows the return on your own money, so it rises or falls with the amount you borrow and the interest rate.",
    },
    {
      q: "What vacancy rate should I use?",
      a: "Vacancy is the share of the year the property is empty between tenants. Five percent is about 2.5 weeks a year. Use a higher figure in slow rental markets or for properties that need preparing between tenants.",
    },
    {
      q: "Does the result include tax or price growth?",
      a: "No. Everything is before income tax, and it shows rental return only, not appreciation. The Property ROI Calculator and Real Estate Investment Analyzer add price growth and holding periods.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "₹75 lakh flat renting at ₹25,000 a month",
      body: "Gross yield 4.0%. After 5% vacancy and ₹30,000 a year of tax, insurance and upkeep, NOI is ₹2,55,000 a year, giving a cap rate of 3.4% and a net yield of 3.24% on a total cost of ₹78.75 lakh.",
    },
  ],
  privacy: "local",
});
