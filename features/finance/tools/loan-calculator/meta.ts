import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-004",
  slug: "loan-calculator",
  studio: "finance",
  name: "Loan Calculator",
  title: "Loan Calculator – Payment, Total Cost and Repayment Schedule",
  description:
    "Work out your monthly loan payment, total interest and total cost with fees, see the full repayment schedule and test the effect of extra monthly payments.",
  category: "Loan Tools",
  priority: "P0",
  icon: "HandCoins",
  keywords: [
    "loan calculator",
    "loan payment calculator",
    "loan repayment schedule",
    "total cost of loan calculator",
    "loan with extra payments calculator",
    "personal loan calculator",
    "loan amortization calculator",
    "loan apr calculator with fees",
  ],
  intro:
    "This calculator shows everything about a standard installment loan: the monthly payment, how much interest you pay, the total you repay, and what the loan really costs once an upfront fee is included. A full repayment schedule shows how each payment is split between interest and principal. You can also add an extra monthly payment to see how many months and how much interest you would save. It works for personal, car, education and business loans with a fixed rate.",
  howTo: [
    "Enter the loan amount, the yearly interest rate and the loan term in years or months.",
    "Optionally add a start date to see calendar dates in the schedule and the payoff month.",
    "Enter any upfront fee, as a percentage of the loan or a flat amount, to see the total cost and the APR including fees.",
    "Optionally enter an extra monthly payment to see how much sooner the loan is repaid and how much interest you save.",
    "Read the payment and costs, then open the yearly or monthly schedule and download it as CSV.",
  ],
  faq: [
    {
      q: "How is the monthly loan payment calculated?",
      a: "Payment = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the loan amount, r is the monthly rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly payments. Each month the interest is charged on the remaining balance and the rest of the payment reduces the principal.",
    },
    {
      q: "What is the difference between the interest rate and the APR?",
      a: "The interest rate is what the lender charges on the balance. The APR shown here also counts the upfront fee: it is the yearly rate that makes all your payments worth exactly the money you actually received (loan amount minus fee). A loan with a fee therefore has a higher APR than its interest rate.",
    },
    {
      q: "How do extra payments help?",
      a: "Extra money goes straight to principal, so every later month charges interest on a smaller balance. The loan ends sooner and total interest falls. The results show the months and interest saved compared with the original schedule. Check that your lender does not charge a prepayment penalty.",
    },
    {
      q: "Does the calculator include insurance, taxes or late fees?",
      a: "No. It covers principal, interest and the one upfront fee you enter. Insurance, taxes, late charges and other costs depend on the lender and should be added to your budget separately.",
    },
    {
      q: "Does this work for variable-rate loans?",
      a: "It assumes one fixed rate for the whole term. For a variable rate, treat the result as an estimate for today's rate and recalculate with the remaining balance and remaining term whenever the rate changes.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only.",
    },
  ],
  examples: [
    {
      title: "Five-year personal loan",
      body: "$25,000 at 8% for 5 years → monthly payment $506.91, total interest $5,414.59, total repaid $30,414.59. With a 1% fee ($250) the APR is about 8.43%.",
    },
    {
      title: "Adding $100 a month",
      body: "The same loan with $100 extra each month is repaid in 49 months instead of 60 and the interest drops to about $4,325, saving roughly $1,089.",
    },
  ],
  privacy: "local",
});
