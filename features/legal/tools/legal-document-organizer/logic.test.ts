import { test } from "node:test";
import assert from "node:assert/strict";
import { ATTENTION_DAYS, CATEGORIES, STARTER_ROWS, STATUSES, categoryCounts, expiryInfo, needsAttention, splitTags, statusCounts, summarize, tagCounts } from "./logic";

const rows = [
  { name: "Office lease", category: "Real estate", status: "Active", tags: "premises, Renewal", expires: "2026-11-20" },
  { name: "Insurance policy", category: "Insurance", status: "Active", tags: "#insurance; renewal", expires: "2026-09-30" },
  { name: "NDA with Beta", category: "Agreement", status: "Signed", tags: "confidentiality", expires: "2028-01-01" },
  { name: "Old vendor contract", category: "Contract", status: "Archived", tags: "", expires: "2025-01-01" },
  { name: "Draft partnership deed", category: "Agreement", status: "Draft", tags: "partnership", expires: "" },
];
const today = "2026-10-05";

test("starter rows use valid categories and statuses and have names", () => {
  assert.ok(STARTER_ROWS.length >= 10);
  for (const r of STARTER_ROWS) {
    assert.ok(r.name.length > 3);
    assert.ok((CATEGORIES as readonly string[]).includes(r.category), r.name);
    assert.ok((STATUSES as readonly string[]).includes(r.status), r.name);
  }
  assert.equal(new Set(STARTER_ROWS.map((r) => r.name)).size, STARTER_ROWS.length);
});

test("tags are normalized and de-duplicated", () => {
  assert.deepEqual(splitTags("Contract, #HR; contract ,  Tax "), ["contract", "hr", "tax"]);
  assert.deepEqual(splitTags(""), []);
  assert.deepEqual(splitTags(null), []);
});

test("expiry info labels days left, due today and overdue", () => {
  assert.deepEqual(expiryInfo("2026-10-20", today), { days: 15, label: "15 days left", level: "soon" });
  assert.deepEqual(expiryInfo("2026-10-06", today), { days: 1, label: "1 day left", level: "soon" });
  assert.deepEqual(expiryInfo("2026-10-05", today), { days: 0, label: "Due today", level: "soon" });
  assert.deepEqual(expiryInfo("2026-10-04", today), { days: -1, label: "1 day overdue", level: "overdue" });
  assert.deepEqual(expiryInfo("2026-09-25", today), { days: -10, label: "10 days overdue", level: "overdue" });
  assert.equal(expiryInfo("2027-06-01", today).level, "ok");
  assert.equal(expiryInfo("", today).level, "none");
  assert.equal(expiryInfo("2026-10-20", "").level, "none");
  assert.equal(expiryInfo("not a date", today).level, "none");
  assert.equal(expiryInfo(`2026-12-04`, today).level, "soon");
  assert.equal(expiryInfo(`2026-12-05`, today).level, "ok");
  assert.equal(ATTENTION_DAYS, 60);
});

test("counts by category, status and tag", () => {
  const cat = categoryCounts(rows);
  assert.equal(cat.find((c) => c.name === "Agreement")?.count, 2);
  assert.equal(cat.find((c) => c.name === "Policy")?.count, 0);
  const st = statusCounts(rows);
  assert.equal(st.find((s) => s.name === "Active")?.count, 2);
  assert.equal(st.find((s) => s.name === "Archived")?.count, 1);
  assert.deepEqual(tagCounts(rows).slice(0, 2), [{ name: "renewal", count: 2 }, { name: "confidentiality", count: 1 }]);
});

test("needs attention lists overdue and soon-due documents, soonest first, ignoring archived", () => {
  const list = needsAttention(rows, today);
  assert.deepEqual(list.map((x) => x.name), ["Insurance policy", "Office lease"]);
  assert.equal(list[0].info.level, "overdue");
  assert.equal(list[1].info.label, "46 days left");
  assert.deepEqual(needsAttention(rows, ""), []);
});

test("summary totals", () => {
  assert.deepEqual(summarize(rows, today), { total: 5, inForce: 3, open: 1, attention: 2 });
  assert.deepEqual(summarize([], today), { total: 0, inForce: 0, open: 0, attention: 0 });
});
