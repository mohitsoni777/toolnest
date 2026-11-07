"use client";

import { CalculatorTool, numOrNull, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { describeDuration, timeDuration, to12Hour } from "./logic";

const fields: FieldDef[] = [
  { type: "time", key: "start", label: "Start time", default: "09:00" },
  { type: "number", key: "startSec", label: "Start seconds (optional)", default: null, min: 0, max: 59, step: 1, suffix: "sec", optional: true },
  { type: "time", key: "end", label: "End time", default: "17:30" },
  { type: "number", key: "endSec", label: "End seconds (optional)", default: null, min: 0, max: 59, step: 1, suffix: "sec", optional: true },
  {
    type: "segmented",
    key: "overnight",
    label: "If the end time is earlier than the start time",
    default: "next",
    width: "full",
    options: [
      { value: "next", label: "It is the next day (overnight)" },
      { value: "error", label: "Show an error" },
    ],
  },
  {
    type: "number",
    key: "extraDays",
    label: "Extra full days (optional)",
    default: null,
    min: 0,
    max: 365,
    step: 1,
    suffix: "days",
    optional: true,
    hint: "For spans longer than 24 hours, such as a 2-day shift.",
  },
  { type: "number", key: "breakMin", label: "Unpaid break (optional)", default: null, min: 0, suffix: "min", optional: true, hint: "Subtracted from the total." },
];

function compute(v: Values): CalcResult {
  let r;
  try {
    r = timeDuration({
      start: str(v, "start"),
      end: str(v, "end"),
      startSeconds: numOrNull(v, "startSec"),
      endSeconds: numOrNull(v, "endSec"),
      overnight: str(v, "overnight", "next") === "error" ? "error" : "next",
      extraDays: numOrNull(v, "extraDays"),
      breakMinutes: numOrNull(v, "breakMin"),
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "These times can't be used together." };
  }
  const extraDays = numOrNull(v, "extraDays") ?? 0;
  const hintParts = [`${to12Hour(r.startSec)} to ${to12Hour(r.endSec)}${r.crossedMidnight ? " on the next day" : ""}`];
  if (extraDays) hintParts.push(`plus ${extraDays} extra day${extraDays === 1 ? "" : "s"}`);
  if (r.breakSeconds) hintParts.push(`minus a ${describeDuration({ hours: Math.floor(r.breakSeconds / 3600), minutes: Math.floor((r.breakSeconds % 3600) / 60), seconds: r.breakSeconds % 60 })} break`);
  const outputs: CalcOutput[] = [
    { label: "Duration", value: describeDuration(r.net), format: "text", highlight: true, hint: hintParts.join(", ") },
    { label: "Decimal hours", value: r.decimalHours, decimals: 4, unit: "hours", hint: "hours + minutes ÷ 60, handy for timesheets and pay" },
    { label: "Total minutes", value: r.totalMinutes, decimals: 2, unit: "min" },
    { label: "Total seconds", value: r.netSeconds, format: "integer", unit: "sec" },
    { label: "Clock format", value: r.clock, format: "text", hint: "hours:minutes:seconds" },
  ];
  if (r.breakSeconds) outputs.push({ label: "Before the break", value: describeDuration(r.gross), format: "text" });
  return {
    outputs,
    notes: r.crossedMidnight ? ["The end time is earlier than the start time, so the calculator treated it as the next day and added 24 hours."] : undefined,
    steps: r.steps,
  };
}

export default function TimeDurationCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="calculator-time-duration-calculator"
      formula={
        <>
          <p>
            Both times are converted to seconds after midnight, and the duration is end − start. If the end is earlier than the start, 24 hours are added, which is how an overnight shift such
            as 22:00 to 06:00 comes to 8 hours.
          </p>
          <p>
            Extra full days are added on top (24 hours each) and an unpaid break is subtracted. Decimal hours = total seconds ÷ 3,600, so 8 hours 25 minutes is 8.4167. The calculation works
            with times of day only, so it does not account for daylight saving changes.
          </p>
        </>
      }
    />
  );
}
