import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-017",
  slug: "budget-planner",
  studio: "finance",
  name: "Budget Planner",
  title: "Budget Planner – Plan Your Monthly Income, Expenses and Savings",
  description:
    "Plan a monthly budget by category: income, housing, food, transport, savings and other expenses. Compare plan and actual with charts. Saved in your browser.",
  category: "Personal Finance",
  priority: "P0",
  icon: "Wallet",
  keywords: [
    "budget planner",
    "monthly budget planner",
    "household budget calculator",
    "50 30 20 budget calculator",
    "zero based budget",
    "planned vs actual budget",
    "personal budget worksheet",
    "free budget template",
  ],
  intro:
    "A budget gives every unit of income a job before the month starts. This planner lets you list your monthly income and your planned spending in categories such as housing, food, transport, bills, health, debt payments, savings and other expenses. It totals each category, shows how much income is still unassigned, charts where the money goes and checks the plan against common guidelines such as saving 20% and keeping housing near 30% of income. Enter actual amounts as the month goes by to compare them with your plan. Everything is saved in your browser only.",
  howTo: [
    "Pick your currency and replace the example amounts with your own income, using one line for each source.",
    "Add or rename items in each category, such as rent, groceries or fuel, and enter the planned monthly amount for each.",
    "Add a savings line for the money you want to set aside, so savings are planned rather than left over.",
    "Check the summary: the highlighted figure shows what is left to assign, or by how much you are over budget.",
    "As the month goes by, type the actual amounts to see where you are over or under plan. Export the budget as CSV or print it.",
  ],
  faq: [
    {
      q: "How does the planner work out what is left?",
      a: "Left to assign = total income − total planned expenses − total planned savings. If it is positive, part of your income has no job yet and you can add it to savings, debt payments or a buffer. If it is negative, your plan spends more than you earn and a category needs trimming. A budget that reaches exactly zero is called a zero-based budget.",
    },
    {
      q: "What is the 50/30/20 rule?",
      a: "It is a rule of thumb that suggests about 50% of income for needs, 30% for wants and 20% for savings and debt repayment. The planner compares your plan with it using housing, food, transport, bills, health and debt payments as needs and other expenses as wants. Treat it as a rough guide, not a rule that suits everyone.",
    },
    {
      q: "How should I budget for irregular costs like annual insurance?",
      a: "Divide the yearly cost by 12 and include that amount every month, for example in the matching category or as a savings line. Then the money is already set aside when the bill arrives and the monthly figures stay realistic.",
    },
    {
      q: "Where is my budget stored?",
      a: "Only in your browser on this device, so nothing is uploaded and no account is needed. Clearing your browser data removes it, so download the CSV now and then as a backup. The same budget appears in the Finance Dashboard on this device.",
    },
    {
      q: "Can I import or export my budget?",
      a: "Yes. Export downloads a CSV with the columns Category, Item, Planned and Actual. Import reads a CSV with those headers and adds its lines to your budget, so you can edit in a spreadsheet and bring the data back.",
    },
    {
      q: "Are the example amounts advice?",
      a: "No. The first time you open the planner it shows an example budget so you can see how it works. Replace the numbers with your own or press Clear amounts to start from zero.",
    },
  ],
  examples: [
    {
      title: "The example budget",
      body: "Income $4,500, planned expenses $3,130 and planned savings $900 (20% of income) leave $470 to assign. Housing is $1,350, which is 30% of income.",
    },
  ],
  privacy: "local",
});
