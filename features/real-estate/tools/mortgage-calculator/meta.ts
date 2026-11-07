import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-001",
  slug: "mortgage-calculator",
  studio: "real-estate",
  name: "Mortgage Calculator",
  title: "Mortgage Calculator – Monthly Payment, Interest & Amortization",
  description:
    "Calculate your monthly mortgage payment (EMI), total interest and total cost, with extra payments, taxes and a full amortization schedule. Free and private.",
  category: "Property Finance",
  priority: "P0",
  icon: "House",
  keywords: [
    "mortgage calculator",
    "home loan calculator",
    "mortgage payment calculator",
    "monthly mortgage payment",
    "mortgage amortization schedule",
    "extra payment mortgage calculator",
    "home loan emi calculator",
  ],
  intro:
    "A mortgage calculator turns three numbers, the loan amount, the interest rate and the loan duration, into your monthly payment (EMI), the total interest you will pay and the total cost of the loan. This one also lets you add an extra monthly payment, property tax, insurance and HOA or maintenance costs, and it shows the full amortization schedule so you can see how quickly the balance falls.",
  howTo: [
    "Pick your currency and enter the loan amount, which is the home price minus your down payment.",
    "Enter the annual interest rate and the loan duration in years or months.",
    "Optionally add an extra monthly payment, yearly property tax, home insurance and HOA or maintenance costs.",
    "Read the monthly EMI, total interest and total payment, and see how much a faster payoff would save.",
    "Open the yearly or monthly schedule to see how each payment splits between principal and interest, and download it as CSV.",
  ],
  faq: [
    {
      q: "How is a mortgage payment calculated?",
      a: "EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the loan amount, r is the monthly rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly payments. This is the standard fixed-rate, reducing-balance formula.",
    },
    {
      q: "Is the EMI my full monthly housing payment?",
      a: "No. The EMI covers principal and interest only. Property tax, home insurance, HOA or maintenance fees and, in some countries, mortgage insurance are separate costs. Enter them in the optional fields to see your total monthly payment.",
    },
    {
      q: "How much does an extra monthly payment save?",
      a: "Extra money goes straight to principal, so you pay interest on a smaller balance. Adding $200 a month to a $350,000 loan at 6.5% over 30 years saves about $108,000 in interest and clears the loan roughly 6 years and 2 months early.",
    },
    {
      q: "Does this work for adjustable-rate mortgages?",
      a: "It assumes one fixed rate for the whole term. For an adjustable-rate loan, recalculate when the rate changes, using your remaining balance and the remaining months as the new loan amount and duration.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only, so you can come back to them.",
    },
  ],
  examples: [
    {
      title: "30-year fixed-rate loan",
      body: "$350,000 at 6.5% for 30 years → EMI ≈ $2,212, total interest ≈ $446,406, total payment ≈ $796,406.",
    },
    {
      title: "Same loan with $200 extra every month",
      body: "The loan is cleared in 23 years 10 months instead of 30, and total interest falls from about $446,406 to about $338,309.",
    },
  ],
  privacy: "local",
});
