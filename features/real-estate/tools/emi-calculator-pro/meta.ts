import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-002",
  slug: "emi-calculator-pro",
  studio: "real-estate",
  name: "EMI Calculator Pro",
  title: "EMI Calculator Pro – Prepayment, Step-Up & Amortization",
  description:
    "Advanced EMI calculator for property loans: prepayments, step-up EMI, processing fees, effective rate and a full monthly or yearly amortization schedule.",
  category: "Finance Tools",
  priority: "P0",
  icon: "Landmark",
  keywords: [
    "emi calculator pro",
    "home loan emi calculator with prepayment",
    "step up emi calculator",
    "loan amortization schedule",
    "prepayment calculator home loan",
    "effective interest rate calculator",
    "property loan emi",
  ],
  intro:
    "EMI Calculator Pro goes beyond the basic installment formula. Besides the monthly EMI, total interest and a full amortization schedule, it models what happens when you prepay part of the principal, pay extra each month, raise your EMI every year, or pay processing fees, and it shows the effective interest rate once those fees are included. It is built for home and other property loans that run for many years.",
  howTo: [
    "Pick your currency, then enter the loan amount, the annual interest rate and the tenure in years or months.",
    "Add the processing fee and any other upfront charges to see the effective interest rate and the total cost of borrowing.",
    "Optionally enter a one-time prepayment, a yearly prepayment, an extra amount with every EMI or a yearly step-up, and choose whether prepayments shorten the tenure or lower the EMI.",
    "Compare the interest saved and the new loan end date with the standard schedule in the results and charts.",
    "Open the yearly or monthly schedule, optionally with a first EMI date, and download it as CSV.",
  ],
  faq: [
    {
      q: "How is the EMI calculated?",
      a: "EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the principal, r is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly installments. Interest is charged on the outstanding balance each month.",
    },
    {
      q: "Should a prepayment shorten the tenure or lower the EMI?",
      a: "Keeping the EMI and shortening the tenure saves more interest, because you keep paying the same amount against a smaller balance. Lowering the EMI keeps the end date but eases your monthly budget. Check your lender's rules, as some allow only one of the two.",
    },
    {
      q: "What does the step-up option do?",
      a: "A step-up plan raises your EMI by a fixed percentage every 12 months. Because you pay more over time, the loan clears sooner. For example, a 5% yearly step-up on ₹50,00,000 at 8.5% over 20 years ends the loan in about 12 years 3 months.",
    },
    {
      q: "What is the effective interest rate?",
      a: "It is the yearly rate at which your payments repay what you actually received, which is the loan minus upfront fees. With a 1% processing fee, an 8.5% loan over 20 years works out to an effective rate of about 8.64%.",
    },
    {
      q: "Are prepayment penalties or GST on fees included?",
      a: "No. Many floating-rate home loans have no prepayment charge, but rules differ by lender and loan type. Enter any taxes in the fee fields yourself, and confirm prepayment terms with your lender.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only, so you can come back to them.",
    },
  ],
  examples: [
    {
      title: "₹50 lakh home loan",
      body: "₹50,00,000 at 8.5% for 20 years → EMI ≈ ₹43,391, total interest ≈ ₹54.14 lakh, total payment ≈ ₹1.04 crore.",
    },
    {
      title: "Prepaying ₹1 lakh every year",
      body: "The same loan with a ₹1,00,000 prepayment at the end of each year closes in 14 years instead of 20 and cuts total interest from about ₹54.14 lakh to about ₹35.58 lakh.",
    },
  ],
  privacy: "local",
});
