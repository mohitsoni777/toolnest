import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-003",
  slug: "loan-eligibility-calculator",
  studio: "real-estate",
  name: "Loan Eligibility Calculator",
  title: "Home Loan Eligibility Calculator – Estimate Your Loan Range",
  description:
    "Estimate how much home loan you may qualify for from your income, expenses and existing EMIs. See a comfortable-to-maximum loan range and the EMI behind it.",
  category: "Property Finance",
  priority: "P0",
  icon: "BadgePercent",
  keywords: [
    "home loan eligibility calculator",
    "loan eligibility calculator",
    "how much home loan can i get",
    "foir calculator",
    "housing loan eligibility",
    "loan amount based on salary",
    "emi to income ratio",
  ],
  intro:
    "Lenders decide how much to lend by checking how much of your income can safely go to loan EMIs. This calculator does the same sum: it takes your income, living expenses and existing EMIs, applies an EMI limit (FOIR) that you can edit, and works out the loan whose EMI fits. You get a range, from a comfortable loan that protects your savings to the maximum a lender might allow, plus a table showing how the answer changes with the EMI limit and tenure.",
  howTo: [
    "Enter your net monthly income, and the income of a co-applicant if you are applying together.",
    "Enter your monthly living expenses and the EMIs or card dues you already pay.",
    "Set the interest rate and tenure, and optionally your age so the tenure respects the age limit at loan end.",
    "Adjust the lender's EMI limit (FOIR) if you know it. Many lenders use 40–60% of income.",
    "Optionally enter the property price to apply a loan-to-value cap and see the down payment you would need.",
    "Read the estimated loan range, the EMI for each figure and the sensitivity table.",
  ],
  faq: [
    {
      q: "What is FOIR?",
      a: "FOIR stands for Fixed Obligation to Income Ratio. It is the share of your monthly income that goes to fixed obligations such as EMIs. Lenders set a ceiling, often between 40% and 60% of net income, and subtract your existing EMIs to find room for a new loan.",
    },
    {
      q: "Why are there two loan figures?",
      a: "The maximum loan is what a lender's EMI limit allows. The comfortable loan also subtracts your living expenses and the savings you want to keep, so it is the amount you can repay without squeezing your budget. The truth for you usually lies between the two.",
    },
    {
      q: "Does this guarantee my loan will be approved?",
      a: "No. Lenders also check your credit score, employment history, age, the property's legal and valuation status, and their own policies. Treat the result as a planning estimate and confirm with the lender.",
    },
    {
      q: "How does tenure change my eligibility?",
      a: "A longer tenure lowers the EMI for the same loan, so the same income supports a bigger loan. At 8.75% a ₹40,000 EMI supports about ₹19.4 lakh over 5 years but about ₹45.3 lakh over 20 years. The longer loan costs far more interest overall.",
    },
    {
      q: "Why does age matter?",
      a: "Most lenders want the loan to end by retirement, commonly between ages 60 and 70. If you enter your age, the tenure is capped at the years left until that age, which can lower your eligibility.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. All the calculations run in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "₹1 lakh monthly income",
      body: "Income ₹1,00,000, expenses ₹45,000, existing EMIs ₹10,000, 8.75% for 20 years, 50% EMI limit → maximum EMI ₹40,000 supports about ₹45.3 lakh; the comfortable EMI of ₹35,000 supports about ₹39.6 lakh.",
    },
  ],
  privacy: "local",
});
