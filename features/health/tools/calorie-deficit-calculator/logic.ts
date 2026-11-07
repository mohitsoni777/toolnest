import { kcalPerDayForWeeklyChange, minDailyCalories, type Sex } from "../../_shared/health-p0-1/formulas";

export interface DeficitInput {
  sex: Sex;
  /** Calories per day that keep weight steady. */
  maintenanceKcal: number;
  weightKg: number;
  goalKg: number;
  /** "rate": the person picked a weekly loss. "weeks": the person picked a timeline. */
  mode: "rate" | "weeks";
  kgPerWeek: number | null;
  weeks: number | null;
}

export interface ScheduleRow {
  week: number;
  weightKg: number;
  lostKg: number;
}

export interface Split {
  label: string;
  eatLess: number;
  burnMore: number;
}

export interface DeficitResult {
  toLoseKg: number;
  kgPerWeek: number;
  /** Exact weeks to the goal (can be fractional). */
  weeks: number;
  dailyDeficit: number;
  weeklyDeficit: number;
  targetKcal: number;
  /** Deficit as a share of maintenance, 0-100. */
  deficitPct: number;
  /** Weekly loss as a share of current body weight, 0-100. */
  weeklyPctOfBody: number;
  floor: number;
  belowFloor: boolean;
  /** Faster than 1% of body weight per week. */
  tooFast: boolean;
  /** Deficit above 25% of maintenance. */
  bigDeficit: boolean;
  schedule: ScheduleRow[];
  splits: Split[];
}

/** Returns a plain-language problem with the inputs, or null when they are usable. */
export function checkDeficitInput(i: DeficitInput): string | null {
  if (!(i.maintenanceKcal >= 800 && i.maintenanceKcal <= 6000)) return "Maintenance calories should be between 800 and 6,000 kcal per day.";
  if (!(i.weightKg >= 25 && i.weightKg <= 500)) return "Current weight must be between 25 kg (55 lb) and 500 kg (1,100 lb).";
  if (!(i.goalKg >= 25 && i.goalKg <= 500)) return "Goal weight must be between 25 kg (55 lb) and 500 kg (1,100 lb).";
  if (i.goalKg >= i.weightKg) return "Your goal weight must be below your current weight to plan a calorie deficit.";
  if (i.mode === "rate") {
    if (i.kgPerWeek === null || !(i.kgPerWeek >= 0.05 && i.kgPerWeek <= 2)) return "Choose a weekly loss between 0.05 kg (0.1 lb) and 2 kg (4.4 lb).";
  } else if (i.weeks === null || !(i.weeks >= 1 && i.weeks <= 260)) {
    return "Choose a timeline between 1 and 260 weeks.";
  }
  return null;
}

/** Week-by-week projection from the current weight to the goal (straight line, last row lands on the goal). */
export function buildSchedule(startKg: number, goalKg: number, kgPerWeek: number): ScheduleRow[] {
  const weeks = Math.ceil((startKg - goalKg) / kgPerWeek - 1e-9);
  const rows: ScheduleRow[] = [];
  for (let w = 0; w <= weeks; w++) {
    const weightKg = w === weeks ? goalKg : startKg - kgPerWeek * w;
    rows.push({ week: w, weightKg, lostKg: startKg - weightKg });
  }
  return rows;
}

export function calculateDeficit(i: DeficitInput): DeficitResult {
  const toLoseKg = i.weightKg - i.goalKg;
  const kgPerWeek = i.mode === "rate" ? (i.kgPerWeek as number) : toLoseKg / (i.weeks as number);
  const weeks = toLoseKg / kgPerWeek;
  const dailyDeficit = kcalPerDayForWeeklyChange(kgPerWeek);
  const targetKcal = i.maintenanceKcal - dailyDeficit;
  const floor = minDailyCalories(i.sex);
  const round5 = (n: number) => Math.round(n / 5) * 5;
  return {
    toLoseKg,
    kgPerWeek,
    weeks,
    dailyDeficit,
    weeklyDeficit: dailyDeficit * 7,
    targetKcal,
    deficitPct: (dailyDeficit / i.maintenanceKcal) * 100,
    weeklyPctOfBody: (kgPerWeek / i.weightKg) * 100,
    floor,
    belowFloor: targetKcal < floor,
    tooFast: kgPerWeek > i.weightKg * 0.01 + 1e-9,
    bigDeficit: dailyDeficit > i.maintenanceKcal * 0.25,
    schedule: buildSchedule(i.weightKg, i.goalKg, kgPerWeek),
    splits: [0, 0.25, 0.5].map((exerciseShare) => {
      const total = round5(dailyDeficit);
      const burnMore = round5(total * exerciseShare);
      const label = exerciseShare === 0 ? "All from food" : `${(1 - exerciseShare) * 100}% food, ${exerciseShare * 100}% exercise`;
      return { label, eatLess: total - burnMore, burnMore };
    }),
  };
}
