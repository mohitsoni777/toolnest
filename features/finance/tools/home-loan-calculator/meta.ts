import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-005",
  slug: "home-loan-calculator",
  studio: "finance",
  name: "Home Loan Calculator",
  title: "Home Loan Calculator – EMI, Down Payment and Total Cost of a Home",
  description:
    "Calculate your home loan EMI from property value, down payment, interest rate and tenure. See total interest, upfront costs, prepayment savings and the schedule.",
  category: "Loan Tools",
  priority: "P0",
  icon: "House",
  keywords: [
    "home loan calculator",
    "home loan emi calculator",
    "housing loan calculator",
    "down payment calculator",
    "home loan prepayment calculator",
    "home loan amortization schedule",
    "total cost of home loan",
    "emi to income ratio",
  ],
  intro:
    "A home loan is usually the largest loan a household takes, so small differences in the down payment, rate or tenure change the total cost by lakhs. Enter the property value, your down payment, the interest rate and the tenure to get the monthly EMI, the total interest and the total you will pay for the home. You can add stamp duty, processing fees and running costs, test monthly or yearly prepayments, and check what share of your income the EMI takes. The schedule shows how the balance falls year by year.",
  howTo: [
    "Enter the property value and your down payment, as a percentage of the value or as an amount.",
    "Enter the yearly interest rate and the loan tenure in years or months.",
    "Optionally add the processing fee, stamp duty and registration, other one-time costs and the running costs of owning the home.",
    "Optionally enter an extra EMI each month or a yearly lump-sum prepayment, and your monthly income to check affordability.",
    "Read the EMI, total interest and total cost, then open the yearly or monthly schedule and download it as CSV.",
  ],
  faq: [
    {
      q: "How is the home loan EMI calculated?",
      a: "EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the loan amount (property value minus down payment), r is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly installments. Interest is charged on the outstanding balance each month, so it falls as you repay.",
    },
    {
      q: "How much down payment do I need?",
      a: "In India, RBI's loan-to-value limits for housing loans allow lenders to finance up to 90% of the property value for loans up to ₹30 lakh, 80% for loans up to ₹75 lakh and 75% above that, so you need at least 10%, 20% or 25% as down payment. Lenders can set stricter limits, and stamp duty and fees are usually paid from your own funds. Check your lender's current terms.",
    },
    {
      q: "How do prepayments reduce my interest?",
      a: "A prepayment goes directly to principal, so every later EMI is charged interest on a smaller balance. The loan ends earlier and total interest falls. For example, an extra ₹5,000 a month on a ₹40 lakh loan at 8.5% over 20 years clears it in about 14 years 10 months. Confirm with your lender whether prepayment charges apply.",
    },
    {
      q: "What share of my income should the EMI be?",
      a: "Lenders commonly prefer all loan EMIs together to stay below about 40–50% of your monthly income. Enter your take-home income to see the percentage; a lower ratio leaves room for other expenses and rate changes.",
    },
    {
      q: "Does this include insurance, property tax and maintenance?",
      a: "Only if you enter them. The running-cost fields add property tax, insurance and maintenance to your monthly outgo, but they are not part of the loan EMI itself. Stamp duty, registration, processing fees and other one-time costs are included in the upfront cash and total cost.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are remembered on this device only. The calculator assumes a fixed rate for the whole tenure; for a floating-rate loan, recalculate when the rate changes.",
    },
  ],
  examples: [
    {
      title: "₹50 lakh home, 20% down",
      body: "Property ₹50,00,000, down payment 20% (₹10,00,000), loan ₹40,00,000 at 8.5% for 20 years → EMI ≈ ₹34,713, total interest ≈ ₹43.31 lakh, total payable ≈ ₹83.31 lakh.",
    },
    {
      title: "Adding a yearly prepayment",
      body: "The same loan with ₹1,00,000 prepaid at the end of every year is cleared in 13 years instead of 20, and the interest falls to about ₹26.4 lakh.",
    },
  ],
  privacy: "local",
});
