"use client";

import { CalculatorTool, bool, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { describeSpan, longDate, parseDateInput, plural } from "@/features/calculator/_shared/calculator-p0-1/dates";
import { dateDifference } from "./logic";

const fields: FieldDef[] = [
  { type: "date", key: "start", label: "Start date", default: "2024-01-01" },
  { type: "date", key: "end", label: "End date", default: "today" },
  {
    type: "toggle",
    key: "includeEnd",
    label: "Include the end date in the count",
    default: false,
    width: "full",
    hint: "Off counts elapsed days (March 1 to March 10 is 9 days). On counts both the first and last day (10 days), as for a hotel stay or a leave request.",
  },
];

function compute(v: Values): CalcResult {
  const start = parseDateInput(str(v, "start"));
  const end = parseDateInput(str(v, "end"));
  if (!start) return { error: "Enter a valid start date." };
  if (!end) return { error: "Enter a valid end date." };
  const r = dateDifference(start, end, bool(v, "includeEnd"));
  const outputs: CalcOutput[] = [
    {
      label: "Difference",
      value: describeSpan(r.span),
      format: "text",
      highlight: true,
      hint: `${longDate(r.from)} to ${longDate(r.to)}${r.includeEnd ? " (end date included)" : ""}`,
    },
    { label: "Total days", value: r.totalDays, format: "integer", hint: r.includeEnd ? "start and end date both counted" : "end date not counted" },
    { label: "Weeks", value: plural(r.weeks, "week"), format: "text", hint: `and ${plural(r.extraDays, "day")}` },
    { label: "Total months", value: r.span.totalMonths, format: "integer", hint: `and ${plural(r.span.days, "day")}` },
    { label: "Years (decimal)", value: r.decimalYears, decimals: 2, unit: "years", hint: "total days ÷ 365.25" },
    { label: "Business days (Mon–Fri)", value: r.businessDays, format: "integer", hint: `${plural(r.weekendDays, "weekend day")}; public holidays are not excluded` },
    { label: "In smaller units", value: `${r.hours.toLocaleString("en-US")} hours`, format: "text", hint: `${r.minutes.toLocaleString("en-US")} minutes, ${r.seconds.toLocaleString("en-US")} seconds` },
  ];
  return {
    outputs,
    warning: r.swapped ? "The end date is earlier than the start date, so the two dates were swapped to give a positive difference." : undefined,
    notes: ["The start date is counted and the end date is not, unless you include it. Whole calendar days are counted, so daylight saving changes never shift the answer."],
    steps: r.steps,
  };
}

export default function DateDifferenceCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      formula={
        <>
          <p>
            <strong>Total days</strong> is the number of calendar days from the start date to the end date (plus one if the end date is included). <strong>Weeks</strong> divides that
            by 7 and keeps the leftover days.
          </p>
          <p>
            <strong>Years, months and days</strong> are counted from the start date: complete years first, then complete months, then the remaining days. When a month is too short the
            last day of that month is used, so January 31 plus one month is the last day of February.
          </p>
          <p>
            <strong>Business days</strong> counts Monday to Friday in the range with the same start and end rule. Public holidays are not excluded because they vary by country and year.
          </p>
        </>
      }
    />
  );
}
