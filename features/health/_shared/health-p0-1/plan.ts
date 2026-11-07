/**
 * Rule-based workout plan builder shared by the Workout Planner and the Muscle Gain Planner.
 * It picks exercises from the shared exercise data by movement pattern, so the same inputs always
 * give the same plan.
 */
import { LEVELS, getExercise, type Equipment, type Exercise, type Level, type MuscleGroup } from "./exercises";

export type PlanGoal = "muscle" | "strength" | "fatloss" | "fitness" | "endurance";
export type EquipmentMode = "gym" | "dumbbells" | "bodyweight";
type Role = "main" | "compound" | "accessory" | "core";

export const GOAL_LABELS: Record<PlanGoal, string> = {
  muscle: "Build muscle",
  strength: "Get stronger",
  fatloss: "Lose fat",
  fitness: "General fitness",
  endurance: "Muscular endurance",
};

export const MODE_LABELS: Record<EquipmentMode, string> = {
  gym: "Full gym",
  dumbbells: "Home: dumbbells, bands and a bar",
  bodyweight: "Bodyweight only",
};

/** Equipment each mode may use. */
export const MODE_EQUIPMENT: Record<EquipmentMode, Equipment[]> = {
  gym: ["Bodyweight", "Dumbbell", "Barbell", "Kettlebell", "Machine", "Cable", "Resistance band", "Cardio machine", "Other"],
  dumbbells: ["Bodyweight", "Dumbbell", "Kettlebell", "Resistance band", "Other"],
  bodyweight: ["Bodyweight"],
};

export type Pattern =
  | "squat"
  | "hinge"
  | "lunge"
  | "push-h"
  | "push-v"
  | "pull-h"
  | "pull-v"
  | "chest-iso"
  | "delts"
  | "rear-delts"
  | "biceps"
  | "triceps"
  | "quads-iso"
  | "hamstrings-iso"
  | "glutes"
  | "calves"
  | "core-stab"
  | "core-flex"
  | "core-rot";

const CORE_FLEX_GYM = ["hanging-knee-raise", "lying-leg-raise", "crunch", "bicycle-crunch"];
const CORE_FLEX_HOME = ["lying-leg-raise", "crunch", "bicycle-crunch"];

/** Exercise ids to try for each pattern, most preferred first. */
const CHOICES: Record<Pattern, Record<EquipmentMode, string[]>> = {
  squat: {
    gym: ["barbell-back-squat", "goblet-squat", "leg-press", "bodyweight-squat"],
    dumbbells: ["goblet-squat", "bodyweight-squat"],
    bodyweight: ["bodyweight-squat", "wall-sit"],
  },
  hinge: {
    gym: ["romanian-deadlift", "deadlift", "dumbbell-romanian-deadlift", "kettlebell-swing", "glute-bridge"],
    dumbbells: ["dumbbell-romanian-deadlift", "kettlebell-swing", "single-leg-rdl", "glute-bridge"],
    bodyweight: ["single-leg-rdl", "glute-bridge"],
  },
  lunge: {
    gym: ["bulgarian-split-squat", "dumbbell-step-up", "walking-lunge", "reverse-lunge"],
    dumbbells: ["bulgarian-split-squat", "dumbbell-step-up", "walking-lunge", "reverse-lunge"],
    bodyweight: ["reverse-lunge", "walking-lunge"],
  },
  "push-h": {
    gym: ["barbell-bench-press", "dumbbell-bench-press", "incline-dumbbell-press", "machine-chest-press", "push-up"],
    dumbbells: ["push-up", "dumbbell-bench-press", "incline-push-up"],
    bodyweight: ["push-up", "incline-push-up"],
  },
  "push-v": {
    gym: ["overhead-press", "dumbbell-shoulder-press", "pike-push-up"],
    dumbbells: ["dumbbell-shoulder-press", "pike-push-up"],
    bodyweight: ["pike-push-up"],
  },
  "pull-h": {
    gym: ["bent-over-row", "seated-cable-row", "one-arm-dumbbell-row", "inverted-row"],
    dumbbells: ["one-arm-dumbbell-row", "inverted-row", "band-pull-apart"],
    bodyweight: ["inverted-row", "superman"],
  },
  "pull-v": {
    gym: ["pull-up", "lat-pulldown", "chin-up"],
    dumbbells: ["pull-up", "chin-up", "band-pull-apart"],
    bodyweight: ["pull-up", "chin-up", "inverted-row", "superman"],
  },
  "chest-iso": { gym: ["dumbbell-fly", "cable-crossover"], dumbbells: ["dumbbell-fly"], bodyweight: [] },
  delts: { gym: ["lateral-raise"], dumbbells: ["lateral-raise"], bodyweight: [] },
  "rear-delts": {
    gym: ["face-pull", "rear-delt-fly", "band-pull-apart"],
    dumbbells: ["rear-delt-fly", "band-pull-apart"],
    bodyweight: ["superman"],
  },
  biceps: {
    gym: ["barbell-curl", "dumbbell-curl", "hammer-curl"],
    dumbbells: ["dumbbell-curl", "hammer-curl", "band-curl"],
    bodyweight: [],
  },
  triceps: {
    gym: ["triceps-pushdown", "overhead-triceps-extension", "skull-crusher", "bench-dip"],
    dumbbells: ["overhead-triceps-extension", "bench-dip", "close-grip-push-up"],
    bodyweight: ["close-grip-push-up", "bench-dip"],
  },
  "quads-iso": { gym: ["leg-extension"], dumbbells: ["wall-sit"], bodyweight: ["wall-sit"] },
  "hamstrings-iso": {
    gym: ["leg-curl", "dumbbell-romanian-deadlift"],
    dumbbells: ["dumbbell-romanian-deadlift", "glute-bridge"],
    bodyweight: ["glute-bridge", "single-leg-rdl"],
  },
  glutes: {
    gym: ["hip-thrust", "glute-bridge", "banded-lateral-walk"],
    dumbbells: ["glute-bridge", "banded-lateral-walk"],
    bodyweight: ["glute-bridge"],
  },
  calves: { gym: ["calf-raise"], dumbbells: ["calf-raise"], bodyweight: ["calf-raise"] },
  "core-stab": {
    gym: ["plank", "dead-bug", "bird-dog", "side-plank"],
    dumbbells: ["plank", "dead-bug", "bird-dog", "side-plank"],
    bodyweight: ["plank", "dead-bug", "bird-dog", "side-plank"],
  },
  "core-flex": { gym: CORE_FLEX_GYM, dumbbells: CORE_FLEX_HOME, bodyweight: CORE_FLEX_HOME },
  "core-rot": {
    gym: ["pallof-press", "russian-twist"],
    dumbbells: ["russian-twist", "bicycle-crunch"],
    bodyweight: ["russian-twist", "bicycle-crunch"],
  },
};

interface Slot {
  pattern: Pattern;
  role: Role;
}

const comp = (pattern: Pattern): Slot => ({ pattern, role: "compound" });
const acc = (pattern: Pattern): Slot => ({ pattern, role: "accessory" });
const core = (pattern: Pattern): Slot => ({ pattern, role: "core" });

interface Session {
  focus: string;
  slots: Slot[];
  /** Rotates which choice is picked, so repeated sessions are not identical. */
  variant: number;
}

const FULL_A: Slot[] = [comp("squat"), comp("push-h"), comp("pull-h"), comp("hinge"), acc("push-v"), core("core-stab"), acc("biceps"), acc("triceps")];
const FULL_B: Slot[] = [comp("hinge"), comp("push-v"), comp("pull-v"), comp("lunge"), acc("push-h"), core("core-flex"), acc("delts"), acc("calves")];
const UPPER_A: Slot[] = [comp("push-h"), comp("pull-h"), comp("push-v"), comp("pull-v"), acc("delts"), acc("biceps"), acc("triceps"), core("core-stab")];
const UPPER_B: Slot[] = [comp("push-v"), comp("pull-v"), comp("push-h"), comp("pull-h"), acc("chest-iso"), acc("rear-delts"), acc("triceps"), acc("biceps")];
const LOWER_A: Slot[] = [comp("squat"), comp("hinge"), comp("lunge"), acc("hamstrings-iso"), acc("calves"), core("core-flex"), acc("glutes")];
const LOWER_B: Slot[] = [comp("hinge"), comp("squat"), comp("lunge"), acc("quads-iso"), acc("glutes"), acc("calves"), core("core-rot")];
const PUSH: Slot[] = [comp("push-h"), comp("push-v"), acc("chest-iso"), acc("delts"), acc("triceps"), acc("triceps"), core("core-stab")];
const PULL: Slot[] = [comp("pull-v"), comp("pull-h"), acc("rear-delts"), acc("biceps"), acc("biceps"), core("core-flex")];
const LEGS: Slot[] = [comp("squat"), comp("hinge"), comp("lunge"), acc("hamstrings-iso"), acc("quads-iso"), acc("calves"), core("core-flex")];

const DAYS: Record<number, string[]> = {
  2: ["Mon", "Thu"],
  3: ["Mon", "Wed", "Fri"],
  4: ["Mon", "Tue", "Thu", "Fri"],
  5: ["Mon", "Tue", "Wed", "Fri", "Sat"],
  6: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

const SPLITS: Record<number, { name: string; sessions: Session[] }> = {
  2: { name: "Full body, 2 days", sessions: [{ focus: "Full body A", slots: FULL_A, variant: 0 }, { focus: "Full body B", slots: FULL_B, variant: 1 }] },
  3: {
    name: "Full body, 3 days",
    sessions: [
      { focus: "Full body A", slots: FULL_A, variant: 0 },
      { focus: "Full body B", slots: FULL_B, variant: 1 },
      { focus: "Full body A", slots: FULL_A, variant: 0 },
    ],
  },
  4: {
    name: "Upper / lower, 4 days",
    sessions: [
      { focus: "Upper A", slots: UPPER_A, variant: 0 },
      { focus: "Lower A", slots: LOWER_A, variant: 0 },
      { focus: "Upper B", slots: UPPER_B, variant: 1 },
      { focus: "Lower B", slots: LOWER_B, variant: 1 },
    ],
  },
  5: {
    name: "Push / pull / legs + upper / lower, 5 days",
    sessions: [
      { focus: "Push", slots: PUSH, variant: 0 },
      { focus: "Pull", slots: PULL, variant: 0 },
      { focus: "Legs", slots: LEGS, variant: 0 },
      { focus: "Upper", slots: UPPER_B, variant: 1 },
      { focus: "Lower", slots: LOWER_B, variant: 1 },
    ],
  },
  6: {
    name: "Push / pull / legs, 6 days",
    sessions: [
      { focus: "Push A", slots: PUSH, variant: 0 },
      { focus: "Pull A", slots: PULL, variant: 0 },
      { focus: "Legs A", slots: LEGS, variant: 0 },
      { focus: "Push B", slots: PUSH, variant: 1 },
      { focus: "Pull B", slots: PULL, variant: 1 },
      { focus: "Legs B", slots: LEGS, variant: 1 },
    ],
  },
};

interface Scheme {
  sets: number;
  reps: string;
  rest: number;
}

/** `main` is the first compound lift of a session, `compound` the other big lifts. */
const SCHEME: Record<PlanGoal, Record<Role, Scheme>> = {
  muscle: {
    main: { sets: 4, reps: "6-10", rest: 120 },
    compound: { sets: 3, reps: "8-12", rest: 90 },
    accessory: { sets: 3, reps: "10-15", rest: 60 },
    core: { sets: 3, reps: "12-15", rest: 45 },
  },
  strength: {
    main: { sets: 5, reps: "3-5", rest: 180 },
    compound: { sets: 3, reps: "5-8", rest: 120 },
    accessory: { sets: 3, reps: "8-12", rest: 75 },
    core: { sets: 3, reps: "8-12", rest: 60 },
  },
  fatloss: {
    main: { sets: 3, reps: "10-12", rest: 60 },
    compound: { sets: 3, reps: "10-12", rest: 60 },
    accessory: { sets: 3, reps: "12-15", rest: 45 },
    core: { sets: 3, reps: "15-20", rest: 30 },
  },
  fitness: {
    main: { sets: 3, reps: "8-12", rest: 90 },
    compound: { sets: 3, reps: "8-12", rest: 75 },
    accessory: { sets: 2, reps: "10-15", rest: 60 },
    core: { sets: 2, reps: "12-15", rest: 45 },
  },
  endurance: {
    main: { sets: 3, reps: "15-20", rest: 45 },
    compound: { sets: 3, reps: "15-20", rest: 45 },
    accessory: { sets: 2, reps: "15-20", rest: 30 },
    core: { sets: 2, reps: "20-30", rest: 30 },
  },
};

/** Hold time for timed exercises such as planks. */
const TIMED_REPS: Record<PlanGoal, string> = {
  muscle: "30-45 s",
  strength: "20-40 s",
  fatloss: "30-45 s",
  fitness: "30-45 s",
  endurance: "45-60 s",
};

/** Cardio finisher minutes added after the lifting for goals that call for it. */
const FINISHER: Partial<Record<PlanGoal, { reps: string; minutes: number }>> = {
  fatloss: { reps: "10-15 min", minutes: 12 },
  endurance: { reps: "15-20 min", minutes: 17 },
};

export interface PlanInput {
  goal: PlanGoal;
  /** 2 to 6 training days a week. */
  days: number;
  level: Level;
  equipment: EquipmentMode;
  /** Planned minutes per session. */
  minutes: number;
}

export interface PlanRow {
  day: string;
  group: MuscleGroup;
  exercise: string;
  sets: number;
  /** Repetitions (such as "8-12") or seconds/minutes for timed work. */
  reps: string;
  rest: number;
  notes: string;
}

export interface SessionSummary {
  day: string;
  focus: string;
  exercises: number;
  minutes: number;
}

export interface Plan {
  split: string;
  rows: PlanRow[];
  sessions: SessionSummary[];
}

const levelRank = (l: Level): number => LEVELS.indexOf(l);

function pickExercise(pattern: Pattern, mode: EquipmentMode, level: Level, used: Set<string>, variant: number): Exercise | null {
  const allowed = MODE_EQUIPMENT[mode];
  const all = CHOICES[pattern][mode]
    .map((id) => getExercise(id))
    .filter((e): e is Exercise => e !== undefined && allowed.includes(e.equipment) && !used.has(e.id));
  const suitable = all.filter((e) => levelRank(e.level) <= levelRank(level));
  const pool = suitable.length ? suitable : all;
  return pool.length ? pool[variant % pool.length] : null;
}

function schemeFor(goal: PlanGoal, role: Role, level: Level): Scheme {
  const base = SCHEME[goal][role];
  const big = role === "main" || role === "compound";
  if (level === "Beginner") return { ...base, sets: big ? Math.min(base.sets, 3) : Math.min(base.sets, 2) };
  if (level === "Advanced" && big) return { ...base, sets: Math.min(role === "main" ? 5 : 4, base.sets + 1) };
  return base;
}

/** Rough minutes for one exercise: about 40 seconds of work per set plus the rest period. */
export function exerciseMinutes(sets: number, rest: number): number {
  return (sets * (40 + rest)) / 60;
}

/** Estimated minutes for the rows of one training day, with a 5 minute warm-up. */
export function estimateSessionMinutes(rows: Pick<PlanRow, "sets" | "rest" | "reps">[]): number {
  const work = rows.reduce((sum, r) => {
    // Cardio finisher rows hold a duration in minutes, e.g. "10-15 min".
    const m = /^(\d+)-(\d+) min$/.exec(r.reps);
    return sum + (m ? (Number(m[1]) + Number(m[2])) / 2 : exerciseMinutes(r.sets, r.rest));
  }, 0);
  return Math.round(work + 5);
}

export function buildPlan(input: PlanInput): Plan {
  const days = Math.min(6, Math.max(2, Math.round(input.days)));
  const split = SPLITS[days];
  const dayNames = DAYS[days];
  const finisher = FINISHER[input.goal];
  const budget = input.minutes - 5 - (finisher?.minutes ?? 0);
  const rows: PlanRow[] = [];
  const sessions: SessionSummary[] = [];

  split.sessions.forEach((session, si) => {
    const used = new Set<string>();
    const dayRows: PlanRow[] = [];
    let spent = 0;
    let mainDone = false;
    for (const slot of session.slots) {
      const ex = pickExercise(slot.pattern, input.equipment, input.level, used, session.variant);
      if (!ex) continue;
      const role: Role = slot.role === "compound" && !mainDone ? "main" : slot.role;
      const s = schemeFor(input.goal, role, input.level);
      const rest = ex.kind === "Cardio" ? 30 : s.rest;
      let sets = s.sets;
      let cost = exerciseMinutes(sets, rest);
      if (dayRows.length >= 3) {
        if (spent + cost > budget) break;
      } else {
        // The first three exercises always stay. In a short session trim their sets (never below 2) to fit.
        const share = (budget - spent) / (3 - dayRows.length);
        while (sets > 2 && cost > share) {
          sets -= 1;
          cost = exerciseMinutes(sets, rest);
        }
      }
      used.add(ex.id);
      if (role === "main") mainDone = true;
      spent += cost;
      dayRows.push({
        day: dayNames[si],
        group: ex.group,
        exercise: ex.name,
        sets,
        reps: ex.timed ? TIMED_REPS[input.goal] : s.reps,
        rest,
        notes: dayRows.length === 0 ? "Warm up with 1-2 lighter sets first" : "",
      });
    }
    if (finisher) {
      dayRows.push({ day: dayNames[si], group: "Cardio", exercise: "Cardio finisher (brisk walk, bike or rower)", sets: 1, reps: finisher.reps, rest: 0, notes: "Steady pace you can talk through" });
    }
    rows.push(...dayRows);
    sessions.push({ day: dayNames[si], focus: session.focus, exercises: dayRows.length, minutes: estimateSessionMinutes(dayRows) });
  });

  return { split: split.name, rows, sessions };
}

/** Parses "8-12", "10" or "30-45 s" into the middle number of repetitions or seconds; null when not numeric. */
export function repsMidpoint(reps: string): number | null {
  const m = /^\s*(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?/.exec(reps);
  if (!m) return null;
  const lo = Number(m[1]);
  const hi = m[2] === undefined ? lo : Number(m[2]);
  return (lo + hi) / 2;
}

/** True when the reps text is a time (seconds or minutes) rather than a repetition count. */
export function isTimedReps(reps: string): boolean {
  return /\b(s|sec|secs|seconds?|min|mins|minutes?)\b\s*$/i.test(reps.trim());
}
