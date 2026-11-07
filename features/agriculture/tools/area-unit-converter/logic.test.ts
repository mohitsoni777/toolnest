import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultLandContext } from "../../_shared/agriculture-p0-1/units";
import { bighaTable, conversionFactor } from "./logic";

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test("bigha table lists documented regions with consistent ratios", () => {
  const rows = bighaTable();
  assert.ok(rows.length >= 9);
  assert.ok(!rows.some((r) => r.id === "custom"));
  const up = rows.find((r) => r.id === "up")!;
  assert.equal(up.sqft, 27_225);
  near(up.acresPerBigha, 0.625);
  near(up.bighaPerAcre, 1.6);
  const hp = rows.find((r) => r.id === "himachal")!;
  near(hp.bighaPerAcre, 5);
  for (const r of rows) near(r.acresPerBigha * r.bighaPerAcre, 1);
  assert.match(rows.find((r) => r.id === "west-bengal")!.subunits, /20 katha/);
  assert.equal(rows.find((r) => r.id === "up")!.subunits, "20 biswa");
});

test("conversion factors match the exact definitions", () => {
  const ctx = defaultLandContext();
  near(conversionFactor("acre", "ha", ctx), 0.40468564224);
  near(conversionFactor("ha", "ft2", ctx), 107_639.10416709722, 1e-9);
  near(conversionFactor("acre", "guntha", ctx), 40);
  near(conversionFactor("kanal", "marla", ctx), 20);
  near(conversionFactor("acre", "bigha", ctx), 1.6);
  near(conversionFactor("bigha", "acre", ctx) * conversionFactor("acre", "bigha", ctx), 1);
});
