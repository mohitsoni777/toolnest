/** Seed quantity maths. Seed weights are in grams per 1,000 seeds; areas are per hectare unless stated. */

export interface RateResult {
  /** Seed lot to buy and sow, kg per hectare, including the extra allowance. */
  kgHa: number;
  /** Multiplier applied for seed quality (1 when the seed is as good as the recommendation assumes). */
  qualityFactor: number;
}

/**
 * Adjusts a recommended seed rate for the quality of the seed actually used. Recommendations assume
 * a reference germination and purity; poorer seed needs proportionally more.
 */
export function seedByRate(recKgHa: number, refGermPct: number, refPurityPct: number, germPct: number, purityPct: number, extraPct: number): RateResult {
  check(germPct, "Germination");
  check(purityPct, "Purity");
  check(refGermPct, "Reference germination");
  check(refPurityPct, "Reference purity");
  const qualityFactor = (refGermPct * refPurityPct) / (germPct * purityPct);
  return { kgHa: recKgHa * qualityFactor * (1 + extraPct / 100), qualityFactor };
}

export interface PopulationResult {
  /** Seeds that must be sown per hectare so that enough survive. */
  seedsPerHa: number;
  /** Weight of pure seed per hectare, kg. */
  pureKgHa: number;
  /** Seed lot per hectare, kg, after purity and the extra allowance. */
  kgHa: number;
}

/** Seed needed to reach a target plant population given germination, field establishment and purity. */
export function seedByPopulation(plantsPerHa: number, tswGrams: number, germPct: number, purityPct: number, establishmentPct: number, extraPct: number): PopulationResult {
  check(germPct, "Germination");
  check(purityPct, "Purity");
  check(establishmentPct, "Field establishment");
  if (!(plantsPerHa > 0)) throw new Error("The target plant population must be greater than zero.");
  if (!(tswGrams > 0)) throw new Error("The weight of 1,000 seeds must be greater than zero.");
  const seedsPerHa = plantsPerHa / ((germPct / 100) * (establishmentPct / 100));
  const pureKgHa = (seedsPerHa * tswGrams) / 1_000_000;
  return { seedsPerHa, pureKgHa, kgHa: (pureKgHa / (purityPct / 100)) * (1 + extraPct / 100) };
}

export function populationFromSpacing(rowCm: number, plantCm: number, plantsPerHill: number): { hillsPerHa: number; plantsPerHa: number } {
  if (!(rowCm > 0) || !(plantCm > 0)) throw new Error("Row and plant spacing must be greater than zero.");
  if (!(plantsPerHill > 0)) throw new Error("Plants per hill must be at least 1.");
  const hillsPerHa = 10_000 / ((rowCm / 100) * (plantCm / 100));
  return { hillsPerHa, plantsPerHa: hillsPerHa * plantsPerHill };
}

/** Seeds to drop in each hill so that the wanted number of plants is likely to come up (rounded up). */
export function seedsPerHill(plantsWanted: number, germPct: number, establishmentPct: number): number {
  check(germPct, "Germination");
  check(establishmentPct, "Field establishment");
  return Math.max(1, Math.ceil(plantsWanted / ((germPct / 100) * (establishmentPct / 100)) - 1e-9));
}

/** Plants per hectare that a given seed lot should produce. */
export function expectedStand(kgHa: number, tswGrams: number, germPct: number, purityPct: number, establishmentPct: number): number {
  const pureKg = kgHa * (purityPct / 100);
  const seeds = (pureKg * 1_000_000) / tswGrams;
  return seeds * (germPct / 100) * (establishmentPct / 100);
}

/** Seeds in a given weight of pure seed. */
export function seedCount(pureKg: number, tswGrams: number): number {
  return (pureKg * 1_000_000) / tswGrams;
}

export function formatMass(kg: number): { value: number; unit: "g" | "kg" | "t" } {
  if (kg < 1) return { value: kg * 1000, unit: "g" };
  if (kg >= 5000) return { value: kg / 1000, unit: "t" };
  return { value: kg, unit: "kg" };
}

function check(pct: number, label: string): void {
  if (!(pct > 0) || pct > 100) throw new Error(`${label} must be between 1% and 100%.`);
}
