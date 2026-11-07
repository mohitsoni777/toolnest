import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-005",
  slug: "property-affordability-calculator",
  studio: "real-estate",
  name: "Property Affordability Calculator",
  title: "Property Affordability Calculator – What Can You Afford?",
  description:
    "Find the property price you can afford from your income, savings and expenses. See conservative, balanced and stretch prices with the down payment, loan and EMI.",
  category: "Buying Tools",
  priority: "P0",
  icon: "Wallet",
  keywords: [
    "house affordability calculator",
    "how much house can i afford",
    "property affordability calculator",
    "home buying budget calculator",
    "affordable home price",
    "income based home price calculator",
    "how much property can i buy",
  ],
  intro:
    "This calculator works backward from your budget. You enter your monthly income, living expenses, existing debts and the cash you can put into a purchase, and it finds the highest property price that fits three comfort levels. It accounts for the loan EMI, running costs such as property tax and upkeep, closing costs and the lender's minimum down payment, so the answer is a price you can pay, not just a loan size.",
  howTo: [
    "Enter your monthly household income after tax, your living expenses and any existing EMIs or debts.",
    "Enter the cash you can use for the down payment and closing costs, keeping your emergency fund separate.",
    "Set the interest rate, loan duration, minimum down payment, closing costs and yearly running costs for your market.",
    "Choose the share of income you are comfortable spending on loan payments. The conservative and stretch cases move 10 points either side.",
    "Read the affordable price range, then compare the down payment, loan and monthly payment at each level in the table.",
  ],
  faq: [
    {
      q: "How is the affordable price calculated?",
      a: "The tool finds the largest monthly housing payment you can carry at each comfort level, which is the allowed share of income minus existing debts, limited to what is left after expenses. It then solves for the price whose EMI plus running costs equals that payment, given your cash for the down payment and closing costs.",
    },
    {
      q: "Why are there three prices?",
      a: "Comfort levels differ. Conservative allows 10 percentage points less of your income for loan payments than your chosen limit, balanced uses the limit itself and stretch allows 10 points more. A lower level leaves more room if rates rise or your income drops.",
    },
    {
      q: "Why might my savings be the limit?",
      a: "Lenders require a minimum down payment, and closing costs are due on top of it. If your cash only covers a small purchase at that percentage, savings cap the price even when your income could support a bigger loan.",
    },
    {
      q: "What are running costs?",
      a: "They are the yearly costs of owning the property, as a percentage of its price: property tax, insurance and maintenance. They are added to the EMI to give the monthly housing payment, and you can set the percentage that matches your area.",
    },
    {
      q: "Is this a mortgage pre-approval?",
      a: "No. Lenders also check your credit history, job stability and the property itself. Use the result as a planning range and confirm what you can borrow with a lender.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "$7,000 monthly income and $80,000 saved",
      body: "Expenses $2,800, debts $400, 6.5% for 30 years, 40% of income for loan payments → balanced price ≈ $386,900 with about $68,400 down, a loan of about $318,500 and a monthly housing payment of $2,400. The conservative to stretch range is about $293,700 to $480,100.",
    },
  ],
  privacy: "local",
});
