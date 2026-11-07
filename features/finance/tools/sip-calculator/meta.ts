import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FIN-008",
  slug: "sip-calculator",
  studio: "finance",
  name: "SIP Calculator",
  title: "SIP Calculator – Future Value, Returns and Step-Up SIP",
  description:
    "Calculate the future value of a monthly SIP: invested amount, estimated returns and total value, with optional yearly step-up, lump sum and inflation adjustment.",
  category: "Investment",
  priority: "P0",
  icon: "ChartLine",
  keywords: [
    "sip calculator",
    "sip return calculator",
    "mutual fund sip calculator",
    "step up sip calculator",
    "systematic investment plan calculator",
    "monthly investment calculator",
    "sip future value formula",
    "sip with lump sum",
  ],
  intro:
    "A Systematic Investment Plan (SIP) invests a fixed amount every month, usually in a mutual fund, so you buy regularly instead of trying to time the market. This calculator projects what a monthly SIP could grow to at an expected annual return. It shows the money you invested, the estimated returns and the future value, with a chart and a year-by-year table. You can add a yearly step-up in the installment, an initial lump sum and an inflation rate to see the value in today's money. Returns are assumptions, not guarantees.",
  howTo: [
    "Enter the amount you will invest every month and the expected annual return.",
    "Enter the investment period in years or months.",
    "Optionally add a yearly step-up in your SIP, an initial lump sum and the inflation rate you expect.",
    "Read the invested amount, estimated returns and future value, plus the value in today's money.",
    "Use the chart and the yearly or monthly table to see how the corpus builds up, and download the table as CSV.",
  ],
  faq: [
    {
      q: "How is the SIP future value calculated?",
      a: "FV = P × [((1 + i)^n − 1) ÷ i] × (1 + i), where P is the monthly investment, i is the monthly return (annual rate ÷ 12 ÷ 100) and n is the number of months. The extra (1 + i) factor assumes each installment is invested at the start of the month. For ₹5,000 a month at 12% for 10 years this gives ₹11,61,695 on ₹6,00,000 invested.",
    },
    {
      q: "What is a step-up SIP?",
      a: "A step-up SIP raises your monthly installment by a fixed percentage every year, for example 10%, so your investment keeps pace with income growth. Enter the percentage in the step-up field; the table shows the monthly installment for each year. A modest step-up often increases the final corpus far more than a slightly higher return.",
    },
    {
      q: "What return should I assume?",
      a: "Nobody can know future returns. Use a conservative long-term figure for the kind of fund you hold, and compare a few values. Market-linked investments can lose value, so the projection is an estimate rather than a promise.",
    },
    {
      q: "Why show the value in today's money?",
      a: "A large number in the future buys less than the same amount today. Entering an expected inflation rate divides the future value by (1 + inflation)^years, so you can judge the corpus in terms of today's purchasing power.",
    },
    {
      q: "Does the result include taxes, expense ratio or exit load?",
      a: "No. The projection uses the return you enter as the net return you expect to earn. Taxes on gains, fund expenses and exit loads reduce what you actually receive, so enter a return after those costs if you want a closer estimate.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Everything is calculated in your browser. Your last inputs are remembered on this device only.",
    },
  ],
  examples: [
    {
      title: "₹5,000 a month for 10 years",
      body: "At 12% a year: invested ₹6,00,000, estimated returns ₹5,61,695, future value ₹11,61,695. At 6% inflation that is worth about ₹6,48,685 in today's money.",
    },
    {
      title: "Step-up SIP",
      body: "₹10,000 a month for 15 years at 12% grows to about ₹50.46 lakh with a flat SIP. Raising the installment by 10% every year grows it to about ₹86.84 lakh on ₹38.13 lakh invested.",
    },
  ],
  privacy: "local",
});
