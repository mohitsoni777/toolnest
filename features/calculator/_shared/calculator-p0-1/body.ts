/** Height and weight unit handling shared by the BMI and BMR calculators. Pure functions, no React. */

export type UnitSystem = "metric" | "us";

/** Exact definitions: 1 inch = 2.54 cm, 1 pound = 0.45359237 kg. */
export const CM_PER_INCH = 2.54;
export const KG_PER_POUND = 0.45359237;

export interface BodyEntry {
  system: UnitSystem;
  heightCm: number | null;
  heightFt: number | null;
  heightIn: number | null;
  weightKg: number | null;
  weightLb: number | null;
}

export interface BodyMeasures {
  heightCm: number;
  weightKg: number;
}

export interface BodyLimits {
  minHeightCm: number;
  maxHeightCm: number;
  minWeightKg: number;
  maxWeightKg: number;
}

const fmt = (n: number): string => (Math.round(n * 10) / 10).toLocaleString("en-US");

/** Reads the height and weight in the chosen unit system and returns them in centimeters and kilograms. Throws an Error with a plain message when a value is missing or out of range. */
export function readBody(entry: BodyEntry, limits: BodyLimits): BodyMeasures {
  let heightCm: number;
  let weightKg: number;
  if (entry.system === "us") {
    const ft = entry.heightFt ?? 0;
    const inch = entry.heightIn ?? 0;
    if (ft < 0 || inch < 0) throw new Error("Height can't be negative.");
    heightCm = (ft * 12 + inch) * CM_PER_INCH;
    if (entry.weightLb === null) throw new Error("Enter your weight.");
    weightKg = entry.weightLb * KG_PER_POUND;
  } else {
    if (entry.heightCm === null) throw new Error("Enter your height.");
    if (entry.weightKg === null) throw new Error("Enter your weight.");
    heightCm = entry.heightCm;
    weightKg = entry.weightKg;
  }
  if (!(heightCm > 0)) throw new Error("Enter a height greater than zero.");
  if (!(weightKg > 0)) throw new Error("Enter a weight greater than zero.");
  if (heightCm < limits.minHeightCm || heightCm > limits.maxHeightCm) {
    throw new Error(
      entry.system === "us"
        ? `Height should be between ${fmt(limits.minHeightCm / CM_PER_INCH)} and ${fmt(limits.maxHeightCm / CM_PER_INCH)} inches in total (${fmt(limits.minHeightCm / CM_PER_INCH / 12)} to ${fmt(limits.maxHeightCm / CM_PER_INCH / 12)} feet).`
        : `Height should be between ${limits.minHeightCm} and ${limits.maxHeightCm} cm.`,
    );
  }
  if (weightKg < limits.minWeightKg || weightKg > limits.maxWeightKg) {
    throw new Error(
      entry.system === "us"
        ? `Weight should be between ${fmt(limits.minWeightKg / KG_PER_POUND)} and ${fmt(limits.maxWeightKg / KG_PER_POUND)} lb.`
        : `Weight should be between ${limits.minWeightKg} and ${limits.maxWeightKg} kg.`,
    );
  }
  return { heightCm, weightKg };
}

export const kgToPounds = (kg: number): number => kg / KG_PER_POUND;

/** Splits centimeters into whole feet and inches (one decimal), carrying 12 inches into a foot. */
export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round((cm / CM_PER_INCH) * 10) / 10;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round((totalInches - feet * 12) * 10) / 10;
  if (inches >= 12) {
    feet += 1;
    inches = 0;
  }
  return { feet, inches };
}

/** "5 ft 9 in" or "175 cm" for display. */
export function heightLabel(cm: number, system: UnitSystem): string {
  if (system === "metric") return `${Math.round(cm * 10) / 10} cm`;
  const { feet, inches } = cmToFeetInches(cm);
  return `${feet} ft ${inches} in`;
}

/** "70 kg" or "154.3 lb" for display. */
export function weightLabel(kg: number, system: UnitSystem): string {
  return system === "metric" ? `${Math.round(kg * 10) / 10} kg` : `${Math.round(kgToPounds(kg) * 10) / 10} lb`;
}
