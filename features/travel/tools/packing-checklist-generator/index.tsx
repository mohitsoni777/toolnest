"use client";

import { Card } from "@/components/ui";
import { ChecklistTool, FieldsForm, bool, defaultValues, num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { buildPackingList, type Climate, type TripType } from "./logic";

const fields: FieldDef[] = [
  {
    type: "select",
    key: "trip",
    label: "Trip type",
    default: "city",
    options: [
      { value: "city", label: "City break" },
      { value: "beach", label: "Beach holiday" },
      { value: "business", label: "Business trip" },
      { value: "hiking", label: "Hiking / trekking" },
      { value: "winter", label: "Winter / snow" },
      { value: "road", label: "Road trip" },
    ],
  },
  { type: "number", key: "days", label: "Number of days", default: 5, min: 1, max: 60, suffix: "days" },
  {
    type: "segmented",
    key: "climate",
    label: "Weather",
    default: "mild",
    width: "full",
    options: [
      { value: "hot", label: "Hot" },
      { value: "mild", label: "Mild" },
      { value: "cold", label: "Cold" },
      { value: "rainy", label: "Rainy" },
    ],
  },
  { type: "toggle", key: "international", label: "International trip", default: false },
  { type: "toggle", key: "laundry", label: "Laundry available", default: false },
  { type: "toggle", key: "kids", label: "Traveling with kids", default: false },
  { type: "toggle", key: "workLaptop", label: "Bringing a work laptop", default: false },
];

const DEFAULTS = defaultValues(fields);

export default function PackingChecklistGenerator() {
  const [values, setValues] = useLocalStorageState<Values>("packing-checklist:settings", DEFAULTS);
  const v = { ...DEFAULTS, ...values };
  // Cheap to rebuild on every render, so no memoization needed.
  const groups = buildPackingList({
    trip: str(v, "trip", "city") as TripType,
    days: num(v, "days", 5) || 1,
    climate: str(v, "climate", "mild") as Climate,
    international: bool(v, "international"),
    laundry: bool(v, "laundry"),
    kids: bool(v, "kids"),
    workLaptop: bool(v, "workLaptop"),
  });
  const listKey = `packing-${str(v, "trip")}-${str(v, "climate")}`;

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <FieldsForm fields={fields} values={v} onChange={(k, val) => setValues((p) => ({ ...DEFAULTS, ...p, [k]: val }))} />
      </Card>
      <ChecklistTool key={listKey} storageKey={listKey} groups={groups} title="Packing checklist" />
    </div>
  );
}
