import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-021",
  slug: "age-calculator",
  studio: "calculator",
  name: "Age Calculator",
  title: "Age Calculator – Exact Age in Years, Months & Days",
  description:
    "Calculate exact age in years, months and days from a date of birth, with total months, weeks and days, the next birthday and a countdown. Free and private.",
  category: "Date & Time",
  priority: "P0",
  icon: "Cake",
  keywords: [
    "age calculator",
    "calculate age from date of birth",
    "exact age calculator",
    "how old am i",
    "age in months and days",
    "birthday countdown",
    "age on a specific date",
  ],
  intro:
    "Enter a date of birth and the age calculator returns the exact age in years, months and days, together with the age in total months, total weeks and total days. Change the second date to find out how old someone was, or will be, on any day. It also shows the weekday of birth, a countdown to the next birthday and the next five birthdays. Dates are counted on the calendar, so leap years and short months are handled correctly, including February 29 birthdays.",
  howTo: [
    "Enter the date of birth with the date picker or by typing it.",
    "The second date is today by default. Change it to measure the age on another day, such as a school cutoff date or a future birthday.",
    "Read the exact age in years, months and days, then the totals in months, weeks and days.",
    "Check the next birthday, the days remaining and the table of the next five birthdays. For a February 29 birth, choose whether non-leap years count it on February 28 or March 1.",
    "Open the step-by-step box to see how the years, months and days were counted, or copy the results.",
  ],
  faq: [
    {
      q: "How is exact age calculated?",
      a: "Count the complete years from the date of birth to the most recent birthday, then the complete months after that, then the days left over. Born June 15, 1995, on March 10, 2025 that is 29 years, 8 months and 23 days.",
    },
    {
      q: "How are months of different lengths handled?",
      a: "Months are counted from the monthly anniversary of the birth date. If that day doesn't exist in a month, the last day of the month counts, so January 31 plus one month is the last day of February. January 31 to February 28, 2023 is therefore exactly one month.",
    },
    {
      q: "What about someone born on February 29?",
      a: "In years that are not leap years, the birthday is counted on February 28 by default, and some legal systems use March 1 instead. When the birth date is February 29, the calculator lets you choose. In leap years both options give February 29.",
    },
    {
      q: "Why is total days not just years times 365?",
      a: "Total days counts every calendar day between the two dates, including leap days. From January 1, 2000 to January 1, 2024 there are 8,766 days (24 × 365 plus six leap days), not 8,760.",
    },
    {
      q: "Can I find the age on a past or future date?",
      a: "Yes. Change the second date. It can be any date on or after the date of birth, which is useful for checking eligibility on a cutoff date or planning a milestone birthday.",
    },
    {
      q: "Are my dates stored or sent anywhere?",
      a: "No. Everything is calculated in your browser and nothing is saved or sent anywhere. Reloading the page clears the dates, and the second date goes back to today, so you never see a stale age from an old visit.",
    },
  ],
  examples: [
    {
      title: "Exact age",
      body: "Born June 15, 1995, measured on March 10, 2025: 29 years, 8 months, 23 days. That is 356 months, 1,551 weeks and 4 days, or 10,861 days.",
    },
    {
      title: "Leap day birthday",
      body: "Born February 29, 2000, on February 28, 2023: 23 years if the birthday is counted on February 28 in non-leap years, or 22 years, 11 months, 30 days if it is counted on March 1.",
    },
  ],
  privacy: "local",
});
