import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-901",
  slug: "epf-withdrawal-planner",
  studio: "finance",
  name: "EPF Withdrawal Planner 2026",
  title: "EPF Withdrawal Planner 2026 – New PF Rules, 25% Minimum Balance",
  description:
    "Check how much PF you can withdraw under the EPF Scheme 2026: 25% minimum balance, 12-month rule, limits per reason and the cost at retirement. English and Hindi.",
  category: "Personal Finance",
  priority: "P0",
  icon: "PiggyBank",
  keywords: [
    "epf withdrawal rules 2026",
    "pf withdrawal calculator",
    "epf partial withdrawal limit",
    "pf 25 percent minimum balance",
    "how much pf can i withdraw",
    "epf scheme 2026",
    "pf advance for marriage education house",
    "पीएफ निकासी नियम 2026",
  ],
  intro:
    "The Employees' Provident Fund Scheme, 2026 replaced the 1952 scheme on 29 June 2026 and changed how partial PF withdrawals work. A quarter of your balance must now always stay in the account, most withdrawals need 12 months of membership, and each reason (illness, education, marriage, housing, special circumstances) has its own limit on how many times you can withdraw. This planner applies those rules to your own balance: it shows whether you can withdraw now, the maximum amount, how many withdrawals you have left and how much that money would have grown to by retirement. It works in English and Hindi, and nothing you type leaves your browser.",
  howTo: [
    "Choose English or हिंदी at the top.",
    "Enter your total EPF balance from the EPFO passbook and your total months of membership across all jobs.",
    "Pick the reason you need the money and how many times you have already withdrawn for it since 29 June 2026.",
    "Optionally enter the amount you need, your years to retirement and the EPF interest rate.",
    "Read the result: the amount to apply for, the 25% that stays locked, withdrawals left and the cost at retirement, then follow the steps to apply online.",
  ],
  faq: [
    {
      q: "How much PF can I withdraw under the 2026 rules?",
      a: "25% of your total balance (employee share, employer share and interest) must stay in the account as a minimum balance. The remaining 75% is the eligible balance, and for illness, education, marriage, housing and special circumstances you can withdraw up to 100% of that eligible balance. So with ₹4,00,000 in EPF, ₹1,00,000 stays and up to ₹3,00,000 can be withdrawn.",
    },
    {
      q: "Do I need 5 or 7 years of service like before?",
      a: "No. Reports on the 2026 scheme say the old 5, 7 and 10-year service conditions were replaced by a single 12-month minimum membership for partial withdrawals. A member who leaves a job before completing 12 months can still withdraw from the eligible balance.",
    },
    {
      q: "How many times can I withdraw for each reason?",
      a: "As reported in July 2026: education up to 10 times, marriage up to 5 times and housing up to 5 times during your membership, special circumstances up to 2 times in a financial year, and illness with no fixed count. The counts start fresh from 29 June 2026.",
    },
    {
      q: "What is the 'value lost at retirement'?",
      a: "It is what the amount you withdraw would have grown to if it had stayed in EPF, compounded yearly at the interest rate you enter (8.25% by default, the rate for 2024-25). It does not include future contributions. It helps you decide whether to withdraw less or use other money.",
    },
    {
      q: "Are these rules official?",
      a: "They follow news reports of the notified EPF Scheme, 2026 published in July 2026. Reports differ on some details, such as the counts and the rules after leaving a job, so check epfindia.gov.in or ask your EPFO office before applying. This tool is a planner, not financial or legal advice.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. All calculations run in your browser. Your last inputs and language choice are saved only in this browser's local storage so they are there next time.",
    },
  ],
  examples: [
    {
      title: "Education withdrawal",
      body: "Balance ₹4,00,000, 36 months of membership, first education withdrawal: ₹1,00,000 must stay and up to ₹3,00,000 can be withdrawn. Taking ₹1,00,000 with 20 years to retirement at 8.25% costs about ₹4,88,000 of retirement savings.",
    },
  ],
  privacy: "local",
});
