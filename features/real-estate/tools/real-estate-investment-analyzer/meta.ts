import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-013",
  slug: "real-estate-investment-analyzer",
  studio: "real-estate",
  name: "Real Estate Investment Analyzer",
  title: "Real Estate Investment Analyzer – ROI, Cash Flow, Yield & IRR",
  description:
    "Analyze a rental property: ROI, IRR, cash flow, cap rate, yield and growth over your holding period, with a year-by-year projection and an investment scorecard.",
  category: "Investment Tools",
  priority: "P0",
  icon: "ChartNoAxesCombined",
  keywords: [
    "real estate investment analyzer",
    "rental property analysis",
    "real estate investment calculator",
    "cash flow calculator rental",
    "rental property irr",
    "dscr calculator",
    "property investment analysis",
  ],
  intro:
    "This analyzer projects a rental property over the years you plan to hold it. Enter the purchase, the loan, the rent and the running costs, and how fast rent, costs and prices will grow, and it shows the year-by-year cash flow, the growth of value and equity, and the headline metrics: ROI, IRR, cash-on-cash return, cap rate, yield and debt service coverage. A scorecard then screens the deal against your own targets and common rules of thumb.",
  howTo: [
    "Enter the purchase price, buying costs and any renovation, then the down payment, interest rate and loan term.",
    "Enter the monthly rent, vacancy, management fee and the yearly operating costs, plus how quickly rent and costs rise.",
    "Set the expected yearly price growth, the holding period and the selling costs.",
    "Set your target cash-on-cash return and IRR for the scorecard.",
    "Read the headline metrics and the scorecard, then study the charts and the year-by-year table.",
  ],
  faq: [
    {
      q: "Which metrics does the analyzer report?",
      a: "ROI and IRR for the whole holding period, year-1 cash flow, cash-on-cash return, cap rate, gross and net yield, debt service coverage, break-even occupancy and the growth of property value and equity. The table shows each year's rent, costs, loan payments, cash flow, value and profit if sold.",
    },
    {
      q: "What is the difference between cap rate and cash-on-cash return?",
      a: "Cap rate is year-1 net operating income divided by the price, so it ignores financing. Cash-on-cash return is year-1 cash flow after loan payments divided by the cash you invested, so it reflects your loan.",
    },
    {
      q: "What is debt service coverage, and what is a good level?",
      a: "It is net operating income divided by the yearly loan payments. A value of 1 means income exactly covers the loan. Lenders often want about 1.2 to 1.25 or more, so the scorecard checks for 1.25.",
    },
    {
      q: "How are the scorecard checks decided?",
      a: "They compare year-1 figures with your targets and common investor rules of thumb: non-negative cash flow, cash-on-cash and IRR against your targets, cap rate above the loan rate, coverage of at least 1.25, break-even occupancy of 85% or lower and the 1% rent-to-price rule. They are a quick screen, not advice.",
    },
    {
      q: "Does the projection include taxes?",
      a: "No. All results are before income tax and capital gains tax. Tax rules, depreciation and deductions differ widely, so work out an after-tax view separately.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "$300,000 rental with 25% down",
      body: "6.75% for 30 years, $2,200 rent, 5% vacancy, 8% management and $7,200 of yearly costs, with 3% rent and cost growth and 4% price growth over 10 years. Year-1 cash flow is slightly negative (about −$1,640), yet the 10-year IRR is about 10.2% and the total ROI about 166%, so nearly all of the return comes from price growth and loan paydown rather than rent.",
    },
  ],
  privacy: "local",
});
