"use client";

import { CalculatorTool, numOrNull, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency } from "@/lib/format";
import { CROPS, populationPerHa } from "../../_shared/agriculture-p0-1/crops";
import {
  areaFields,
  cropIdOf,
  cropSelectField,
  perCropFields,
  readArea,
  readPerCrop,
  selectedCrop,
  type PerCropNumber,
} from "../../_shared/agriculture-p0-1/fields";
import { fmt, fmtSmart } from "../../_shared/agriculture-p0-1/format";
import { areaUnit, sqmPerUnit } from "../../_shared/agriculture-p0-1/units";
import { expectedStand, formatMass, populationFromSpacing, seedByPopulation, seedByRate, seedCount, seedsPerHill } from "./logic";

const SEEDABLE = CROPS.filter((c) => c.seedable);

const methodIs = (m: string) => (v: Values) => str(v, "method", "rate") === m;
const notRate = (v: Values) => str(v, "method", "rate") !== "rate";

const specs: PerCropNumber[] = [
  {
    key: "seedRate",
    label: "Recommended seed rate",
    suffix: "kg/ha",
    min: 0,
    get: (c) => c.seedRate,
    custom: 50,
    hint: "Typical rate for the crop; replace it with your state's recommendation if it differs.",
    showIf: methodIs("rate"),
  },
  {
    key: "population",
    label: "Target plant population",
    suffix: "plants/ha",
    get: (c) => {
      const p = populationPerHa(c);
      return p === null ? null : Math.round(p);
    },
    custom: 100_000,
    showIf: methodIs("population"),
  },
  { key: "row", label: "Row spacing", suffix: "cm", get: (c) => c.spacing?.row ?? null, custom: 30, showIf: methodIs("spacing") },
  { key: "plant", label: "Plant spacing in the row", suffix: "cm", get: (c) => c.spacing?.plant ?? null, custom: 10, showIf: methodIs("spacing") },
  {
    key: "perHill",
    label: "Plants kept per hill",
    get: (c) => (c.spacing ? c.perHill : null),
    custom: 1,
    showIf: methodIs("spacing"),
    hint: "Seedlings per hill for transplanted rice; 1 for most crops.",
  },
  { key: "tsw", label: "Weight of 1,000 seeds", suffix: "g", get: (c) => c.tsw, custom: 100, showIf: notRate, hint: "Printed on the seed tag. Larger seed means more kilograms per hectare." },
  { key: "germ", label: "Germination of your seed", suffix: "%", min: 1, max: 100, get: (c) => c.germination, custom: 85, hint: "From the seed tag or a germination test." },
  { key: "purity", label: "Purity of your seed", suffix: "%", min: 1, max: 100, get: (c) => c.purity, custom: 98, hint: "Pure seed by weight, from the tag." },
  {
    key: "est",
    label: "Field establishment",
    suffix: "%",
    min: 1,
    max: 100,
    get: (c) => c.establishment,
    custom: 90,
    showIf: notRate,
    hint: "Share of germinated seeds that become plants. Lower for nursery crops where weak seedlings are discarded.",
  },
];

const fields: FieldDef[] = [
  ...areaFields({ label: "Area to sow", default: 1, defaultUnit: "acre" }),
  cropSelectField({ default: "wheat", filter: (c) => c.seedable, width: "full" }),
  {
    type: "segmented",
    key: "method",
    label: "Work it out from",
    default: "rate",
    width: "full",
    options: [
      { value: "rate", label: "Recommended rate" },
      { value: "population", label: "Plant population" },
      { value: "spacing", label: "Row & plant spacing" },
    ],
  },
  ...perCropFields(specs, { crops: SEEDABLE }),
  {
    type: "number",
    key: "extra",
    label: "Extra for wastage and re-sowing",
    default: 5,
    min: 0,
    max: 100,
    suffix: "%",
    optional: true,
    hint: "A small reserve for spillage, thin patches and gap filling.",
  },
  {
    type: "number",
    key: "pack",
    label: "Seed pack or bag size",
    default: null,
    min: 0,
    optional: true,
    units: [
      { value: "kg", label: "kg" },
      { value: "g", label: "g" },
    ],
    defaultUnit: "kg",
    hint: "Optional. Shows how many packs to buy.",
  },
  { type: "number", key: "price", label: "Seed price per kg", default: null, min: 0, optional: true, hint: "Optional. Shows the cost in the currency selected above." },
];

const METHOD_LABEL: Record<string, string> = {
  rate: "Recommended rate",
  population: "Plant population",
  spacing: "Row and plant spacing",
};

function compute(v: Values & { currency: string }): CalcResult {
  const area = readArea(v, "area", "area to sow");
  if (!area.ok) return { error: area.error };
  const crop = selectedCrop(v);
  const cid = cropIdOf(v);
  const method = str(v, "method", "rate");
  const g = (base: string) => readPerCrop(v, base, cid);
  const germ = g("germ");
  const purity = g("purity");
  if (germ === null || purity === null) return { error: "Enter the germination and purity of your seed (see the seed tag or a test report)." };
  const extra = numOrNull(v, "extra") ?? 0;
  if (extra < 0 || extra > 100) return { error: "The extra allowance must be between 0% and 100%." };

  const name = crop ? crop.name : "the crop";
  const steps: string[] = [];
  const notes: string[] = [];
  let warning: string | undefined;

  /** Seed per hectare for each method, used for the main answer and the comparison. */
  const byMethod: Record<string, { kgHa: number; label: string } | null> = { rate: null, population: null, spacing: null };
  const quiet = <T,>(fn: () => T): T | null => {
    try {
      return fn();
    } catch {
      return null;
    }
  };

  const rec = g("seedRate");
  const refGerm = crop ? crop.germination : 85;
  const refPurity = crop ? crop.purity : 98;
  if (rec !== null && rec > 0) {
    const r = quiet(() => seedByRate(rec, refGerm, refPurity, germ, purity, extra));
    if (r) byMethod.rate = { kgHa: r.kgHa, label: METHOD_LABEL.rate };
  }
  const pop = g("population");
  const tsw = g("tsw");
  const est = g("est");
  if (pop !== null && tsw !== null && est !== null) {
    const r = quiet(() => seedByPopulation(pop, tsw, germ, purity, est, extra));
    if (r) byMethod.population = { kgHa: r.kgHa, label: METHOD_LABEL.population };
  }
  const row = g("row");
  const plant = g("plant");
  const perHill = g("perHill");
  let spacingPop: number | null = null;
  if (row !== null && plant !== null && perHill !== null && tsw !== null && est !== null) {
    const sp = quiet(() => populationFromSpacing(row, plant, perHill));
    if (sp) {
      spacingPop = sp.plantsPerHa;
      const r = quiet(() => seedByPopulation(sp.plantsPerHa, tsw, germ, purity, est, extra));
      if (r) byMethod.spacing = { kgHa: r.kgHa, label: METHOD_LABEL.spacing };
    }
  }

  const chosen = byMethod[method];
  let kgHa: number;
  let standPlants: number | null = null;
  let hillSeeds: number | null = null;

  if (method === "rate") {
    if (rec === null || !(rec > 0)) return { error: "Enter the recommended seed rate." };
    const r = seedByRate(rec, refGerm, refPurity, germ, purity, extra);
    kgHa = r.kgHa;
    steps.push(`Recommended rate = ${fmt(rec, 2)} kg/ha, which assumes about ${fmt(refGerm, 0)}% germination and ${fmt(refPurity, 0)}% purity`);
    steps.push(`Your seed: ${fmt(germ, 0)}% germination and ${fmt(purity, 0)}% purity, so the quality factor is (${fmt(refGerm, 0)} × ${fmt(refPurity, 0)}) ÷ (${fmt(germ, 0)} × ${fmt(purity, 0)}) = ${fmt(r.qualityFactor, 3)}`);
    steps.push(`Seed per hectare = ${fmt(rec, 2)} × ${fmt(r.qualityFactor, 3)}${extra > 0 ? ` × ${fmt(1 + extra / 100, 2)} (extra)` : ""} = ${fmt(kgHa, 2)} kg`);
    if (Math.abs(r.qualityFactor - 1) > 0.02) {
      notes.push(`Your seed is ${r.qualityFactor > 1 ? "poorer" : "better"} than the recommendation assumes, so the rate was ${r.qualityFactor > 1 ? "raised" : "lowered"} by ${fmt(Math.abs(r.qualityFactor - 1) * 100, 0)}%.`);
    }
    if (tsw !== null && est !== null) standPlants = expectedStand(kgHa / (1 + extra / 100), tsw, germ, purity, est);
  } else {
    let target: number;
    if (method === "population") {
      if (pop === null) {
        return { error: crop && !crop.spacing ? `${crop.name} is broadcast-sown, so work it out from the recommended rate instead.` : "Enter the target plant population." };
      }
      target = pop;
    } else {
      if (row === null || plant === null || perHill === null) {
        return { error: crop && !crop.spacing ? `${crop.name} is broadcast-sown, so work it out from the recommended rate instead.` : "Enter the row spacing, plant spacing and plants per hill." };
      }
      const sp = populationFromSpacing(row, plant, perHill);
      target = sp.plantsPerHa;
      steps.push(`Hills per hectare = 10,000 m² ÷ (${fmt(row, 1)} cm × ${fmt(plant, 1)} cm) = ${fmt(sp.hillsPerHa, 0)}; plants = ${fmt(sp.hillsPerHa, 0)} × ${fmt(perHill, 0)} = ${fmt(target, 0)}`);
      hillSeeds = seedsPerHill(perHill, germ, est ?? 90);
    }
    if (tsw === null || est === null) return { error: "Enter the weight of 1,000 seeds and the field establishment." };
    const r = seedByPopulation(target, tsw, germ, purity, est, extra);
    kgHa = r.kgHa;
    standPlants = target;
    steps.push(`Seeds to sow per hectare = ${fmt(target, 0)} ÷ (${fmt(germ, 0)}% × ${fmt(est, 0)}%) = ${fmt(r.seedsPerHa, 0)}`);
    steps.push(`Pure seed = ${fmt(r.seedsPerHa, 0)} × ${fmt(tsw, 1)} g ÷ 1,000 ÷ 1,000 = ${fmt(r.pureKgHa, 3)} kg; seed lot = ÷ ${fmt(purity, 0)}% purity${extra > 0 ? ` × ${fmt(1 + extra / 100, 2)} (extra)` : ""} = ${fmt(kgHa, 3)} kg per hectare`);
  }

  if (germ < 60) warning = `Germination of ${fmt(germ, 0)}% is low. Seed this weak often gives a patchy stand; a fresh lot or a germination test before sowing is usually worth it.`;
  if (crop?.note) notes.push(crop.note);

  const totalKg = kgHa * area.ha;
  const total = formatMass(totalKg);
  const perAcre = formatMass(kgHa * (area.ha / area.acres));
  const perHa = formatMass(kgHa);
  const money = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });

  const outputs: CalcOutput[] = [
    {
      label: `Seed required for ${name.toLowerCase()}`,
      value: fmtSmart(total.value),
      unit: total.unit,
      format: "text",
      highlight: true,
      hint: `${fmt(area.ha, 3)} ha (${fmt(area.acres, 3)} acre)`,
    },
    { label: "Per hectare", value: fmtSmart(perHa.value), unit: perHa.unit, format: "text" },
    { label: "Per acre", value: fmtSmart(perAcre.value), unit: perAcre.unit, format: "text" },
  ];
  if (area.unit !== "ha" && area.unit !== "acre") {
    const perUnit = formatMass(kgHa * (sqmPerUnit(area.unit, area.ctx) / 10_000));
    outputs.push({ label: `Per ${areaUnit(area.unit).symbol}`, value: fmtSmart(perUnit.value), unit: perUnit.unit, format: "text" });
  }
  if (hillSeeds !== null) outputs.push({ label: "Seeds to drop per hill", value: fmt(hillSeeds, 0), format: "text", hint: `to keep ${fmt(perHill ?? 1, 0)} plant${(perHill ?? 1) === 1 ? "" : "s"} per hill` });
  if (standPlants !== null) {
    outputs.push({
      label: "Expected plant stand",
      value: fmt(standPlants / 10_000, 1),
      unit: "plants/m²",
      format: "text",
      hint: `${fmt(standPlants, 0)} per hectare, ${fmt(standPlants * (area.ha / area.acres), 0)} per acre`,
    });
  }
  if (tsw !== null && tsw > 0) {
    outputs.push({ label: "Approximate number of seeds", value: fmt(seedCount((totalKg * purity) / 100, tsw), 0), format: "text", hint: "Counted from the seed weight" });
  }
  const packRaw = numOrNull(v, "pack");
  if (packRaw !== null && packRaw > 0) {
    const packKg = str(v, "packUnit", "kg") === "g" ? packRaw / 1000 : packRaw;
    outputs.push({ label: "Packs to buy", value: fmt(Math.ceil(totalKg / packKg - 1e-9), 0), unit: `× ${fmt(packRaw, 2)} ${str(v, "packUnit", "kg")}`, format: "text" });
  }
  const price = numOrNull(v, "price");
  if (price !== null && price > 0) outputs.push({ label: "Seed cost", value: money(totalKg * price), format: "text", hint: `at ${money(price)} per kg` });

  const rows = Object.entries(byMethod)
    .filter((e): e is [string, { kgHa: number; label: string }] => e[1] !== null)
    .map(([key, m]) => [`${m.label}${key === method ? " (used)" : ""}`, fmtSmart(m.kgHa), fmtSmart(m.kgHa * area.ha)]);
  const bars = Object.values(byMethod)
    .filter((m): m is { kgHa: number; label: string } => m !== null)
    .map((m) => ({ label: m.label, value: m.kgHa }));
  if (!chosen && method !== "rate") notes.push("Check the spacing and population fields: they did not give a valid result.");
  if (rows.length > 1) {
    notes.push("The methods rarely agree exactly. Recommended rates already include a safety margin and sowing practices such as thinning, while the population methods give the minimum for your stand.");
  }
  if (spacingPop !== null && method === "rate" && pop !== null && Math.abs(spacingPop - pop) / pop > 0.1) {
    notes.push("The target population and the row and plant spacing describe different stands; the comparison table uses both as typed.");
  }

  return {
    outputs,
    warning,
    charts: bars.length > 1 ? [{ type: "bar", title: "Seed per hectare by method (kg)", format: "number", data: bars }] : undefined,
    table: rows.length > 0 ? { title: "Comparison of methods", columns: ["Method", "Seed per hectare (kg)", "For your area (kg)"], rows } : undefined,
    notes,
    steps,
  };
}

export default function SeedRateCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="seed-rate-calculator"
      resultsTitle="Seed required"
      formula={
        <>
          <p>
            Recommended rate: seed = rate × (reference germination × reference purity) ÷ (your germination × your purity) × (1 + extra%). Recommendations assume
            seed of average quality, so poorer seed needs more.
          </p>
          <p>
            Plant population: seeds per hectare = target plants ÷ (germination × field establishment). Pure seed in kg = seeds × (weight of 1,000 seeds in g) ÷
            1,000,000, and the seed lot = pure seed ÷ purity. With spacing, plants per hectare = 10,000 m² ÷ (row × plant spacing in m) × plants per hill.
          </p>
        </>
      }
    />
  );
}
