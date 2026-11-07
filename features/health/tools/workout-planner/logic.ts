import { MUSCLE_GROUPS } from "../../_shared/health-p0-1/exercises";
import { buildPlan, estimateSessionMinutes, isTimedReps, repsMidpoint, type Plan, type PlanInput } from "../../_shared/health-p0-1/plan";

export const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** One row of the planner table, with every value cleaned up. */
export interface PlanRowData {
  day: string;
  group: string;
  exercise: string;
  sets: number | null;
  /** Repetitions ("8-12") or time ("30-45 s"). */
  reps: string;
  weight: number | null;
  rest: number | null;
  notes: string;
}

const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

/** Reads a stored table row (which may hold anything) into a clean row. */
export function toRowData(r: Record<string, unknown>): PlanRowData {
  return {
    day: typeof r.day === "string" ? r.day : "",
    group: typeof r.group === "string" ? r.group : "",
    exercise: typeof r.exercise === "string" ? r.exercise : "",
    sets: num(r.sets),
    reps: typeof r.reps === "string" ? r.reps : r.reps === null || r.reps === undefined ? "" : String(r.reps),
    weight: num(r.weight),
    rest: num(r.rest),
    notes: typeof r.notes === "string" ? r.notes : "",
  };
}

/** A row ready to be stored in the table. */
export interface NewRow {
  day: string;
  group: string;
  exercise: string;
  sets: number;
  reps: string;
  weight: number | null;
  rest: number;
  notes: string;
}

/** Table rows for a generated plan (weight left empty for the person to fill in). */
export function planToRows(plan: Plan): NewRow[] {
  return plan.rows.map((r) => ({ day: r.day, group: r.group, exercise: r.exercise, sets: r.sets, reps: r.reps, weight: null, rest: r.rest, notes: r.notes }));
}

export function buildPlanRows(input: PlanInput): NewRow[] {
  return planToRows(buildPlan(input));
}

/** Weekly hard-set volume: sets x midpoint of reps x weight. Null for timed work or when weight is missing. */
export function volumeOf(r: PlanRowData): number | null {
  if (r.sets === null || r.weight === null || r.weight <= 0 || isTimedReps(r.reps)) return null;
  const reps = repsMidpoint(r.reps);
  return reps === null ? null : r.sets * reps * r.weight;
}

/** Sets per week for each muscle group in the plan, in library order. Full body and cardio rows are left out. */
export function weeklySetsByGroup(rows: PlanRowData[]): { group: string; sets: number }[] {
  const totals = new Map<string, number>();
  for (const r of rows) {
    if (r.sets === null || r.sets <= 0 || !r.group || r.group === "Cardio" || r.group === "Full body") continue;
    totals.set(r.group, (totals.get(r.group) ?? 0) + r.sets);
  }
  return MUSCLE_GROUPS.filter((g) => totals.has(g)).map((g) => ({ group: g, sets: totals.get(g) ?? 0 }));
}

/** Sets and exercise counts per training day, Monday first. */
export function setsByDay(rows: PlanRowData[]): { day: string; sets: number; exercises: number }[] {
  const days = new Map<string, { sets: number; exercises: number }>();
  for (const r of rows) {
    if (!r.day) continue;
    const d = days.get(r.day) ?? { sets: 0, exercises: 0 };
    d.sets += r.sets ?? 0;
    d.exercises += 1;
    days.set(r.day, d);
  }
  return [...days.entries()]
    .sort((a, b) => DAY_ORDER.indexOf(a[0]) - DAY_ORDER.indexOf(b[0]))
    .map(([day, d]) => ({ day, ...d }));
}

/** Estimated minutes of each training day (about 40 s per set plus rest, and a 5 minute warm-up). */
export function sessionMinutesByDay(rows: PlanRowData[]): { day: string; minutes: number }[] {
  return setsByDay(rows).map(({ day }) => ({
    day,
    minutes: estimateSessionMinutes(rows.filter((r) => r.day === day).map((r) => ({ sets: r.sets ?? 0, rest: r.rest ?? 0, reps: r.reps }))),
  }));
}

export type SetStatus = { label: string; tone: "low" | "ok" | "high" };

/** Rule of thumb for weekly sets per muscle group: 10-20 is a solid range for growth. */
export function setStatus(sets: number): SetStatus {
  if (sets < 6) return { label: "Light", tone: "low" };
  if (sets < 10) return { label: "Maintenance to modest growth", tone: "low" };
  if (sets <= 20) return { label: "Solid range for growth", tone: "ok" };
  return { label: "High; recovery may limit you", tone: "high" };
}

/** The plan as plain text, one training day at a time. */
export function planAsText(rows: PlanRowData[], weightUnit = ""): string {
  const out: string[] = [];
  for (const { day } of setsByDay(rows)) {
    out.push(day);
    for (const r of rows.filter((x) => x.day === day)) {
      const load = r.weight !== null && r.weight > 0 ? ` @ ${r.weight}${weightUnit ? ` ${weightUnit}` : ""}` : "";
      const rest = r.rest !== null && r.rest > 0 ? `, rest ${r.rest} s` : "";
      out.push(`- ${r.exercise}: ${r.sets ?? "?"} x ${r.reps || "?"}${load}${rest}${r.notes ? ` (${r.notes})` : ""}`);
    }
    out.push("");
  }
  return out.join("\n").trim();
}
