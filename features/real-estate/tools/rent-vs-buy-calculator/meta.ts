import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-014",
  slug: "rent-vs-buy-calculator",
  studio: "real-estate",
  name: "Rent vs Buy Calculator",
  title: "Rent vs Buy Calculator – Compare Net Worth and Long-Term Cost",
  description:
    "Compare renting and buying with EMI, rent growth, upkeep and the opportunity cost of your down payment. See the net worth of each path and the break-even year.",
  category: "Buying Tools",
  priority: "P0",
  icon: "ArrowLeftRight",
  keywords: [
    "rent vs buy calculator",
    "should i rent or buy",
    "buy or rent calculator",
    "rent or buy a house",
    "rent vs emi calculator",
    "break even year buying a home",
    "opportunity cost of down payment",
  ],
  intro:
    "Renting or buying is mostly a question of what your money does in each case. This calculator compares the monthly rent against the EMI plus upkeep, then follows both paths month by month. It counts the opportunity cost, because a down payment tied up in a home could have been invested, and it includes buying and selling costs, price growth, rent growth and an optional tax benefit. The result is the net worth you would have under each path after the time you plan to stay, and the year in which buying pulls ahead.",
  howTo: [
    "Enter the home price, down payment, mortgage rate and term, and the one-time buying costs.",
    "Enter the yearly cost of owning (property tax, insurance, upkeep) as a share of the home's value, the expected price growth and your selling costs.",
    "Enter the monthly rent, the yearly rent increase and the return you could earn by investing money instead.",
    "Set how many years you expect to stay in the home.",
    "Read which option leaves you with more net worth, the break-even year, and the year-by-year table and charts.",
  ],
  faq: [
    {
      q: "How does the calculator compare renting and buying?",
      a: "Both paths start with the same money. The renter invests the down payment and buying costs, and each month invests whatever owning would have cost above the rent. When rent is higher than the cost of owning, the buyer invests the difference. At your time horizon, the path with the higher net worth wins.",
    },
    {
      q: "What is opportunity cost?",
      a: "It is the return you give up by locking money into something else. A down payment and closing costs placed in a home do not earn the investment return they could have, so the renter's invested balance counts that return. Use an after-tax return you could realistically earn.",
    },
    {
      q: "Why does buying take years to pull ahead?",
      a: "Buying has large upfront and exit costs: closing costs, and selling costs of several percent when you sell. Early on, interest is most of the EMI, so equity builds slowly. It takes time for price growth and loan repayment to recover those costs.",
    },
    {
      q: "What does the property tax, insurance and upkeep percentage cover?",
      a: "It is the yearly cost of owning the home other than the loan, as a share of its current value: property tax, insurance, repairs, maintenance and any society or HOA charges. One to two percent a year is common in many markets, but check your area.",
    },
    {
      q: "What is not included?",
      a: "Income tax, capital gains tax, moving costs, rent deposits, renovation spending and non-financial factors such as stability or flexibility. Add taxes by using an after-tax return and by lowering the price growth if you expect to pay gains tax.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "$400,000 home vs $2,200 rent",
      body: "20% down, 6.5% for 30 years, 3% buying costs, 2.2% yearly upkeep and taxes, 3.5% price and rent growth, 6% investment return, 6% selling costs. Buying trails renting for the first six years and leads from year 7. After 10 years buying leaves about $259,000 of net worth against about $221,000 for renting.",
    },
  ],
  privacy: "local",
});
