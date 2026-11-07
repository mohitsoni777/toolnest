import { convertArea, getAreaUnit } from "../../_shared/real-estate-p0-1/area";

export type CostGroup = "material" | "labour" | "overhead";

export interface CostHead {
  id: string;
  label: string;
  group: CostGroup;
  /** Typical share of the base construction cost for a reinforced-concrete residential building, in percent. */
  defaultPct: number;
}

/**
 * A rule-of-thumb split of construction cost. It differs by region, structure and specification, so the tool
 * lets users edit every share. The shares add up to 100.
 */
export const COST_HEADS: CostHead[] = [
  { id: "cement", label: "Cement", group: "material", defaultPct: 12 },
  { id: "steel", label: "Steel reinforcement", group: "material", defaultPct: 15 },
  { id: "masonry", label: "Sand, aggregate and bricks or blocks", group: "material", defaultPct: 13 },
  { id: "flooring", label: "Flooring and tiles", group: "material", defaultPct: 6 },
  { id: "woodwork", label: "Doors, windows and woodwork", group: "material", defaultPct: 6 },
  { id: "electrical", label: "Electrical wiring and fittings", group: "material", defaultPct: 5 },
  { id: "plumbing", label: "Plumbing and sanitary ware", group: "material", defaultPct: 5 },
  { id: "paint", label: "Paint and finishing", group: "material", defaultPct: 4 },
  { id: "labour", label: "Labour (skilled and unskilled)", group: "labour", defaultPct: 28 },
  { id: "overhead", label: "Contractor overheads and profit", group: "overhead", defaultPct: 6 },
];

export interface ConstructionInput {
  area: number;
  /** Unit id of `area`, for example "ft2". */
  unit: string;
  /** Construction cost per sq ft. */
  ratePerSqft: number;
  /** Architect and design fee as a percent of the base construction cost. */
  designFeePct: number;
  /** Fixed costs outside the rate: boundary wall, borewell, approvals, connections. */
  siteWorks: number;
  contingencyPct: number;
  /** Share of each cost head in percent, keyed by head id. Missing ids use the default. */
  split?: Record<string, number>;
}

export interface HeadAmount {
  id: string;
  label: string;
  group: CostGroup;
  /** Share after scaling to 100, in percent. */
  pct: number;
  amount: number;
  perSqft: number;
}

export interface ConstructionEstimate {
  areaSqft: number;
  baseCost: number;
  designFee: number;
  siteWorks: number;
  contingency: number;
  total: number;
  allInPerSqft: number;
  heads: HeadAmount[];
  materials: number;
  labour: number;
  overhead: number;
  /** The shares the user entered added up to this, in percent, before scaling to 100. */
  splitTotalPct: number;
}

export class ConstructionError extends Error {}

export function estimateConstruction(i: ConstructionInput): ConstructionEstimate {
  if (!getAreaUnit(i.unit)) throw new ConstructionError("Choose an area unit.");
  if (!(i.area > 0)) throw new ConstructionError("Enter a built-up area greater than zero.");
  if (!(i.ratePerSqft > 0)) throw new ConstructionError("Enter a construction cost per sq ft greater than zero.");
  const areaSqft = convertArea(i.area, i.unit, "ft2", null);
  if (areaSqft === null) throw new ConstructionError("That area unit cannot be converted.");

  const shares = COST_HEADS.map((h) => Math.max(0, i.split?.[h.id] ?? h.defaultPct));
  const splitTotalPct = shares.reduce((s, x) => s + x, 0);
  if (!(splitTotalPct > 0)) throw new ConstructionError("The cost split must add up to more than zero.");

  const baseCost = areaSqft * i.ratePerSqft;
  const designFee = (baseCost * Math.max(0, i.designFeePct)) / 100;
  const siteWorks = Math.max(0, i.siteWorks);
  const contingency = ((baseCost + designFee + siteWorks) * Math.max(0, i.contingencyPct)) / 100;
  const total = baseCost + designFee + siteWorks + contingency;

  const heads: HeadAmount[] = COST_HEADS.map((h, idx) => {
    const pct = (shares[idx] / splitTotalPct) * 100;
    const amount = (baseCost * pct) / 100;
    return { id: h.id, label: h.label, group: h.group, pct, amount, perSqft: amount / areaSqft };
  });
  const sumGroup = (g: CostGroup) => heads.filter((h) => h.group === g).reduce((s, h) => s + h.amount, 0);

  return {
    areaSqft,
    baseCost,
    designFee,
    siteWorks,
    contingency,
    total,
    allInPerSqft: total / areaSqft,
    heads,
    materials: sumGroup("material"),
    labour: sumGroup("labour"),
    overhead: sumGroup("overhead"),
    splitTotalPct,
  };
}
