import { BIGHA_REGIONS, SQM_PER_ACRE, SQM_PER_SQFT, sqmPerUnit, type AreaUnitId, type LandContext } from "../../_shared/agriculture-p0-1/units";

export interface BighaRow {
  id: string;
  label: string;
  sqft: number;
  sqm: number;
  acresPerBigha: number;
  bighaPerAcre: number;
  /** Sub-units written out, e.g. "20 biswa, 20 katha". */
  subunits: string;
}

/** Documented bigha sizes for every region (the custom entry is left out). */
export function bighaTable(): BighaRow[] {
  return BIGHA_REGIONS.filter((r) => r.bighaSqft !== null).map((r) => {
    const sqft = r.bighaSqft as number;
    const sqm = sqft * SQM_PER_SQFT;
    return {
      id: r.id,
      label: r.label,
      sqft,
      sqm,
      acresPerBigha: sqm / SQM_PER_ACRE,
      bighaPerAcre: SQM_PER_ACRE / sqm,
      subunits: `20 biswa${r.kathaPerBigha ? `, ${r.kathaPerBigha} katha` : ""}`,
    };
  });
}

/** How many of `to` make one `from`. */
export function conversionFactor(from: AreaUnitId, to: AreaUnitId, ctx: LandContext): number {
  return sqmPerUnit(from, ctx) / sqmPerUnit(to, ctx);
}
