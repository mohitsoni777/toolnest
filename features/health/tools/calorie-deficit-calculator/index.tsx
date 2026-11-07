"use client";

import { CalculatorTool, numOrNull, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { Card, SimpleTable } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { NOT_MEDICAL_NOTE } from "../../_shared/health-p0-1/copy";
import { isImperial, isMetric, readSex, readWeightKg, sexField, systemOf, unitSystemField, weightFields } from "../../_shared/health-p0-1/fields";
import { TrendChart } from "../../_shared/health-p0-1/trend-chart";
import { fixedNumber, kgIn, lbToKg, trimNumber, weightUnit } from "../../_shared/health-p0-1/units";
import { calculateDeficit, checkDeficitInput, type DeficitInput, type ScheduleRow } from "./logic";

const isRate = (v: Values): boolean => str(v, "mode", "rate") !== "weeks";

const fields: FieldDef[] = [
  unitSystemField,
  sexField,
  {
    type: "number",
    key: "maintenance",
    label: "Maintenance calories",
    default: 2300,
    min: 800,
    max: 6000,
    suffix: "kcal/day",
    hint: "What you eat per day to keep your weight steady. Not sure? Use the TDEE Calculator.",
  },
  ...weightFields("weight", {
    label: "Current weight",
    metric: { default: 80, min: 25, max: 500, step: 0.5 },
    imperial: { default: 176, min: 55, max: 1100, step: 1 },
  }),
  ...weightFields("goal", {
    label: "Goal weight",
    metric: { default: 72, min: 25, max: 500, step: 0.5 },
    imperial: { default: 159, min: 55, max: 1100, step: 1 },
  }),
  {
    type: "segmented",
    key: "mode",
    label: "Plan by",
    default: "rate",
    width: "full",
    options: [
      { value: "rate", label: "Weekly loss rate" },
      { value: "weeks", label: "Target timeline" },
    ],
  },
  { type: "number", key: "rateKg", label: "Weekly loss", default: 0.5, min: 0.05, max: 2, step: 0.05, suffix: "kg/week", showIf: (v) => isRate(v) && isMetric(v), hint: "0.25 to 1 kg per week is the usual range." },
  { type: "number", key: "rateLb", label: "Weekly loss", default: 1, min: 0.1, max: 4.4, step: 0.1, suffix: "lb/week", showIf: (v) => isRate(v) && isImperial(v), hint: "0.5 to 2 lb per week is the usual range." },
  { type: "number", key: "weeks", label: "Timeline", default: 16, min: 1, max: 260, suffix: "weeks", showIf: (v) => !isRate(v) },
];

/** At most `max` rows for the chart: every n-th week plus the last one. */
function sampleRows(rows: ScheduleRow[], max = 40): ScheduleRow[] {
  if (rows.length <= max) return rows;
  const step = Math.ceil(rows.length / max);
  return rows.filter((r, i) => i % step === 0 || i === rows.length - 1);
}

function compute(v: Values): CalcResult {
  const system = systemOf(v);
  const weightKg = readWeightKg(v, "weight");
  const goalKg = readWeightKg(v, "goal");
  const maintenance = numOrNull(v, "maintenance");
  if (weightKg === null || goalKg === null || maintenance === null) return { error: "Enter your maintenance calories, current weight and goal weight." };

  const mode = isRate(v) ? "rate" : "weeks";
  const rateRaw = numOrNull(v, system === "imperial" ? "rateLb" : "rateKg");
  const input: DeficitInput = {
    sex: readSex(v),
    maintenanceKcal: maintenance,
    weightKg,
    goalKg,
    mode,
    kgPerWeek: rateRaw === null ? null : system === "imperial" ? lbToKg(rateRaw) : rateRaw,
    weeks: numOrNull(v, "weeks"),
  };
  const problem = checkDeficitInput(input);
  if (problem) return { error: problem };

  const r = calculateDeficit(input);
  const unit = weightUnit(system);
  const u = (kg: number) => kgIn(kg, system);
  const n = (x: number) => formatNumber(Math.round(x));

  const warnings: string[] = [];
  if (r.belowFloor) warnings.push(`Your target of ${n(r.targetKcal)} kcal is below the ${n(r.floor)} kcal a day usually advised as a minimum without medical supervision. Choose a slower pace or a longer timeline.`);
  if (r.tooFast) warnings.push("This pace is faster than 1% of your body weight per week, which makes losing muscle, energy and nutrients more likely. Consider a slower rate.");
  else if (r.bigDeficit) warnings.push("A deficit above 25% of your maintenance calories is hard to sustain and can cost muscle.");

  const sampled = sampleRows(r.schedule);
  const weeksText = `${trimNumber(r.weeks, 1)} weeks`;

  return {
    warning: warnings.length ? warnings.join(" ") : undefined,
    outputs: [
      { label: "Daily calorie deficit", value: r.dailyDeficit, format: "integer", unit: "kcal/day", highlight: true, hint: `${trimNumber(r.deficitPct, 1)}% below maintenance` },
      { label: "Target daily calories", value: r.targetKcal, format: "integer", unit: "kcal/day", hint: "Maintenance minus the deficit" },
      { label: "Weight to lose", value: u(r.toLoseKg), format: "number", decimals: 1, unit },
      { label: "Weekly loss", value: u(r.kgPerWeek), format: "number", decimals: 2, unit: `${unit}/week`, hint: `${trimNumber(r.weeklyPctOfBody, 2)}% of body weight` },
      { label: "Time to reach your goal", value: weeksText, format: "text", hint: `About ${trimNumber(r.weeks / 4.345, 1)} months` },
      { label: "Weekly calorie deficit", value: r.weeklyDeficit, format: "integer", unit: "kcal/week" },
    ],
    extra: (
      <>
        <Card>
          <p className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Projected weight ({unit})</p>
          <TrendChart
            labels={sampled.map((row) => `W${row.week}`)}
            series={[{ name: "Projected weight", values: sampled.map((row) => Math.round(u(row.weightKg) * 10) / 10) }]}
            area
            reference={{ value: Math.round(u(goalKg) * 10) / 10, label: `Goal ${trimNumber(u(goalKg), 1)} ${unit}` }}
            format={(x) => trimNumber(x, 1)}
          />
        </Card>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Ways to create the deficit</p>
          <SimpleTable
            headers={["Approach", "Eat less (kcal/day)", "Burn more (kcal/day)"]}
            rows={r.splits.map((s) => [s.label, formatNumber(s.eatLess), formatNumber(s.burnMore)])}
            align={["left", "right", "right"]}
          />
        </div>
      </>
    ),
    table: {
      title: "Week-by-week projection",
      columns: ["Week", `Weight (${unit})`, `Lost so far (${unit})`],
      rows: r.schedule.map((row) => [row.week, fixedNumber(u(row.weightKg), 1), fixedNumber(u(row.lostKg), 1)]),
      align: ["left", "right", "right"],
      maxHeight: 360,
    },
    steps: [
      `Weight to lose = ${trimNumber(u(weightKg), 1)} − ${trimNumber(u(goalKg), 1)} = ${trimNumber(u(r.toLoseKg), 1)} ${unit}`,
      mode === "rate"
        ? `Weekly loss = ${trimNumber(u(r.kgPerWeek), 2)} ${unit}, so time = ${trimNumber(u(r.toLoseKg), 1)} ÷ ${trimNumber(u(r.kgPerWeek), 2)} = ${trimNumber(r.weeks, 1)} weeks`
        : `Weekly loss = ${trimNumber(u(r.toLoseKg), 1)} ${unit} ÷ ${trimNumber(r.weeks, 1)} weeks = ${trimNumber(u(r.kgPerWeek), 2)} ${unit}/week`,
      `Daily deficit = ${trimNumber(r.kgPerWeek, 3)} kg × 7,700 kcal ÷ 7 days = ${n(r.dailyDeficit)} kcal`,
      `Target calories = ${n(maintenance)} − ${n(r.dailyDeficit)} = ${n(r.targetKcal)} kcal/day`,
    ],
    notes: [
      "The 7,700 kcal per kg rule (about 3,500 per lb) overstates long-term loss, because you burn less as you get lighter and your body adapts. Recalculate every four to six weeks with your new weight.",
      "Eating enough protein (about 1.6 to 2.2 g per kg of body weight) and lifting weights help you lose fat rather than muscle. The Protein Intake Calculator can set your target.",
      "Splitting the deficit between food and exercise is often easier to keep up than cutting food alone.",
      NOT_MEDICAL_NOTE,
    ],
  };
}

export default function CalorieDeficitCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="calorie-deficit-calculator"
      formula={
        <>
          <p>Weight to lose = current weight − goal weight. Weekly loss is either the pace you choose or weight to lose ÷ weeks.</p>
          <p>
            Daily deficit = weekly loss (kg) × 7,700 kcal ÷ 7. Burning or cutting about 7,700 kcal is roughly one kilogram of body fat (3,500 kcal per pound), so
            0.5 kg per week needs a deficit of 550 kcal a day.
          </p>
          <p>
            Target calories = maintenance calories − daily deficit. The warning thresholds are a deficit above 25% of maintenance, a loss faster than 1% of
            body weight per week, and a target below 1,500 kcal (men) or 1,200 kcal (women).
          </p>
        </>
      }
    />
  );
}
