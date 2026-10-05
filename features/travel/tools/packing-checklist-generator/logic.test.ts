import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPackingList, dailyCount } from "./logic";

const base = { trip: "city" as const, days: 4, climate: "mild" as const, international: false, laundry: false, kids: false, workLaptop: false };

test("daily items cap at 7 with laundry", () => {
  assert.equal(dailyCount(12, true), 7);
  assert.equal(dailyCount(12, false), 12);
});

test("international adds passport", () => {
  const items = buildPackingList({ ...base, international: true }).flatMap((g) => g.items);
  assert.ok(items.some((i) => i.startsWith("Passport")));
});

test("beach trip adds swimwear and sunscreen", () => {
  const items = buildPackingList({ ...base, trip: "beach", climate: "hot" }).flatMap((g) => g.items);
  assert.ok(items.some((i) => i.startsWith("Swimsuit")));
  assert.ok(items.includes("Sunscreen SPF 30+"));
});

test("item names are unique within each group", () => {
  for (const g of buildPackingList({ ...base, trip: "hiking", climate: "cold", kids: true })) {
    assert.equal(new Set(g.items).size, g.items.length, g.title);
  }
});
