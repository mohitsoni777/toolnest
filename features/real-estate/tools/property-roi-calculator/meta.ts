import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-012",
  slug: "property-roi-calculator",
  studio: "real-estate",
  name: "Property ROI Calculator",
  title: "Property ROI Calculator – Profit, ROI & IRR on Real Estate",
  description:
    "Work out your real estate return: enter the purchase cost, rent, expenses and sale assumptions to get net profit, ROI, annual ROI and IRR, with or without a loan.",
  category: "Investment Tools",
  priority: "P0",
  icon: "ChartLine",
  keywords: [
    "property roi calculator",
    "real estate roi calculator",
    "rental property roi",
    "return on investment property",
    "real estate profit calculator",
    "house flip roi calculator",
    "property irr calculator",
  ],
  intro:
    "Return on investment answers a simple question: for the money you put into a property, how much did you get back? This calculator adds up the purchase cost, buying costs and renovation, the rent you collect and the running costs you pay over your holding period, and the sale price you expect, then reports your net profit, total ROI, average yearly ROI and IRR. A loan is optional, and when you use one the ROI is measured on your own cash.",
  howTo: [
    "Enter the purchase price, buying costs and any renovation or other upfront cost.",
    "Enter the monthly rent, vacancy and yearly running costs, and how fast rent and costs rise. Use zero rent for a flip.",
    "Set the holding period, expected yearly price growth and the selling costs.",
    "Switch on financing if you are using a loan, then enter the down payment, interest rate and term.",
    "Read the net profit, ROI and IRR, then review the breakdown chart and the year-by-year table.",
  ],
  faq: [
    {
      q: "How is property ROI calculated?",
      a: "ROI = net profit ÷ cash invested × 100. Net profit is the rent you collect minus running costs and any loan payments, plus the net proceeds of the sale (sale price less selling costs and the loan balance), minus the cash you invested at the start.",
    },
    {
      q: "What counts as cash invested?",
      a: "The down payment, or the whole price if you pay in cash, plus buying costs such as stamp duty and closing fees and any renovation or upfront cost. Loan payments are counted as they happen, as costs over the holding period.",
    },
    {
      q: "What is the difference between ROI and IRR?",
      a: "ROI is the total gain divided by the investment, so it ignores timing. IRR is the yearly rate that makes the cash in and out balance, so profit that arrives later counts for less. Use IRR to compare investments held for different times.",
    },
    {
      q: "Does a loan increase my ROI?",
      a: "It can. A loan reduces the cash you put in, so the same profit is a larger percentage of it, as long as the property earns more than the loan costs. It also magnifies losses and adds interest, so a falling market hurts more.",
    },
    {
      q: "Does this include income tax and capital gains tax?",
      a: "No. All figures are before tax. Rental income tax and capital gains tax depend on your country and situation, so subtract them separately for an after-tax view.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "Five-year all-cash hold",
      body: "$300,000 plus 3% buying costs and $10,000 renovation is $319,000 invested. Rent of $1,900 a month with 5% vacancy and $5,500 of yearly costs, both rising 3% a year, plus 4% yearly price growth and 3% selling costs, gives a net profit of about $120,800 over 5 years, a total ROI near 37.9% and an IRR of about 7.3%.",
    },
  ],
  privacy: "local",
});
