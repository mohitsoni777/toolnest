import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AREA_UNITS,
  BIGHA_REGIONS,
  SQM_PER_ACRE,
  SQM_PER_HECTARE,
  areaInAllUnits,
  convertArea,
  defaultLandContext,
  describeRegion,
  fromSqm,
  isLocalUnit,
  sqmPerUnit,
  toSqm,
  type LandContext,
} from "./units";

const up: LandContext = { ...defaultLandContext(), regionId: "up" };
const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test("fixed units use exact definitions", () => {
  near(sqmPerUnit("acre", up), 4046.8564224);
  near(convertArea(1, "ha", "acre", up), 2.4710538147);
  // 40 guntha make one acre, 100 cent make one acre, 8 kanal make one acre, 160 marla make one acre
  near(convertArea(40, "guntha", "acre", up), 1);
  near(convertArea(100, "cent", "acre", up), 1);
  near(convertArea(8, "kanal", "acre", up), 1);
  near(convertArea(160, "marla", "acre", up), 1);
  near(convertArea(43560, "ft2", "acre", up), 1);
  near(convertArea(4840, "yd2", "acre", up), 1);
  near(convertArea(1, "ground", "ft2", up), 2400);
});

test("uttar pradesh pucca bigha is 27,225 sq ft, so an acre is 1.6 bigha and a bigha is 20 biswa", () => {
  near(convertArea(1, "bigha", "ft2", up), 27_225);
  near(convertArea(1, "acre", "bigha", up), 1.6);
  near(convertArea(1, "bigha", "biswa", up), 20);
  near(convertArea(1, "biswa", "yd2", up), 151.25);
});

test("other regions follow their documented sizes", () => {
  const himachal: LandContext = { ...up, regionId: "himachal" };
  near(convertArea(1, "acre", "bigha", himachal), 5);
  const gujarat: LandContext = { ...up, regionId: "gujarat" };
  near(convertArea(1, "bigha", "guntha", gujarat), 16);
  near(convertArea(1, "acre", "bigha", gujarat), 2.5);
  const bengal: LandContext = { ...up, regionId: "west-bengal" };
  near(convertArea(1, "bigha", "katha", bengal), 20);
  near(convertArea(1, "katha", "ft2", bengal), 720);
  const assam: LandContext = { ...up, regionId: "assam" };
  near(convertArea(1, "bigha", "katha", assam), 5);
  near(convertArea(1, "katha", "ft2", assam), 2880);
  const bihar: LandContext = { ...up, regionId: "bihar" };
  near(convertArea(1, "katha", "ft2", bihar), 1361.25);
});

test("katha is undefined where it is not a land unit", () => {
  assert.throws(() => sqmPerUnit("katha", up), /not a standard land unit/);
  const all = areaInAllUnits(10_000, up);
  assert.ok(!all.some((u) => u.id === "katha"));
  assert.ok(all.some((u) => u.id === "bigha"));
});

test("custom region uses the size the user typed", () => {
  const ctx: LandContext = { regionId: "custom", customBighaSqm: 1000, customBiswaPerBigha: 20, customKathaPerBigha: 10 };
  near(toSqm(2, "bigha", ctx), 2000);
  near(toSqm(1, "biswa", ctx), 50);
  near(toSqm(1, "katha", ctx), 100);
  near(fromSqm(500, "bigha", ctx), 0.5);
  assert.throws(() => sqmPerUnit("bigha", { ...ctx, customBighaSqm: null }), /size of one bigha/);
});

test("every region and unit is well formed", () => {
  const ids = new Set<string>();
  for (const r of BIGHA_REGIONS) {
    assert.ok(!ids.has(r.id));
    ids.add(r.id);
    if (r.id !== "custom") assert.ok((r.bighaSqft ?? 0) > 1000, r.id);
    assert.ok(r.note.length > 10);
  }
  for (const u of AREA_UNITS) {
    if (isLocalUnit(u.id)) assert.equal(u.sqm, null);
    else assert.ok((u.sqm ?? 0) > 0, u.id);
  }
  assert.equal(SQM_PER_HECTARE, 10_000);
  assert.ok(Math.abs(SQM_PER_ACRE - 4046.8564224) < 1e-9);
});

test("region description names the size used", () => {
  assert.match(describeRegion(up), /27,225 sq ft/);
});
