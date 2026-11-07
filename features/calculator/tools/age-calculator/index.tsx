"use client";

import { CalculatorTool, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { differenceInCalendarDays } from "date-fns";
import { fullDate, longDate, parseDateInput, plural, weekdayName } from "@/features/calculator/_shared/calculator-p0-1/dates";
import { computeAge, formatAge } from "./logic";

const fields: FieldDef[] = [
  { type: "date", key: "birth", label: "Date of birth", default: "1995-06-15", width: "full" },
  { type: "date", key: "asOf", label: "Age on (current date)", default: "today", width: "full", hint: "Today by default. Change it to find the age on any past or future date." },
  {
    type: "segmented",
    key: "leap",
    label: "A February 29 birthday counts in non-leap years on",
    default: "feb28",
    width: "full",
    showIf: (v) => str(v, "birth").endsWith("-02-29"),
    options: [
      { value: "feb28", label: "February 28" },
      { value: "mar1", label: "March 1" },
    ],
  },
];

function compute(v: Values): CalcResult {
  const birth = parseDateInput(str(v, "birth"));
  const asOf = parseDateInput(str(v, "asOf"));
  if (!birth) return { error: "Enter a valid date of birth." };
  if (!asOf) return { error: "Enter a valid date to measure the age on." };
  const leap = str(v, "leap") === "mar1" ? "mar1" : "feb28";
  let r;
  try {
    r = computeAge(birth, asOf, leap);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "These dates can't be used together." };
  }
  const s = r.span;
  const day10000Passed = differenceInCalendarDays(r.day10000, asOf) <= 0;
  const outputs: CalcOutput[] = [
    { label: "Age", value: formatAge(s), format: "text", highlight: true, hint: `on ${longDate(asOf)}` },
    { label: "Total months", value: s.totalMonths, format: "integer", hint: `${plural(s.years, "year")} and ${plural(s.months, "month")}` },
    { label: "Total weeks", value: r.weeks, format: "integer", hint: `and ${plural(r.extraDays, "day")}` },
    { label: "Total days", value: s.totalDays, format: "integer" },
    {
      label: "Next birthday",
      value: fullDate(r.next),
      format: "text",
      hint: r.daysToNext === 0 ? `today, turning ${r.turning}` : `in ${plural(r.daysToNext, "day")}, turning ${r.turning}`,
    },
    { label: "Born on a", value: r.birthWeekday, format: "text", hint: longDate(birth) },
    { label: "10,000th day of life", value: fullDate(r.day10000), format: "text", hint: day10000Passed ? "already passed" : "still to come" },
  ];
  const notes = [
    "Months and days are counted from the monthly anniversary of the birth date. When a month is too short, its last day counts, so January 31 plus one month is the last day of February.",
  ];
  if (birth.getMonth() === 1 && birth.getDate() === 29) {
    notes.push(`Born on February 29: in years that are not leap years, the birthday is counted on ${leap === "mar1" ? "March 1" : "February 28"}, as chosen above.`);
  }
  return {
    outputs,
    warning: s.years > 120 ? "That is more than 120 years. Check that the date of birth is correct." : undefined,
    table: {
      title: "Upcoming birthdays",
      columns: ["Turning", "Date", "Day", "Days away"],
      rows: r.upcoming.map((u) => [u.age, longDate(u.date), weekdayName(u.date), u.daysAway]),
      align: ["left", "left", "left", "right"],
    },
    notes,
    steps: r.steps,
  };
}

export default function AgeCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      formula={
        <>
          <p>
            Count the complete years from the date of birth to the most recent birthday, then the complete months after that, then the days that are left. For a person born on June 15,
            1995, on March 10, 2025 that is 29 years (to June 15, 2024), 8 months (to February 15, 2025) and 23 days.
          </p>
          <p>
            Total days is the number of calendar days between the two dates, including every leap day, so it is not simply years × 365. Total weeks divides that by 7 and keeps the remainder.
            Dates are counted as whole calendar days, so daylight saving changes never shift an answer.
          </p>
        </>
      }
    />
  );
}
