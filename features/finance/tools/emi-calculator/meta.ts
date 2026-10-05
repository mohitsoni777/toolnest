import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-003",
  slug: "emi-calculator",
  studio: "finance",
  name: "EMI Calculator",
  title: "EMI Calculator – Monthly Loan EMI with Amortization Schedule",
  description:
    "Calculate your monthly loan EMI, total interest and total payment, with a yearly or monthly amortization schedule and charts. Free and private.",
  category: "Loan Calculator",
  priority: "P0",
  icon: "Landmark",
  keywords: ["emi calculator", "loan emi calculator", "home loan emi", "car loan emi", "personal loan emi", "amortization schedule", "monthly installment calculator"],
  intro:
    "An EMI (equated monthly installment) is the fixed amount you pay every month until a loan is repaid. This calculator uses the standard reducing-balance formula used by banks for home, car, personal and education loans, and shows how each payment splits between interest and principal over the life of the loan.",
  howTo: [
    "Enter the loan amount you plan to borrow.",
    "Enter the annual interest rate offered by your lender.",
    "Enter the tenure in years or months.",
    "Read your monthly EMI, total interest and total payment instantly.",
    "Open the yearly or monthly schedule to see how the balance falls over time, and download it as CSV.",
  ],
  faq: [
    {
      q: "How is EMI calculated?",
      a: "EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the loan amount, r is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the number of months. This is the reducing-balance method most lenders use.",
    },
    {
      q: "Why is most of my early EMI going to interest?",
      a: "Interest is charged on the outstanding balance, which is highest at the start of the loan. As you repay principal, the interest part of each EMI shrinks and the principal part grows, even though the EMI itself stays the same.",
    },
    {
      q: "Does a longer tenure reduce my EMI?",
      a: "Yes. Spreading the loan over more months lowers the monthly EMI, but you pay interest for longer, so the total interest goes up. Compare a few tenures to find a balance you can afford.",
    },
    {
      q: "Does this include processing fees or insurance?",
      a: "No. The result covers principal and interest only. Lenders may add processing fees, insurance or taxes, which you should add to your budget separately.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only so you can come back to them.",
    },
  ],
  examples: [
    {
      title: "Home loan",
      body: "₹10,00,000 at 8.5% for 20 years → EMI ≈ ₹8,678, total interest ≈ ₹10.83 lakh, total payable ≈ ₹20.83 lakh.",
    },
  ],
  privacy: "local",
});
