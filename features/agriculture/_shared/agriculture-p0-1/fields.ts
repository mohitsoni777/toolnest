/**
 * Form-field builders shared by the agriculture calculators: land-area input with Indian units
 * and a state/region picker, a crop picker, and per-crop number fields that are pre-filled with
 * the crop's typical values (each crop remembers its own edits).
 */
import type { FieldDef } from "@/components/tool-kit";
import { CROPS, cropOptions, cropById, type Crop } from "./crops";
import {
  AREA_UNIT_CHOICES,
  BIGHA_REGIONS,
  DEFAULT_REGION,
  FIXED_AREA_UNIT_CHOICES,
  areaUnit,
  isAreaUnit,
  isLocalUnit,
  toSqm,
  SQM_PER_ACRE,
  SQM_PER_HECTARE,
  type AreaUnitId,
  type LandContext,
} from "./units";

type Values = Record<string, unknown>;

const numOf = (v: Values, k: string): number | null => {
  const x = v[k];
  return typeof x === "number" && Number.isFinite(x) ? x : null;
};
const strOf = (v: Values, k: string, fallback = ""): string => (typeof v[k] === "string" ? (v[k] as string) : fallback);

/* ───────────────────────── land area ───────────────────────── */

/** Region picker plus the custom bigha size, shown only when a local unit is selected. */
export function regionFields(unitKeys: string[], also?: (v: Values) => boolean): FieldDef[] {
  const needsRegion = (v: Values) => unitKeys.some((k) => isLocalUnit(strOf(v, k))) || (also ? also(v) : false);
  const custom = (v: Values) => needsRegion(v) && strOf(v, "region", DEFAULT_REGION) === "custom";
  return [
    {
      type: "select",
      key: "region",
      label: "State / region for bigha, biswa and katha",
      default: DEFAULT_REGION,
      options: BIGHA_REGIONS.map((r) => ({ value: r.id, label: r.label })),
      hint: "These units differ between states and even districts. Pick the closest match, or choose Custom and enter the size from your land records.",
      width: "full",
      showIf: needsRegion,
    },
    { type: "number", key: "customBigha", label: "1 bigha equals", default: 27_225, min: 0, units: FIXED_AREA_UNIT_CHOICES, defaultUnit: "ft2", showIf: custom },
    { type: "number", key: "customBiswa", label: "Biswa in 1 bigha", default: 20, min: 1, showIf: custom },
    { type: "number", key: "customKatha", label: "Katha in 1 bigha", default: 20, min: 1, showIf: custom },
  ];
}

export interface AreaFieldOptions {
  key?: string;
  label?: string;
  default?: number | null;
  defaultUnit?: AreaUnitId;
  hint?: string;
  optional?: boolean;
  width?: "full" | "half";
  /** Other value keys that hold an area unit in the same tool (e.g. an output unit), so the region picker appears for them too. */
  extraUnitKeys?: string[];
  /** Set to false when the tool already includes regionFields elsewhere. */
  includeRegion?: boolean;
  /** Extra condition that also needs the region picker (for example a per-bigha yield unit). */
  alsoRegion?: (v: Values) => boolean;
}

/** A number-with-unit field for land area, followed by the region picker. */
export function areaFields(o: AreaFieldOptions = {}): FieldDef[] {
  const key = o.key ?? "area";
  const fields: FieldDef[] = [
    {
      type: "number",
      key,
      label: o.label ?? "Field area",
      default: o.default === undefined ? 1 : o.default,
      min: 0,
      units: AREA_UNIT_CHOICES,
      defaultUnit: o.defaultUnit ?? "acre",
      hint: o.hint,
      optional: o.optional,
      width: o.width,
    },
  ];
  if (o.includeRegion !== false) fields.push(...regionFields([`${key}Unit`, ...(o.extraUnitKeys ?? [])], o.alsoRegion));
  return fields;
}

export function readLandContext(v: Values): LandContext {
  const unit = strOf(v, "customBighaUnit", "ft2");
  const size = numOf(v, "customBigha");
  const fixed = isAreaUnit(unit) ? areaUnit(unit).sqm : null;
  return {
    regionId: strOf(v, "region", DEFAULT_REGION),
    customBighaSqm: size !== null && size > 0 && fixed !== null ? size * fixed : null,
    customBiswaPerBigha: numOf(v, "customBiswa") ?? 20,
    customKathaPerBigha: numOf(v, "customKatha") ?? 20,
  };
}

export type AreaRead =
  | { ok: true; value: number; unit: AreaUnitId; sqm: number; ha: number; acres: number; ctx: LandContext }
  | { ok: false; error: string };

/** Reads an area field and its unit and returns the size in m², hectares and acres. */
export function readArea(v: Values, key = "area", label = "field area"): AreaRead {
  const value = numOf(v, key);
  if (value === null) return { ok: false, error: `Enter the ${label}.` };
  if (value <= 0) return { ok: false, error: `The ${label} must be greater than zero.` };
  const unitRaw = strOf(v, `${key}Unit`, "acre");
  if (!isAreaUnit(unitRaw)) return { ok: false, error: "Choose a unit for the area." };
  const ctx = readLandContext(v);
  try {
    const sqm = toSqm(value, unitRaw, ctx);
    if (sqm > 1e9) return { ok: false, error: `That ${label} is larger than 100,000 hectares. Check the unit.` };
    return { ok: true, value, unit: unitRaw, sqm, ha: sqm / SQM_PER_HECTARE, acres: sqm / SQM_PER_ACRE, ctx };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not read the area." };
  }
}

/* ───────────────────────── crops ───────────────────────── */

export const CUSTOM_CROP = "custom";

export interface CropSelectOptions {
  key?: string;
  label?: string;
  default?: string;
  filter?: (c: Crop) => boolean;
  /** Add an "Other / custom crop" entry (default true). */
  custom?: boolean;
  hint?: string;
  width?: "full" | "half";
}

export function cropSelectField(o: CropSelectOptions = {}): FieldDef {
  const options = cropOptions(o.filter);
  if (o.custom !== false) options.push({ value: CUSTOM_CROP, label: "Other crop (enter my own values)" });
  return {
    type: "select",
    key: o.key ?? "crop",
    label: o.label ?? "Crop",
    default: o.default ?? "wheat",
    options,
    hint: o.hint,
    width: o.width,
  };
}

/** The selected crop, or null for the custom option (or an unknown id). */
export function selectedCrop(v: Values, key = "crop"): Crop | null {
  const id = strOf(v, key);
  return id === CUSTOM_CROP ? null : cropById(id) ?? null;
}

export function perCropKey(base: string, cropId: string): string {
  return `${base}__${cropId}`;
}

export interface PerCropNumber {
  /** Base key; the stored key is `${key}__${cropId}`. */
  key: string;
  label: string;
  suffix?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  /** Value for a crop; return null to leave the field out for that crop. */
  get: (c: Crop) => number | null;
  /** Default for the custom crop. */
  custom: number;
  width?: "full" | "half";
  /** Extra visibility condition (for example a method switch). */
  showIf?: (v: Values) => boolean;
}

export interface PerCropOptions {
  cropKey?: string;
  crops?: Crop[];
  /** Whole-group visibility condition. */
  when?: (v: Values) => boolean;
  includeCustom?: boolean;
}

/**
 * Number fields that show the selected crop's typical values. Each crop has its own copy of every
 * field, so choosing a crop pre-fills the form and edits are remembered per crop.
 */
export function perCropFields(specs: PerCropNumber[], o: PerCropOptions = {}): FieldDef[] {
  const cropKey = o.cropKey ?? "crop";
  const crops = o.crops ?? CROPS;
  const out: FieldDef[] = [];
  const make = (cropId: string, value: (s: PerCropNumber) => number | null) => {
    for (const s of specs) {
      const d = value(s);
      if (d === null) continue;
      out.push({
        type: "number",
        key: perCropKey(s.key, cropId),
        label: s.label,
        default: d,
        min: s.min ?? 0,
        max: s.max,
        step: s.step,
        suffix: s.suffix,
        hint: s.hint,
        width: s.width,
        showIf: (v: Values) => strOf(v, cropKey) === cropId && (o.when ? o.when(v) : true) && (s.showIf ? s.showIf(v) : true),
      });
    }
  };
  for (const c of crops) make(c.id, (s) => s.get(c));
  if (o.includeCustom !== false) make(CUSTOM_CROP, (s) => s.custom);
  return out;
}

/** Reads one per-crop number; null when blank. */
export function readPerCrop(v: Values, base: string, cropId: string): number | null {
  return numOf(v, perCropKey(base, cropId));
}

export function cropIdOf(v: Values, key = "crop"): string {
  return strOf(v, key, CUSTOM_CROP);
}
