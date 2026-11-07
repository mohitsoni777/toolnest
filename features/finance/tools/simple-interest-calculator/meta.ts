import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-001",
  slug: "simple-interest-calculator",
  studio: "finance",
  name: "Simple Interest Calculator",
  title: "Simple Interest Calculator – Interest and Total Amount (P × R × T)",
  description:
    "Calculate simple interest and the total amount from principal, rate and time in years, months or days. Solve for any value and see a growth table.",
  category: "Interest Calculator",
  priority: "P0",
  icon: "Percent",
  keywords: [
    "simple interest calculator",
    "simple interest formula",
    "calculate simple interest",
    "si = prt calculator",
    "simple interest per month",
    "interest on loan calculator",
    "simple interest for days",
    "find principal rate or time",
  ],
  intro:
    "Simple interest is interest charged only on the original amount (the principal), so it grows by the same amount every period. It is used for short-term loans, some bonds, auto and personal loans quoted as simple interest, and for school and exam problems. Enter the principal, the rate and the time to get the interest and the total amount, or switch the calculator to find the principal, the rate or the time instead.",
  howTo: [
    "Choose what you want to find: interest and total amount (the default), principal, rate or time.",
    "Enter the principal and the interest rate, and pick whether the rate is per year or per month.",
    "Enter the time period and choose years, months or days.",
    "Read the interest earned and the total amount, with the interest per year and per month.",
    "Check the table to see how the balance grows period by period, and copy the results or download the table as CSV.",
  ],
  faq: [
    {
      q: "What is the simple interest formula?",
      a: "Simple interest I = P × R × T, where P is the principal, R is the yearly rate written as a decimal (6% = 0.06) and T is the time in years. The total amount is A = P + I. For example, $10,000 at 6% for 3 years earns $1,800, so you end with $11,800.",
    },
    {
      q: "How are months and days converted to years?",
      a: "Months are divided by 12 and days by 365. So 6 months is 0.5 years and 90 days is about 0.2466 years. Some lenders use a 360-day year, which gives slightly more interest for the same number of days; ask your lender which convention applies.",
    },
    {
      q: "How is simple interest different from compound interest?",
      a: "Simple interest is always calculated on the original principal. Compound interest is calculated on the principal plus the interest already earned, so it grows faster over longer periods. The notes under the results show how much more the same amount would earn with yearly compounding.",
    },
    {
      q: "Can I find the rate, the principal or the time instead?",
      a: "Yes. Use the Principal, Rate or Time options at the top. The calculator rearranges the formula: P = I ÷ (R × T), R = I ÷ (P × T) and T = I ÷ (P × R), using the interest amount you enter.",
    },
    {
      q: "What if the rate is quoted per month?",
      a: "Choose 'per month' next to the rate. The calculator multiplies it by 12 to get the yearly rate, so 1.5% per month is treated as 18% per year. This is common for informal loans.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only, so you can come back to them.",
    },
  ],
  examples: [
    {
      title: "Personal loan for 3 years",
      body: "$10,000 at 6% per year for 3 years → interest = 10,000 × 0.06 × 3 = $1,800, total amount = $11,800, or $50 of interest per month.",
    },
    {
      title: "Short-term loan quoted per month",
      body: "₹50,000 at 1.5% per month for 8 months → yearly rate 18%, interest = 50,000 × 0.18 × 8/12 = ₹6,000, total repayable = ₹56,000.",
    },
  ],
  privacy: "local",
});
