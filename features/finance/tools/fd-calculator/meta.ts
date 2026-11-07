import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-010",
  slug: "fd-calculator",
  studio: "finance",
  name: "FD Calculator",
  title: "FD Calculator – Fixed Deposit Maturity Amount and Interest",
  description:
    "Calculate fixed deposit maturity amount and interest for cumulative or payout FDs, with monthly, quarterly or yearly compounding, senior rates and post-tax returns.",
  category: "Banking",
  priority: "P0",
  icon: "Landmark",
  keywords: [
    "fd calculator",
    "fixed deposit calculator",
    "fd maturity calculator",
    "fd interest calculator",
    "fixed deposit quarterly compounding",
    "senior citizen fd calculator",
    "fd calculator with tax",
    "monthly interest payout fd",
  ],
  intro:
    "A fixed deposit (FD) locks your money with a bank for a set period at a fixed interest rate. With a cumulative FD the interest is added to the deposit and paid at maturity; with a payout FD the interest is paid out every month, quarter, half-year or year. Enter the deposit, the rate and the tenure to see the maturity amount, the interest earned and the effective yield. You can choose the compounding frequency, add the extra senior citizen rate, see the maturity date and estimate the return after tax.",
  howTo: [
    "Enter the deposit amount, the interest rate and the tenure in years, months or days.",
    "Choose whether interest is paid at maturity (cumulative) or paid out regularly, and pick the compounding frequency for cumulative FDs.",
    "Optionally tick senior citizen to add the extra rate, enter a deposit date to see the maturity date, and enter your tax rate to see the post-tax amount.",
    "Read the maturity amount, total interest and effective annual yield.",
    "Use the chart and the yearly or period-by-period table to see how the deposit grows, and download the table as CSV.",
  ],
  faq: [
    {
      q: "How is the FD maturity amount calculated?",
      a: "For a cumulative FD, maturity = P × (1 + r/n)^(n × t), where P is the deposit, r is the yearly rate as a decimal, n is the number of compounding periods per year (4 for quarterly) and t is the tenure in years. For ₹1,00,000 at 7% for 5 years compounded quarterly, the maturity is ₹1,41,478.",
    },
    {
      q: "Which compounding frequency do banks use?",
      a: "Banks in India usually compound FD interest quarterly, but some products compound monthly, half-yearly or yearly, and some pay simple interest at maturity. The calculator lets you pick the frequency, so match it to your bank's terms. More frequent compounding gives a slightly higher yield for the same stated rate.",
    },
    {
      q: "What happens if the tenure is not a whole number of periods?",
      a: "Interest compounds at the end of each full period and the days left over earn simple interest at the same rate. For example, a 90-day FD earns simple interest for 90 days. This is how banks usually credit a partial last period.",
    },
    {
      q: "How is a payout FD different from a cumulative FD?",
      a: "A payout FD pays simple interest on the deposit every month, quarter, half-year or year, and returns the deposit at maturity. A cumulative FD reinvests the interest, so it earns interest on interest and usually ends with a larger amount. Choose a payout FD when you need regular income.",
    },
    {
      q: "Is FD interest taxable and what is TDS?",
      a: "FD interest is added to your income and taxed at your slab rate. For FY 2026-27, banks deduct 10% TDS if the interest from one bank exceeds ₹50,000 in a year (₹1,00,000 for senior citizens). TDS is only an advance payment of tax. These limits can change, so verify them with your bank; the tax rate field here gives a simple estimate.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only.",
    },
  ],
  examples: [
    {
      title: "₹1,00,000 for 5 years",
      body: "At 7% compounded quarterly: maturity amount ₹1,41,478, interest ₹41,478, effective annual yield about 7.19%. Compounded yearly it would be ₹1,40,255.",
    },
    {
      title: "Monthly income FD",
      body: "₹1,00,000 at 7% with monthly payout pays about ₹583 every month; over 5 years that is ₹35,000 of interest, and the ₹1,00,000 deposit is returned at maturity.",
    },
  ],
  privacy: "local",
});
