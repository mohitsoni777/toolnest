import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-004",
  slug: "down-payment-calculator",
  studio: "real-estate",
  name: "Down Payment Calculator",
  title: "Down Payment Calculator – Cash Needed to Buy a Home",
  description:
    "Work out your down payment, loan amount and total initial payment from the property price, and see how a bigger down payment changes your EMI and interest.",
  category: "Property Finance",
  priority: "P0",
  icon: "HandCoins",
  keywords: [
    "down payment calculator",
    "how much down payment for a house",
    "home down payment calculator",
    "initial payment calculator",
    "loan to value calculator",
    "20 percent down payment",
    "closing costs and down payment",
  ],
  intro:
    "The down payment is the part of the price you pay from your own money, and the rest is financed by a loan. Start from the property price and whichever number you already know, the down payment percentage, the amount or the loan, and this calculator fills in the others. It adds closing and registration costs to show the full cash you need at purchase, compares the EMI at different down payments, and estimates how long it will take to save the money.",
  howTo: [
    "Enter the property price and choose what you know: a down payment percentage, a down payment amount or a loan amount.",
    "Enter closing and registration costs as a percentage of the price, plus any other upfront costs.",
    "Set the interest rate and loan duration to see the EMI and total interest.",
    "Optionally enter what you have saved and what you can save each month to see how long it will take to reach the initial payment.",
    "Use the table and chart to compare the EMI and interest at 5% to 50% down.",
  ],
  faq: [
    {
      q: "How much should I put down on a house?",
      a: "There is no single right answer. A larger down payment lowers the loan, the EMI and the total interest, but it also uses up cash you may need for emergencies. Twenty percent is a common benchmark, and the table shows what each step does to your EMI.",
    },
    {
      q: "What is the difference between the down payment and the initial payment?",
      a: "The down payment is the share of the price you pay yourself. The initial payment adds closing costs, stamp duty, registration, brokerage and other costs due at purchase, so it is the real amount of cash you need on day one.",
    },
    {
      q: "What happens if I put down less than 20%?",
      a: "In some countries, such as the US, lenders ask for mortgage insurance (PMI) when the down payment is under 20%, which adds to your monthly cost. Rules and costs differ by lender and country, so ask yours.",
    },
    {
      q: "How is the time to save calculated?",
      a: "It finds the number of months until your savings plus your monthly savings, and any yearly return you enter, reach the initial payment. If your savings already cover it, the tool tells you so.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "20% down on a $400,000 home",
      body: "Down payment $80,000, loan $320,000. At 6.5% for 30 years the EMI is about $2,023. With 3% closing costs ($12,000), the cash needed at purchase is $92,000.",
    },
  ],
  privacy: "local",
});
