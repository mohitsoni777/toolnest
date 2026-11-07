"use client";

import { CalculatorTool, num, numOrNull, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { readLandContext, regionFields } from "../../_shared/agriculture-p0-1/fields";
import { fmt, fmtSmart } from "../../_shared/agriculture-p0-1/format";
import {
  AREA_UNIT_CHOICES,
  LENGTH_UNITS,
  SQM_PER_ACRE,
  SQM_PER_HECTARE,
  areaInAllUnits,
  areaUnit,
  describeRegion,
  isAreaUnit,
  lengthUnit,
  sqmPerUnit,
} from "../../_shared/agriculture-p0-1/units";
import {
  circle,
  parsePoints,
  polygon,
  polygonSelfIntersects,
  quadrilateral,
  rectangle,
  square,
  trapezoid,
  triangleBaseHeight,
  triangleSides,
  type ShapeArea,
} from "./logic";

const SAMPLE_POINTS = "0, 0\n120, 0\n135, 60\n80, 95\n10, 70";

const is = (shape: string) => (v: Values) => v.shape === shape;

const fields: FieldDef[] = [
  {
    type: "select",
    key: "shape",
    label: "Plot shape",
    default: "rectangle",
    width: "full",
    options: [
      { value: "rectangle", label: "Rectangle" },
      { value: "square", label: "Square" },
      { value: "triangle", label: "Triangle" },
      { value: "trapezoid", label: "Trapezoid (two parallel sides)" },
      { value: "quad", label: "Four-sided plot with one diagonal" },
      { value: "circle", label: "Circle (pivot or round plot)" },
      { value: "polygon", label: "Irregular plot (corner coordinates)" },
    ],
  },
  {
    type: "select",
    key: "lengthUnit",
    label: "Measurements are in",
    default: "m",
    width: "full",
    options: LENGTH_UNITS.map((u) => ({ value: u.id, label: u.label })),
  },
  { type: "number", key: "length", label: "Length", default: 120, min: 0, showIf: is("rectangle") },
  { type: "number", key: "width", label: "Width", default: 85, min: 0, showIf: is("rectangle") },
  { type: "number", key: "side", label: "Side", default: 90, min: 0, showIf: is("square") },
  {
    type: "segmented",
    key: "triMode",
    label: "Triangle given by",
    default: "bh",
    width: "full",
    options: [
      { value: "bh", label: "Base and height" },
      { value: "sides", label: "Three sides" },
    ],
    showIf: is("triangle"),
  },
  { type: "number", key: "base", label: "Base", default: 60, min: 0, showIf: (v) => v.shape === "triangle" && v.triMode !== "sides" },
  {
    type: "number",
    key: "height",
    label: "Height",
    default: 40,
    min: 0,
    hint: "Measured at right angles to the base.",
    showIf: (v) => v.shape === "triangle" && v.triMode !== "sides",
  },
  { type: "number", key: "sideA", label: "Side a", default: 60, min: 0, showIf: (v) => v.shape === "triangle" && v.triMode === "sides" },
  { type: "number", key: "sideB", label: "Side b", default: 80, min: 0, showIf: (v) => v.shape === "triangle" && v.triMode === "sides" },
  { type: "number", key: "sideC", label: "Side c", default: 100, min: 0, showIf: (v) => v.shape === "triangle" && v.triMode === "sides" },
  { type: "number", key: "parA", label: "First parallel side", default: 40, min: 0, showIf: is("trapezoid") },
  { type: "number", key: "parB", label: "Second parallel side", default: 60, min: 0, showIf: is("trapezoid") },
  {
    type: "number",
    key: "trapH",
    label: "Distance between the parallel sides",
    default: 30,
    min: 0,
    hint: "Measured at right angles to both sides.",
    width: "full",
    showIf: is("trapezoid"),
  },
  {
    type: "heading",
    key: "quadHead",
    label: "Walk around the plot A, B, C, D and measure each side, plus the diagonal from A to C",
    showIf: is("quad"),
  },
  { type: "number", key: "qAB", label: "Side AB", default: 100, min: 0, showIf: is("quad") },
  { type: "number", key: "qBC", label: "Side BC", default: 80, min: 0, showIf: is("quad") },
  { type: "number", key: "qCD", label: "Side CD", default: 90, min: 0, showIf: is("quad") },
  { type: "number", key: "qDA", label: "Side DA", default: 70, min: 0, showIf: is("quad") },
  { type: "number", key: "qAC", label: "Diagonal AC", default: 110, min: 0, width: "full", showIf: is("quad") },
  {
    type: "segmented",
    key: "circleBy",
    label: "Circle given by",
    default: "radius",
    width: "full",
    options: [
      { value: "radius", label: "Radius" },
      { value: "diameter", label: "Diameter" },
    ],
    showIf: is("circle"),
  },
  { type: "number", key: "circleValue", label: "Radius or diameter", default: 50, min: 0, width: "full", showIf: is("circle") },
  {
    type: "textarea",
    key: "points",
    label: "Corners as x, y, one per line",
    default: SAMPLE_POINTS,
    rows: 7,
    mono: true,
    width: "full",
    hint: "Walk around the plot in order. Measure each corner from one starting corner (x along one boundary, y at right angles) in the unit chosen above.",
    showIf: is("polygon"),
  },
  { type: "heading", key: "resultHead", label: "Result" },
  {
    type: "number",
    key: "bund",
    label: "Bunds, paths and channels",
    default: 0,
    min: 0,
    max: 60,
    suffix: "% of plot",
    optional: true,
    hint: "Optional. A few percent of a field is often lost to bunds and channels; subtract it to get the net cultivable area.",
    width: "full",
  },
  { type: "select", key: "outUnit", label: "Show the main result in", default: "acre", options: AREA_UNIT_CHOICES, width: "full" },
  ...regionFields(["outUnit"]),
];

function pos(v: Values, key: string, label: string): number {
  const x = num(v, key);
  if (!(x > 0)) throw new Error(`${label} must be greater than zero.`);
  return x;
}

function compute(v: Values & { currency: string }): CalcResult {
  const shape = str(v, "shape", "rectangle");
  const lu = lengthUnit(str(v, "lengthUnit", "m"));
  const outRaw = str(v, "outUnit", "acre");
  if (!isAreaUnit(outRaw)) return { error: "Choose a unit for the result." };
  const u = lu.symbol;
  const n = fmtSmart;

  let res: ShapeArea;
  const steps: string[] = [];
  const notes: string[] = [];
  let warning: string | undefined;

  switch (shape) {
    case "square": {
      const s = pos(v, "side", "The side");
      res = square(s);
      steps.push(`Area = side × side = ${n(s)} × ${n(s)} = ${n(res.area)} ${u}²`);
      break;
    }
    case "triangle": {
      if (str(v, "triMode", "bh") === "sides") {
        const a = pos(v, "sideA", "Side a");
        const b = pos(v, "sideB", "Side b");
        const c = pos(v, "sideC", "Side c");
        res = triangleSides(a, b, c);
        const s = (a + b + c) / 2;
        steps.push(`Half the perimeter s = (${n(a)} + ${n(b)} + ${n(c)}) ÷ 2 = ${n(s)} ${u}`);
        steps.push(`Area = √(s × (s − a) × (s − b) × (s − c)) = ${n(res.area)} ${u}²`);
      } else {
        const b = pos(v, "base", "The base");
        const h = pos(v, "height", "The height");
        res = triangleBaseHeight(b, h);
        steps.push(`Area = ½ × base × height = 0.5 × ${n(b)} × ${n(h)} = ${n(res.area)} ${u}²`);
        notes.push("A perimeter cannot be found from a base and height alone. Use the three-sides option if you need the boundary length.");
      }
      break;
    }
    case "trapezoid": {
      const a = pos(v, "parA", "The first parallel side");
      const b = pos(v, "parB", "The second parallel side");
      const h = pos(v, "trapH", "The distance between the parallel sides");
      res = trapezoid(a, b, h);
      steps.push(`Area = ½ × (a + b) × distance = 0.5 × (${n(a)} + ${n(b)}) × ${n(h)} = ${n(res.area)} ${u}²`);
      notes.push("A perimeter cannot be found because the two slanting sides were not measured.");
      break;
    }
    case "quad": {
      const ab = pos(v, "qAB", "Side AB");
      const bc = pos(v, "qBC", "Side BC");
      const cd = pos(v, "qCD", "Side CD");
      const da = pos(v, "qDA", "Side DA");
      const ac = pos(v, "qAC", "The diagonal");
      res = quadrilateral(ab, bc, cd, da, ac);
      const t1 = triangleSides(ab, bc, ac).area;
      const t2 = triangleSides(cd, da, ac).area;
      steps.push(`Triangle ABC (sides ${n(ab)}, ${n(bc)}, ${n(ac)}) has area ${n(t1)} ${u}² by Heron's formula`);
      steps.push(`Triangle ACD (sides ${n(cd)}, ${n(da)}, ${n(ac)}) has area ${n(t2)} ${u}²`);
      steps.push(`Total area = ${n(t1)} + ${n(t2)} = ${n(res.area)} ${u}²`);
      notes.push("The diagonal method assumes the plot is flat and the sides were measured along the ground in a straight line. For a bulging boundary, use the irregular option with more corners.");
      break;
    }
    case "circle": {
      const given = pos(v, "circleValue", "The radius or diameter");
      const r = str(v, "circleBy", "radius") === "diameter" ? given / 2 : given;
      res = circle(r);
      steps.push(`Area = π × r² = 3.14159 × ${n(r)}² = ${n(res.area)} ${u}²`);
      break;
    }
    case "polygon": {
      const parsed = parsePoints(str(v, "points"));
      if (parsed.error) return { error: parsed.error };
      res = polygon(parsed.points);
      steps.push(`Shoelace formula over ${parsed.points.length} corners: area = ½ × |Σ (xᵢ × yᵢ₊₁ − xᵢ₊₁ × yᵢ)| = ${n(res.area)} ${u}²`);
      if (polygonSelfIntersects(parsed.points)) {
        warning = "The outline crosses itself, so the figure is not a simple plot. Check the order of the corners; they should go around the boundary once.";
      }
      break;
    }
    default: {
      const l = pos(v, "length", "The length");
      const w = pos(v, "width", "The width");
      res = rectangle(l, w);
      steps.push(`Area = length × width = ${n(l)} × ${n(w)} = ${n(res.area)} ${u}²`);
    }
  }

  const factor = lu.meters * lu.meters;
  const sqm = res.area * factor;
  if (!Number.isFinite(sqm) || sqm <= 0) return { error: "These measurements do not enclose any area." };
  if (sqm > 1e9) return { error: "That is larger than 100,000 hectares. Check the unit of your measurements." };
  if (lu.id !== "m") steps.push(`Convert to square meters: ${n(res.area)} ${u}² × ${n(factor)} = ${n(sqm)} m²`);

  const bundPct = numOrNull(v, "bund") ?? 0;
  if (bundPct < 0 || bundPct >= 100) return { error: "Bunds and paths must be between 0% and 99% of the plot." };
  const netSqm = sqm * (1 - bundPct / 100);

  const ctx = readLandContext(v);
  const outSize = sqmPerUnit(outRaw, ctx);
  const outSymbol = areaUnit(outRaw).symbol;

  const outputs: CalcOutput[] = [
    {
      label: bundPct > 0 ? "Total plot area" : "Plot area",
      value: fmtSmart(sqm / outSize),
      unit: outSymbol,
      format: "text",
      highlight: true,
      hint: `${fmt(sqm, 1)} m²`,
    },
  ];
  if (outRaw !== "acre") outputs.push({ label: "In acres", value: fmtSmart(sqm / SQM_PER_ACRE), unit: "acre", format: "text" });
  if (outRaw !== "ha") outputs.push({ label: "In hectares", value: fmtSmart(sqm / SQM_PER_HECTARE), unit: "ha", format: "text" });
  if (bundPct > 0) {
    outputs.push({
      label: "Net cultivable area",
      value: fmtSmart(netSqm / outSize),
      unit: outSymbol,
      format: "text",
      hint: `after ${fmt(bundPct, 1)}% for bunds and paths`,
    });
  }
  if (res.perimeter !== null) {
    const perM = res.perimeter * lu.meters;
    outputs.push({ label: "Perimeter", value: `${fmt(perM, 1)} m`, format: "text", hint: `${fmt(perM / 0.3048, 0)} ft of boundary to fence` });
  }

  const all = areaInAllUnits(sqm, ctx);
  const table = {
    title: "Same area in every unit",
    columns: bundPct > 0 ? ["Unit", "Total area", "Net cultivable"] : ["Unit", "Area"],
    rows: all.map((a) =>
      bundPct > 0 ? [a.label, fmtSmart(a.value), fmtSmart(a.value * (1 - bundPct / 100))] : [a.label, fmtSmart(a.value)],
    ),
    maxHeight: 480,
  };

  if (["bigha", "biswa", "katha"].includes(outRaw) || all.some((a) => a.id === "bigha")) notes.push(describeRegion(ctx));
  if (bundPct > 0) notes.push("Use the net cultivable area when you plan seed, fertilizer and irrigation; use the total area for fencing and land records.");

  return {
    outputs,
    warning,
    charts:
      bundPct > 0
        ? [
            {
              type: "donut",
              title: "Cultivable area and bunds",
              format: "number",
              data: [
                { label: "Net cultivable", value: netSqm },
                { label: "Bunds and paths", value: sqm - netSqm },
              ],
              centerLabel: "Total",
              centerValue: `${fmtSmart(sqm / outSize)} ${outSymbol}`,
            },
          ]
        : undefined,
    table,
    notes,
    steps,
  };
}

export default function LandAreaCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="land-area-calculator"
      resultsTitle="Plot area"
      formula={
        <>
          <p>
            Rectangle: length × width. Square: side². Triangle: ½ × base × height, or Heron&apos;s formula √(s(s−a)(s−b)(s−c)) with s = (a+b+c)/2 when
            only the three sides are known. Trapezoid: ½ × (a+b) × distance between the parallel sides. Circle: π × r².
          </p>
          <p>
            A four-sided plot is split by the diagonal AC into triangles ABC and ACD, and their Heron areas are added. An irregular outline uses the
            shoelace formula, ½ × |Σ(xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)|, which is exact for straight edges.
          </p>
          <p>
            Areas are converted through square meters. Acre = 4,046.856 m², hectare = 10,000 m², guntha = 1/40 acre, cent = 1/100 acre, kanal = 1/8 acre,
            marla = 1/160 acre. Bigha, biswa and katha depend on the state, so they use the region you pick or the size you enter.
          </p>
        </>
      }
    />
  );
}
