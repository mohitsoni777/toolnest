import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-022",
  slug: "date-difference-calculator",
  studio: "calculator",
  name: "Date Difference Calculator",
  title: "Date Difference Calculator – Days, Weeks, Months & Business Days",
  description:
    "Find the difference between two dates in days, weeks, months and years, plus business days (Monday to Friday), with an option to include the end date.",
  category: "Date",
  priority: "P0",
  icon: "CalendarRange",
  keywords: [
    "date difference calculator",
    "days between dates",
    "date duration calculator",
    "how many days between two dates",
    "business days between dates",
    "weeks between dates",
    "months between dates",
  ],
  intro:
    "This calculator shows how far apart two dates are in several ways at once: calendar days, weeks and days, whole months, years, months and days, and business days (Monday to Friday). By default the start date is counted and the end date is not, which is how elapsed days and nights are normally counted; switch on Include the end date to count both days, as for a hotel stay, a leave request or a contract term. Dates are counted as whole calendar days, so leap years, month ends and daylight saving changes are handled correctly.",
  howTo: [
    "Choose the start date and the end date. The end date is today by default.",
    "Decide whether the end date counts. Leave Include the end date off for elapsed days, or turn it on to count both the first and the last day.",
    "Read the difference in years, months and days at the top, then the total days, weeks, months, business days and smaller units beneath it.",
    "If the end date is earlier than the start date, the calculator swaps them and tells you, so the answer is always a positive span.",
    "Open the step-by-step box to see how each figure was worked out.",
  ],
  faq: [
    {
      q: "Does the calculator count the start and end dates?",
      a: "By default it counts the start date and not the end date, so March 1 to March 10 is 9 days. Turn on Include the end date to count both, which gives 10 days. Use the second setting when you want a count of the days themselves, such as the days of a trip.",
    },
    {
      q: "How are business days counted?",
      a: "Only Monday to Friday count, and Saturdays and Sundays are skipped, using the same start and end rule as the day count. Public holidays are not excluded because they differ by country and year, so subtract them yourself if they apply.",
    },
    {
      q: "How are months and years calculated?",
      a: "Complete months are counted from the start date's day of the month, then the leftover days. If the day does not exist in a month, the last day of that month counts, so January 31 plus one month is the last day of February. Complete years are 12 complete months.",
    },
    {
      q: "What is the decimal years figure?",
      a: "It is the total number of days divided by 365.25, the average length of a year across the four-year leap cycle. It is handy for quick comparisons, while the years, months and days line is the exact calendar answer.",
    },
    {
      q: "Does it handle leap years and daylight saving time?",
      a: "Yes. Dates are counted as calendar days, so February 28 to March 1, 2024 is 2 days because of February 29, and a clock change never adds or removes a day. The hours, minutes and seconds shown are simply days multiplied by 24, 1,440 and 86,400.",
    },
    {
      q: "What if my end date is before my start date?",
      a: "The two dates are swapped and a message tells you, so you always see a positive difference. Check that you entered them the way round you meant.",
    },
  ],
  examples: [
    {
      title: "A calendar year",
      body: "January 1, 2024 to December 31, 2024 is 365 days (11 months and 30 days) with 261 business days. Including the end date makes it 366 days, exactly 1 year.",
    },
    { title: "Elapsed days versus days counted", body: "March 1 to March 10, 2024 is 9 days elapsed, or 10 days with both dates counted." },
  ],
  privacy: "local",
});
