"use client";

import { useId } from "react";
import {
  ColorField,
  Field,
  Input,
  NumberInput,
  Segmented,
  Select,
  Slider,
  Switch,
  Textarea,
} from "@/components/ui";
import { cn } from "@/lib/cn";

/** Form values keyed by field key. Number fields hold number | null. */
export type Values = Record<string, unknown>;

interface Base {
  key: string;
  label: string;
  hint?: string;
  /** "full" spans both columns in a two-column form. */
  width?: "full" | "half";
  /** Hide the field unless this returns true. */
  showIf?: (values: Values) => boolean;
}

export type FieldDef =
  | (Base & {
      type: "number";
      default?: number | null;
      min?: number;
      max?: number;
      step?: number;
      prefix?: string;
      suffix?: string;
      placeholder?: string;
      /** Allow empty; compute receives null. */
      optional?: boolean;
      /** Unit picker next to the number; the chosen unit is stored at `${key}Unit`. */
      units?: { value: string; label: string }[];
      defaultUnit?: string;
    })
  | (Base & { type: "select"; options: { value: string; label: string }[]; default?: string })
  | (Base & { type: "segmented"; options: { value: string; label: string }[]; default?: string })
  | (Base & { type: "text"; default?: string; placeholder?: string; maxLength?: number; optional?: boolean })
  | (Base & { type: "textarea"; default?: string; placeholder?: string; rows?: number; mono?: boolean; optional?: boolean })
  /** `default: "today"` fills in the visitor's local date after load. */
  | (Base & { type: "date"; default?: string; optional?: boolean; min?: string; max?: string })
  | (Base & { type: "time"; default?: string; optional?: boolean })
  | (Base & { type: "toggle"; default?: boolean })
  | (Base & { type: "slider"; default?: number; min: number; max: number; step?: number; suffix?: string })
  | (Base & { type: "color"; default?: string })
  | { type: "heading"; key: string; label: string; hint?: string; showIf?: (values: Values) => boolean };

export function defaultValues(fields: FieldDef[]): Values {
  const v: Values = {};
  for (const f of fields) {
    switch (f.type) {
      case "heading":
        break;
      case "number":
        v[f.key] = f.default ?? null;
        if (f.units?.length) v[`${f.key}Unit`] = f.defaultUnit ?? f.units[0].value;
        break;
      case "select":
      case "segmented":
        v[f.key] = f.default ?? f.options[0]?.value ?? "";
        break;
      case "date":
        v[f.key] = f.default === "today" ? "" : f.default ?? "";
        break;
      case "toggle":
        v[f.key] = f.default ?? false;
        break;
      case "slider":
        v[f.key] = f.default ?? f.min;
        break;
      case "color":
        v[f.key] = f.default ?? "#000000";
        break;
      default:
        v[f.key] = f.default ?? "";
    }
  }
  return v;
}

/** Local date as yyyy-mm-dd. Call from effects/handlers, not during render. */
export function todayISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Fill empty date fields whose default is "today". */
export function fillToday(fields: FieldDef[], values: Values): Values {
  let changed = false;
  const next = { ...values };
  for (const f of fields) {
    if (f.type === "date" && f.default === "today" && !next[f.key]) {
      next[f.key] = todayISO();
      changed = true;
    }
  }
  return changed ? next : values;
}

/** Label of the first visible required field that is empty, or null when the form is complete. */
export function firstMissing(fields: FieldDef[], values: Values): string | null {
  for (const f of fields) {
    if (f.type === "heading" || (f.showIf && !f.showIf(values))) continue;
    const val = values[f.key];
    if (f.type === "number" && !f.optional && (val === null || val === undefined || Number.isNaN(val))) return f.label;
    if ((f.type === "text" || f.type === "textarea" || f.type === "date" || f.type === "time") && !f.optional && !String(val ?? "").trim()) return f.label;
  }
  return null;
}

function FieldControl({ field, values, onChange }: { field: Exclude<FieldDef, { type: "heading" }>; values: Values; onChange: (key: string, value: unknown) => void }) {
  const id = useId();
  const f = field;
  const val = values[f.key];
  let control: React.ReactNode;
  switch (f.type) {
    case "number":
      control = (
        <div className="flex gap-2">
          <NumberInput
            id={id}
            className="flex-1"
            value={typeof val === "number" ? val : null}
            onChange={(n) => onChange(f.key, n)}
            min={f.min}
            max={f.max}
            step={f.step}
            prefix={f.prefix}
            suffix={f.suffix}
            placeholder={f.placeholder}
          />
          {f.units && (
            <Select
              aria-label={`${f.label} unit`}
              className="w-auto max-w-[45%]"
              value={String(values[`${f.key}Unit`] ?? f.units[0].value)}
              onChange={(u) => onChange(`${f.key}Unit`, u)}
              options={f.units}
            />
          )}
        </div>
      );
      break;
    case "select":
      control = <Select id={id} value={String(val ?? "")} onChange={(x) => onChange(f.key, x)} options={f.options} />;
      break;
    case "segmented":
      control = <Segmented aria-label={f.label} value={String(val ?? "")} onChange={(x) => onChange(f.key, x)} options={f.options} />;
      break;
    case "text":
      control = <Input id={id} value={String(val ?? "")} maxLength={f.maxLength} placeholder={f.placeholder} onChange={(e) => onChange(f.key, e.target.value)} />;
      break;
    case "textarea":
      control = <Textarea id={id} rows={f.rows ?? 5} mono={f.mono} value={String(val ?? "")} placeholder={f.placeholder} onChange={(e) => onChange(f.key, e.target.value)} />;
      break;
    case "date":
      control = <Input id={id} type="date" min={f.min} max={f.max} value={String(val ?? "")} onChange={(e) => onChange(f.key, e.target.value)} />;
      break;
    case "time":
      control = <Input id={id} type="time" value={String(val ?? "")} onChange={(e) => onChange(f.key, e.target.value)} />;
      break;
    case "toggle":
      return (
        <div className={cn(f.width === "full" && "sm:col-span-2")}>
          <Switch id={id} checked={Boolean(val)} onChange={(c) => onChange(f.key, c)} label={f.label} description={f.hint} />
        </div>
      );
    case "slider":
      control = (
        <Slider
          id={id}
          aria-label={f.label}
          value={typeof val === "number" ? val : f.min}
          onChange={(n) => onChange(f.key, n)}
          min={f.min}
          max={f.max}
          step={f.step}
          format={(n) => `${n}${f.suffix ?? ""}`}
        />
      );
      break;
    case "color":
      control = <ColorField id={id} value={String(val ?? "#000000")} onChange={(c) => onChange(f.key, c)} />;
      break;
  }
  return (
    <Field label={f.label} htmlFor={id} hint={f.hint} className={cn(f.width === "full" && "sm:col-span-2")}>
      {control}
    </Field>
  );
}

export interface FieldsFormProps {
  fields: FieldDef[];
  values: Values;
  onChange: (key: string, value: unknown) => void;
  columns?: 1 | 2;
  className?: string;
}

/** Renders a list of FieldDefs as a responsive form. */
export function FieldsForm({ fields, values, onChange, columns = 2, className }: FieldsFormProps) {
  return (
    <div className={cn("grid grid-cols-1 gap-4", columns === 2 && "sm:grid-cols-2", className)}>
      {fields.map((f) => {
        if (f.showIf && !f.showIf(values)) return null;
        if (f.type === "heading") {
          return (
            <div key={f.key} className={cn("pt-1", columns === 2 && "sm:col-span-2")}>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{f.label}</p>
              {f.hint && <p className="mt-0.5 text-xs text-zinc-500">{f.hint}</p>}
            </div>
          );
        }
        return <FieldControl key={f.key} field={f} values={values} onChange={onChange} />;
      })}
    </div>
  );
}

/** Typed readers for Values. */
export const num = (v: Values, key: string, fallback = 0): number => {
  const x = v[key];
  return typeof x === "number" && Number.isFinite(x) ? x : fallback;
};
export const numOrNull = (v: Values, key: string): number | null => {
  const x = v[key];
  return typeof x === "number" && Number.isFinite(x) ? x : null;
};
export const str = (v: Values, key: string, fallback = ""): string => (typeof v[key] === "string" ? (v[key] as string) : fallback);
export const bool = (v: Values, key: string): boolean => Boolean(v[key]);
