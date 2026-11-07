/** Helpers for testing CalculatorTool compute() functions. Not a test file itself. */
import assert from "node:assert/strict";
import { defaultValues, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";

/** Default form values for `fields`, with overrides applied. */
export function inputs(fields: FieldDef[], overrides: Record<string, unknown> = {}, currency = "USD"): Values & { currency: string } {
  return { ...defaultValues(fields), currency, ...overrides };
}

const BAD = /\b(NaN|Infinity|undefined|null)\b/;

function cleanText(text: string, where: string) {
  assert.ok(!BAD.test(text), `${where} contains NaN/Infinity/undefined: "${text}"`);
}

/** Fails when a result shows NaN, Infinity, undefined or breaks the CalculatorTool contract. */
export function assertClean(result: CalcResult, label = "result"): void {
  if (result.error) {
    cleanText(result.error, `${label} error`);
    return;
  }
  const outputs = result.outputs ?? [];
  if (outputs.length > 0) {
    assert.equal(outputs.filter((o) => o.highlight).length, 1, `${label}: exactly one output must be highlighted`);
  }
  for (const o of outputs) {
    if (typeof o.value === "number") assert.ok(Number.isFinite(o.value), `${label}: output "${o.label}" is ${o.value}`);
    else cleanText(o.value, `${label} output "${o.label}"`);
    if (o.hint) cleanText(o.hint, `${label} hint of "${o.label}"`);
  }
  for (const c of result.charts ?? []) {
    if (c.type === "line") {
      for (const s of c.series) {
        assert.equal(s.values.length, c.labels.length, `${label}: chart "${c.title}" series "${s.name}" has ${s.values.length} values for ${c.labels.length} labels`);
        s.values.forEach((x) => assert.ok(Number.isFinite(x), `${label}: chart "${c.title}" has ${x}`));
      }
    } else {
      c.data.forEach((d) => assert.ok(Number.isFinite(d.value), `${label}: chart "${c.title}" slice "${d.label}" is ${d.value}`));
    }
    if (c.type === "donut" && c.centerValue) cleanText(c.centerValue, `${label} donut centre`);
  }
  if (result.table) {
    for (const row of result.table.rows) {
      assert.equal(row.length, result.table.columns.length, `${label}: table row has ${row.length} cells for ${result.table.columns.length} columns`);
      for (const cell of row) {
        if (typeof cell === "number") assert.ok(Number.isFinite(cell), `${label}: table cell is ${cell}`);
        else cleanText(cell, `${label} table cell`);
      }
    }
  }
  for (const t of [...(result.notes ?? []), ...(result.steps ?? [])]) cleanText(t, `${label} note/step`);
  if (result.warning) cleanText(result.warning, `${label} warning`);
}

/** The highlighted output of a result. */
export function mainOutput(result: CalcResult) {
  const main = result.outputs?.find((o) => o.highlight);
  assert.ok(main, "result has no highlighted output");
  return main;
}

/** Numeric value of the output with this label. */
export function outputValue(result: CalcResult, label: string): number {
  const o = result.outputs?.find((x) => x.label === label);
  assert.ok(o, `no output labelled "${label}" (have: ${(result.outputs ?? []).map((x) => x.label).join(", ")})`);
  assert.equal(typeof o.value, "number", `output "${label}" is not a number`);
  return o.value as number;
}
