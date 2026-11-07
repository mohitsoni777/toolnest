/**
 * Form fields and value readers shared by the calculators in batch health-p0-1.
 *
 * The kit's number field cannot convert its value when the unit changes, so each measurement has one field
 * per unit system (`weightKg` / `weightLb`, `heightCm` / `heightFt` + `heightIn`, ...). Only the fields of the
 * selected system are shown, and every field starts with a sensible default so both systems give a result.
 */
import { numOrNull, str, type FieldDef, type Values } from "@/components/tool-kit";
import { ACTIVITY_LEVELS, type ActivityId, type Sex } from "./formulas";
import { ftInToCm, inToCm, lbToKg, type UnitSystem } from "./units";

export const systemOf = (v: Values): UnitSystem => (str(v, "system", "metric") === "imperial" ? "imperial" : "metric");
export const isImperial = (v: Values): boolean => systemOf(v) === "imperial";
export const isMetric = (v: Values): boolean => !isImperial(v);

/** Metric / imperial switch. Put it first in the form. */
export const unitSystemField: FieldDef = {
  type: "segmented",
  key: "system",
  label: "Units",
  default: "metric",
  width: "full",
  options: [
    { value: "metric", label: "Metric (cm, kg)" },
    { value: "imperial", label: "Imperial (ft, in, lb)" },
  ],
};

export interface Range {
  default: number | null;
  min: number;
  max: number;
  step?: number;
}

export interface MeasureOptions {
  label: string;
  hint?: string;
  optional?: boolean;
  width?: "full" | "half";
  /** Extra visibility rule, combined with the unit-system rule. */
  showIf?: (v: Values) => boolean;
  metric: Range;
  imperial: Range;
}

function measureFields(o: MeasureOptions, metricKey: string, metricSuffix: string, imperialKey: string, imperialSuffix: string): FieldDef[] {
  const extra = o.showIf ?? (() => true);
  return [
    {
      type: "number",
      key: metricKey,
      label: o.label,
      hint: o.hint,
      width: o.width,
      optional: o.optional,
      default: o.metric.default,
      min: o.metric.min,
      max: o.metric.max,
      step: o.metric.step,
      suffix: metricSuffix,
      showIf: (v) => isMetric(v) && extra(v),
    },
    {
      type: "number",
      key: imperialKey,
      label: o.label,
      hint: o.hint,
      width: o.width,
      optional: o.optional,
      default: o.imperial.default,
      min: o.imperial.min,
      max: o.imperial.max,
      step: o.imperial.step,
      suffix: imperialSuffix,
      showIf: (v) => isImperial(v) && extra(v),
    },
  ];
}

/** Weight in kg (metric) or lb (imperial), stored under `${key}Kg` / `${key}Lb`. */
export function weightFields(key: string, o: MeasureOptions): FieldDef[] {
  return measureFields(o, `${key}Kg`, "kg", `${key}Lb`, "lb");
}

/** A body measurement in cm (metric) or inches (imperial), stored under `${key}Cm` / `${key}In`. */
export function lengthFields(key: string, o: MeasureOptions): FieldDef[] {
  return measureFields(o, `${key}Cm`, "cm", `${key}In`, "in");
}

/** Height in cm (metric) or feet + inches (imperial). */
export function heightFields(o: { showIf?: (v: Values) => boolean; defaultCm?: number; defaultFt?: number; defaultIn?: number } = {}): FieldDef[] {
  const extra = o.showIf ?? (() => true);
  return [
    { type: "number", key: "heightCm", label: "Height", default: o.defaultCm ?? 170, min: 50, max: 272, step: 0.5, suffix: "cm", showIf: (v) => isMetric(v) && extra(v) },
    { type: "number", key: "heightFt", label: "Height (feet)", default: o.defaultFt ?? 5, min: 1, max: 8, suffix: "ft", showIf: (v) => isImperial(v) && extra(v) },
    { type: "number", key: "heightIn", label: "Height (inches)", default: o.defaultIn ?? 7, min: 0, max: 11.9, step: 0.5, suffix: "in", optional: true, showIf: (v) => isImperial(v) && extra(v) },
  ];
}

export const sexField: FieldDef = {
  type: "segmented",
  key: "sex",
  label: "Gender",
  default: "male",
  options: [
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
  ],
};

/** The gender switch with an extra visibility rule. */
export function sexFieldWhen(showIf: (v: Values) => boolean): FieldDef {
  return { ...(sexField as Extract<FieldDef, { type: "segmented" }>), showIf };
}

export const readSex = (v: Values): Sex => (str(v, "sex", "male") === "female" ? "female" : "male");

export function ageField(o: { label?: string; default?: number | null; min?: number; max?: number; optional?: boolean; hint?: string; showIf?: (v: Values) => boolean } = {}): FieldDef {
  return {
    type: "number",
    key: "age",
    label: o.label ?? "Age",
    default: o.default === undefined ? 30 : o.default,
    min: o.min ?? 15,
    max: o.max ?? 100,
    suffix: "years",
    optional: o.optional,
    hint: o.hint,
    showIf: o.showIf,
  };
}

export function activityField(o: { key?: string; label?: string; default?: ActivityId; showIf?: (v: Values) => boolean } = {}): FieldDef {
  return {
    type: "select",
    key: o.key ?? "activity",
    label: o.label ?? "Activity level",
    default: o.default ?? "light",
    width: "full",
    showIf: o.showIf,
    options: ACTIVITY_LEVELS.map((a) => ({ value: a.id, label: `${a.label} — ${a.hint}` })),
  };
}

/** Weight in kilograms from the unit-aware fields, or null when empty or not a positive number. */
export function readWeightKg(v: Values, key = "weight"): number | null {
  const imperial = isImperial(v);
  const x = numOrNull(v, imperial ? `${key}Lb` : `${key}Kg`);
  if (x === null || x <= 0) return null;
  return imperial ? lbToKg(x) : x;
}

/** A body measurement in centimeters, or null when empty or not a positive number. */
export function readLengthCm(v: Values, key: string): number | null {
  const imperial = isImperial(v);
  const x = numOrNull(v, imperial ? `${key}In` : `${key}Cm`);
  if (x === null || x <= 0) return null;
  return imperial ? inToCm(x) : x;
}

/** Height in centimeters from cm or feet + inches, or null when missing. */
export function readHeightCm(v: Values): number | null {
  if (!isImperial(v)) {
    const cm = numOrNull(v, "heightCm");
    return cm !== null && cm > 0 ? cm : null;
  }
  const ft = numOrNull(v, "heightFt");
  if (ft === null) return null;
  const cm = ftInToCm(ft, numOrNull(v, "heightIn") ?? 0);
  return cm > 0 ? cm : null;
}
