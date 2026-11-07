import { test } from "node:test";
import assert from "node:assert/strict";
import { bmi, classify, computeBmi, displayBmi, rangeLabel, SCALES } from "./logic";
import { KG_PER_POUND, readBody } from "@/features/calculator/_shared/calculator-p0-1/body";

test("BMI = kg / m^2", () => {
  // 70 / 1.75^2 = 70 / 3.0625 = 22.857142857...
  assert.ok(Math.abs(bmi(70, 175) - 22.857142857142858) < 1e-12);
  assert.equal(bmi(81, 180), 25); // 81 / 3.24
  assert.equal(bmi(64, 160), 25); // 64 / 2.56
  assert.ok(Math.abs(bmi(50, 175) - 16.326530612244898) < 1e-12);
});

test("US units give the same BMI as the CDC pounds-and-inches formula", () => {
  // CDC example: 150 lb at 65 in. BMI = 150 / 65^2 x 703 = 24.96 (the CDC rounds the 703 factor)
  const m = readBody({ system: "us", heightCm: null, heightFt: 5, heightIn: 5, weightKg: null, weightLb: 150 }, { minHeightCm: 50, maxHeightCm: 275, minWeightKg: 2, maxWeightKg: 650 });
  const exact = bmi(m.weightKg, m.heightCm);
  assert.ok(Math.abs(exact - (150 / 65 ** 2) * 703) < 0.005, String(exact));
  assert.equal(exact.toFixed(2), "24.96");
  // 703 is 0.45359237 / 0.0254^2 rounded
  assert.ok(Math.abs(KG_PER_POUND / 0.0254 ** 2 - 703.0696) < 0.0001);
});

test("WHO categories use inclusive lower and exclusive upper limits", () => {
  const who = (v: number) => classify(v, "who").label;
  assert.equal(who(15.99), "Severe thinness");
  assert.equal(who(16), "Moderate thinness");
  assert.equal(who(16.99), "Moderate thinness");
  assert.equal(who(17), "Mild thinness");
  assert.equal(who(18.49), "Mild thinness");
  assert.equal(who(18.5), "Normal weight");
  assert.equal(who(24.99), "Normal weight");
  assert.equal(who(25), "Overweight (pre-obese)");
  assert.equal(who(29.99), "Overweight (pre-obese)");
  assert.equal(who(30), "Obese class I");
  assert.equal(who(35), "Obese class II");
  assert.equal(who(39.9), "Obese class II");
  assert.equal(who(40), "Obese class III");
  assert.equal(who(70), "Obese class III");
});

test("Asia-Pacific categories", () => {
  const asia = (v: number) => classify(v, "asia").label;
  assert.equal(asia(18.4), "Underweight");
  assert.equal(asia(18.5), "Normal weight");
  assert.equal(asia(22.9), "Normal weight");
  assert.equal(asia(23), "Overweight (at risk)");
  assert.equal(asia(24.9), "Overweight (at risk)");
  assert.equal(asia(25), "Obese class I");
  assert.equal(asia(29.9), "Obese class I");
  assert.equal(asia(30), "Obese class II");
});

test("displayed BMI never contradicts the category", () => {
  assert.equal(displayBmi(22.857142, "who"), "22.9");
  assert.equal(displayBmi(25, "who"), "25.0");
  // 24.96 would round to 25.0 ("overweight") but is "normal": show two decimals
  assert.equal(displayBmi(24.9612, "who"), "24.96");
  assert.equal(classify(24.9612, "who").label, "Normal weight");
  // 18.46 rounds to 18.5 ("normal") but is "mild thinness"
  assert.equal(displayBmi(18.46, "who"), "18.46");
  // 22.96 on the Asia-Pacific scale is "normal" but would round to 23.0 ("overweight")
  assert.equal(displayBmi(22.96, "asia"), "22.96");
  assert.equal(displayBmi(22.96, "who"), "23.0"); // on the WHO scale both are "normal"
});

test("range labels", () => {
  const who = SCALES.who.bands.map(rangeLabel);
  assert.deepEqual(who, ["under 16", "16.0–16.9", "17.0–18.4", "18.5–24.9", "25.0–29.9", "30.0–34.9", "35.0–39.9", "40 or more"]);
  assert.deepEqual(SCALES.asia.bands.map(rangeLabel), ["under 18.5", "18.5–22.9", "23.0–24.9", "25.0–29.9", "30 or more"]);
});

test("healthy weight range and the change needed", () => {
  // At 175 cm (h^2 = 3.0625): 18.5 x 3.0625 = 56.65625 kg and 24.9 x 3.0625 = 76.25625 kg
  const normal = computeBmi({ heightCm: 175, weightKg: 70 }, "who");
  assert.equal(normal.band.label, "Normal weight");
  assert.equal(normal.text, "22.9");
  assert.ok(Math.abs(normal.healthyKg.min - 56.65625) < 1e-9);
  assert.ok(Math.abs(normal.healthyKg.max - 76.25625) < 1e-9);
  assert.equal(normal.changeKg, 0);

  const heavy = computeBmi({ heightCm: 175, weightKg: 90 }, "who");
  assert.equal(heavy.band.label, "Overweight (pre-obese)");
  assert.ok(Math.abs(heavy.changeKg - (76.25625 - 90)) < 1e-9); // lose 13.74 kg

  const light = computeBmi({ heightCm: 175, weightKg: 50 }, "who");
  assert.equal(light.band.label, "Moderate thinness");
  assert.ok(Math.abs(light.changeKg - (56.65625 - 50)) < 1e-9); // gain 6.66 kg

  // Asia-Pacific: the healthy upper limit is 22.9 (70.13125 kg at 175 cm), so 75 kg is above it
  const asia = computeBmi({ heightCm: 175, weightKg: 75 }, "asia");
  assert.equal(asia.band.label, "Overweight (at risk)"); // BMI 24.49 is in the 23 to 24.9 band
  assert.ok(Math.abs(asia.healthyKg.max - 70.13125) < 1e-9);
  assert.ok(asia.changeKg < 0);
});

test("band weights for a height", () => {
  const r = computeBmi({ heightCm: 180, weightKg: 75 }, "who"); // h^2 = 3.24
  const normal = r.bands.find((b) => b.band.label === "Normal weight");
  assert.ok(normal);
  assert.equal(normal?.kind, "between");
  assert.ok(Math.abs((normal?.lowKg ?? 0) - 59.94) < 1e-9); // 18.5 x 3.24
  assert.ok(Math.abs((normal?.highKg ?? 0) - 80.676) < 1e-9); // 24.9 x 3.24
  assert.equal(r.bands[0].kind, "below");
  assert.equal(r.bands[0].lowKg, null);
  assert.ok(Math.abs((r.bands[0].highKg ?? 0) - 51.84) < 1e-9); // under 16 x 3.24
  const last = r.bands[r.bands.length - 1];
  assert.equal(last.kind, "above");
  assert.equal(last.highKg, null);
  assert.ok(Math.abs((last.lowKg ?? 0) - 129.6) < 1e-9); // 40 x 3.24
});
