import { test } from "node:test";
import assert from "node:assert/strict";
import type { DocBlock } from "@/lib/doc-blocks";
import { plainText } from "../../_shared/legal-p0-1/builder";
import { buildChecklists, checkKey, complianceRegion, listProgress, overallProgress } from "./checklists";
import {
  INITIAL_PROFILE,
  INITIAL_STATE,
  MODULES,
  addCustomItem,
  applyBlanks,
  blocksToEditable,
  dueState,
  duplicateDocument,
  exportFilename,
  extractBlanks,
  filterDocs,
  markdownToBlocks,
  mergeStates,
  newDocument,
  normalizeState,
  parseWorkspaceJson,
  registerCsv,
  removeCustomItem,
  resetList,
  setCheck,
  workspaceStats,
  type Profile,
  type WorkspaceDoc,
  type WorkspaceState,
} from "./logic";
import { TEMPLATES, buildTemplate, policyRegion, templatesFor } from "./templates";

const profile: Profile = { companyName: "Acme Technologies Pvt Ltd", companyAddress: "Baner, Pune, India", contactEmail: "legal@acme.test", jurisdiction: "india", customLaw: "", venue: "Pune", currency: "INR" };
const ctx = { profile, today: "2026-10-05" };

const signature = (blocks: DocBlock[]) =>
  blocks
    .filter((b) => b.type !== "spacer")
    .map((b) => (b.type === "kv" ? `kv:${b.label}:${b.value}` : b.type === "hr" ? "hr" : `${b.type}:${b.text}`).replace(/\s+/g, " ").trim());

const doc = (over: Partial<WorkspaceDoc> = {}): WorkspaceDoc => ({
  id: "d1",
  module: "contracts",
  title: "Service agreement - Acme",
  status: "draft",
  party: "Beta Retail",
  tags: "client, sales",
  effectiveDate: "",
  reviewDate: "",
  notes: "",
  body: "# Title\n\nText\n",
  templateId: "",
  updatedAt: "2026-10-01T10:00:00.000Z",
  ...over,
});

test("every template builds a document that names the company and survives the editable text round trip", () => {
  assert.equal(TEMPLATES.length, 20);
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, TEMPLATES.length);
  for (const t of TEMPLATES) {
    const built = t.build(ctx);
    assert.ok(built.title.length > 3 && built.blocks.length > 5, t.id);
    assert.ok(plainText(built.blocks).includes("Acme Technologies Pvt Ltd"), `${t.id} should include the company name`);
    const editable = blocksToEditable(built.blocks);
    assert.deepEqual(signature(markdownToBlocks(editable)), signature(built.blocks), `${t.id} round trip`);
  }
});

test("templates are grouped by module", () => {
  assert.equal(templatesFor("contracts").length, 6);
  assert.equal(templatesFor("policies").length, 8);
  assert.equal(templatesFor("agreements").length, 6);
  assert.equal(buildTemplate("nope", ctx), null);
  assert.ok(buildTemplate("policy-conduct", ctx)?.title === "Code of Conduct");
});

test("the profile changes the governing law, region and currency used by templates", () => {
  const us = { ...profile, jurisdiction: "us-california", currency: "USD", venue: "San Francisco, California" };
  const t = plainText(buildTemplate("service-agreement", { profile: us, today: "2026-10-05" })?.blocks ?? []);
  assert.ok(t.includes("State of California") && t.includes("state and federal courts located in San Francisco, California"));
  assert.ok(plainText(buildTemplate("policy-conduct", { profile: us, today: "2026-10-05" })?.blocks ?? []).includes("equal opportunity employer"));
  assert.ok(plainText(buildTemplate("policy-conduct", ctx)?.blocks ?? []).includes("Sexual Harassment of Women at Workplace"));
  assert.equal(policyRegion("india"), "india");
  assert.equal(policyRegion("us-texas"), "us");
  assert.equal(policyRegion("uk-england"), "uk");
  assert.equal(policyRegion("singapore"), "other");
  assert.ok(plainText(buildTemplate("policy-privacy", ctx)?.blocks ?? []).includes("Digital Personal Data Protection Act"));
  assert.ok(plainText(buildTemplate("policy-privacy", { profile: us, today: "2026-10-05" })?.blocks ?? []).includes("California Consumer Privacy Act"));
});

test("the company is the right party in each agreement role", () => {
  const referral = plainText(buildTemplate("agreement-referral", ctx)?.blocks ?? []);
  assert.ok(referral.includes("Acme Technologies Pvt Ltd, of Baner, Pune, India (the “Company”)"));
  const reseller = plainText(buildTemplate("agreement-reseller", ctx)?.blocks ?? []);
  assert.ok(reseller.includes("Acme Technologies Pvt Ltd, of Baner, Pune, India (the “Supplier”)"));
  const freelance = plainText(buildTemplate("freelance-agreement", ctx)?.blocks ?? []);
  assert.ok(freelance.includes("(the “Client”)") && freelance.includes("Acme Technologies Pvt Ltd, of Baner, Pune, India (the “Client”)"));
});

test("editable text conversion handles every block type", () => {
  const blocks: DocBlock[] = [
    { type: "h1", text: "Title" },
    { type: "small", text: "Line one\nLine two" },
    { type: "p", text: "First paragraph\nsecond line" },
    { type: "h2", text: "1. Section" },
    { type: "li", text: "Bullet one" },
    { type: "li", text: "Bullet two" },
    { type: "h3", text: "Sub" },
    { type: "kv", label: "Name", value: "Rohan" },
    { type: "kv", label: "Date", value: "____" },
    { type: "spacer", size: 12 },
    { type: "hr" },
    { type: "p", text: "End" },
  ];
  const text = blocksToEditable(blocks);
  assert.ok(text.startsWith("# Title\n\n> Line one\n> Line two\n\nFirst paragraph\nsecond line\n\n## 1. Section\n\n- Bullet one\n- Bullet two\n\n### Sub\n\n**Name:** Rohan\n**Date:** ____"));
  assert.deepEqual(markdownToBlocks(text), blocks.map((b) => (b.type === "spacer" ? { type: "spacer", size: 12 } : b)));
});

test("markdownToBlocks is forgiving about messy input", () => {
  const blocks = markdownToBlocks("#Not a heading\r\n\r\n* star bullet\r\n   - indented bullet\r\n\r\nPlain   \r\n");
  assert.deepEqual(blocks.map((b) => b.type), ["p", "li", "li", "p"]);
  assert.deepEqual(markdownToBlocks(""), []);
  assert.deepEqual(markdownToBlocks("\n\n\n"), []);
  assert.deepEqual(markdownToBlocks("A\n\n\n\nB").map((b) => b.type), ["p", "spacer", "p"]);
});

test("blanks are found once each and filled everywhere", () => {
  const text = "Between [Client name] and [Provider name]. Signed by [Client name] on [Effective date]. See [governing law] and (a) [x].";
  assert.deepEqual(extractBlanks(text), ["Client name", "Provider name", "Effective date", "governing law"]);
  const filled = applyBlanks(text, { "Client name": " Beta Ltd ", "Provider name": "", "Effective date": "October 5, 2026" });
  assert.ok(filled.startsWith("Between Beta Ltd and [Provider name]. Signed by Beta Ltd on October 5, 2026."));
  assert.deepEqual(extractBlanks(filled), ["Provider name", "governing law"]);
  assert.deepEqual(extractBlanks("no blanks here (1) [ ] [1]"), []);
});

test("a new document from a template is a draft with the company's name in the title and leftover blanks", () => {
  const d = newDocument({ id: "a1", module: "contracts", templateId: "freelance-agreement", profile, today: "2026-10-05", now: "2026-10-05T09:00:00.000Z" });
  assert.equal(d.status, "draft");
  assert.equal(d.title, "Freelance Agreement - Acme Technologies Pvt Ltd");
  assert.ok(d.body.startsWith("# Freelance Agreement") && d.body.includes("Acme Technologies Pvt Ltd"));
  assert.ok(extractBlanks(d.body).includes("Freelancer name") && extractBlanks(d.body).includes("Project title"));
  assert.equal(d.templateId, "freelance-agreement");
  assert.equal(d.updatedAt, "2026-10-05T09:00:00.000Z");
  const noName = newDocument({ id: "a2", module: "policies", templateId: "policy-conduct", profile: INITIAL_PROFILE, today: "2026-10-05", now: "n" });
  assert.equal(noName.title, "Code of Conduct");
});

test("a blank document starts with a heading, and an unknown template falls back to blank", () => {
  const d = newDocument({ id: "b1", module: "policies", templateId: null, profile, today: "2026-10-05", now: "n" });
  assert.equal(d.title, "New policy");
  assert.equal(d.body, "# New policy\n\n");
  assert.equal(newDocument({ id: "b2", module: "agreements", templateId: "missing", profile, today: "2026-10-05", now: "n" }).title, "New agreement");
  assert.equal(MODULES.length, 3);
});

test("duplicating keeps the content, resets the status and renames", () => {
  const copy = duplicateDocument(doc({ status: "signed" }), "d2", "later");
  assert.equal(copy.id, "d2");
  assert.equal(copy.title, "Service agreement - Acme (copy)");
  assert.equal(copy.status, "draft");
  assert.equal(copy.body, "# Title\n\nText\n");
  assert.equal(copy.updatedAt, "later");
});

test("filtering searches title, party, tags and notes, and sorts by last change", () => {
  const docs = [
    doc({ id: "1", title: "Alpha", updatedAt: "2026-01-01T00:00:00Z" }),
    doc({ id: "2", title: "Beta", party: "Gamma Ltd", updatedAt: "2026-03-01T00:00:00Z", status: "signed" }),
    doc({ id: "3", title: "Delta", tags: "nda", updatedAt: "2026-02-01T00:00:00Z", module: "agreements" }),
    doc({ id: "4", title: "Epsilon", notes: "Renew with GAMMA", updatedAt: "2026-04-01T00:00:00Z" }),
  ];
  assert.deepEqual(filterDocs(docs, { module: "contracts", query: "", status: "all" }).map((d) => d.id), ["4", "2", "1"]);
  assert.deepEqual(filterDocs(docs, { module: "contracts", query: "gamma", status: "all" }).map((d) => d.id), ["4", "2"]);
  assert.deepEqual(filterDocs(docs, { module: "contracts", query: "", status: "signed" }).map((d) => d.id), ["2"]);
  assert.deepEqual(filterDocs(docs, { module: "agreements", query: "NDA", status: "all" }).map((d) => d.id), ["3"]);
});

test("due state labels days left, today and overdue", () => {
  assert.deepEqual(dueState("2026-10-20", "2026-10-05"), { level: "soon", label: "15 days left", days: 15 });
  assert.deepEqual(dueState("2026-10-05", "2026-10-05"), { level: "soon", label: "Due today", days: 0 });
  assert.deepEqual(dueState("2026-10-04", "2026-10-05"), { level: "overdue", label: "1 day overdue", days: -1 });
  assert.equal(dueState("2027-12-01", "2026-10-05").level, "ok");
  assert.equal(dueState("", "2026-10-05").level, "none");
  assert.equal(dueState("2026-10-20", "").level, "none");
  assert.equal(dueState("x", "2026-10-05").level, "none");
});

test("stats count by module and status and list what needs attention", () => {
  const docs = [
    doc({ id: "1", reviewDate: "2026-10-20", updatedAt: "2026-10-04T00:00:00Z" }),
    doc({ id: "2", module: "policies", status: "signed", reviewDate: "2026-09-01", updatedAt: "2026-10-03T00:00:00Z" }),
    doc({ id: "3", module: "agreements", status: "review", updatedAt: "2026-10-02T00:00:00Z" }),
    doc({ id: "4", status: "archived", reviewDate: "2026-09-01", updatedAt: "2026-10-01T00:00:00Z" }),
    doc({ id: "5", status: "approved", reviewDate: "2028-01-01", updatedAt: "2026-09-01T00:00:00Z" }),
  ];
  const s = workspaceStats(docs, "2026-10-05");
  assert.equal(s.total, 5);
  assert.deepEqual(s.byModule, { contracts: 3, policies: 1, agreements: 1 });
  assert.deepEqual(s.byStatus, { draft: 1, review: 1, approved: 1, signed: 1, archived: 1 });
  assert.equal(s.inProgress, 2);
  assert.equal(s.inForce, 2);
  assert.deepEqual(s.attention.map((a) => a.doc.id), ["2", "1"]);
  assert.deepEqual(s.recent.map((d) => d.id), ["1", "2", "3", "4", "5"]);
  assert.deepEqual(workspaceStats(docs, "").attention, []);
});

test("normalizeState repairs bad data and drops unusable documents", () => {
  assert.deepEqual(normalizeState(null), INITIAL_STATE);
  assert.deepEqual(normalizeState("garbage"), INITIAL_STATE);
  const s = normalizeState({
    profile: { companyName: "Acme", jurisdiction: "" },
    docs: [{ id: "a", module: "contracts", title: 5, status: "weird", body: "x" }, { id: "a", module: "policies" }, { module: "contracts" }, { id: "b", module: "nope" }, null, { id: "c", module: "policies", title: "Ok", status: "signed" }],
    checks: { "x::y::z": true, "q::w::e": false, bad: "yes" },
    customItems: { list: ["one", "", "one", 3, "two"], other: "x" },
  });
  assert.equal(s.profile.companyName, "Acme");
  assert.equal(s.profile.jurisdiction, "india");
  assert.deepEqual(s.docs.map((d) => [d.id, d.title, d.status]), [["a", "Untitled document", "draft"], ["c", "Ok", "signed"]]);
  assert.deepEqual(s.checks, { "x::y::z": true });
  assert.deepEqual(s.customItems, { list: ["one", "two"] });
});

test("register CSV has a header and one row per document with readable labels", () => {
  const csv = registerCsv([doc({ status: "signed", notes: 'Has "quotes", commas' })]);
  const lines = csv.split("\r\n");
  assert.equal(lines[0], "Module,Title,Status,Party or owner,Tags,Effective date,Review or renewal date,Last updated,Notes");
  assert.ok(lines[1].startsWith("Contracts,Service agreement - Acme,Signed or in force,Beta Retail,\"client, sales\",,,2026-10-01,"));
  assert.ok(lines[1].endsWith('"Has ""quotes"", commas"'));
  assert.equal(lines.length, 2);
});

test("backup files are validated, round-trip, and merge by newest copy", () => {
  assert.equal(parseWorkspaceJson("not json").ok, false);
  assert.equal(parseWorkspaceJson("[1,2]").ok, false);
  assert.equal(parseWorkspaceJson('{"hello":1}').ok, false);
  const state: WorkspaceState = { ...INITIAL_STATE, profile, docs: [doc({ id: "1" }), doc({ id: "2", title: "Two" })], checks: { "a::b::c": true }, customItems: { records: ["Mine"] } };
  const parsed = parseWorkspaceJson(JSON.stringify(state));
  assert.ok(parsed.ok);
  if (parsed.ok) {
    assert.equal(parsed.docCount, 2);
    assert.deepEqual(parsed.state, state);
  }
  const current: WorkspaceState = { ...INITIAL_STATE, profile: { ...INITIAL_PROFILE, companyName: "Mine Ltd" }, docs: [doc({ id: "1", title: "Newer", updatedAt: "2026-12-01T00:00:00Z" }), doc({ id: "3", title: "Only here" })], checks: { "a::b::d": true }, customItems: { records: ["Local"] } };
  const merged = mergeStates(current, state);
  assert.deepEqual(merged.docs.map((d) => d.id).sort(), ["1", "2", "3"]);
  assert.equal(merged.docs.find((d) => d.id === "1")?.title, "Newer");
  assert.equal(merged.profile.companyName, "Mine Ltd");
  assert.equal(merged.profile.companyAddress, "Baner, Pune, India");
  assert.deepEqual(merged.checks, { "a::b::c": true, "a::b::d": true });
  assert.deepEqual(merged.customItems.records.sort(), ["Local", "Mine"]);
});

test("export filenames are safe", () => {
  assert.equal(exportFilename(doc({ title: "Service agreement - Acme (copy)" })), "service-agreement-acme-copy");
  assert.equal(exportFilename(doc({ title: "!!!" })), "document");
});

test("checklists: five lists, compliance follows the country, progress counts custom items", () => {
  const lists = buildChecklists("india");
  assert.deepEqual(lists.map((l) => l.id), ["contract-review", "contract-signing", "policy-rollout", "records", "compliance"]);
  for (const l of lists) {
    assert.ok(l.groups.length >= 2, l.id);
    for (const g of l.groups) {
      assert.ok(g.items.length > 0 && new Set(g.items).size === g.items.length, `${l.id} ${g.title}`);
    }
  }
  assert.ok(lists[4].groups.flatMap((g) => g.items).join("\n").includes("GST"));
  assert.ok(buildChecklists("us-texas")[4].groups.flatMap((g) => g.items).join("\n").includes("EIN"));
  assert.equal(complianceRegion("uk-england"), "uk");
  assert.equal(complianceRegion("singapore"), "global");
  const review = lists[0];
  const first = review.groups[0];
  const checks = { [checkKey(review.id, first.title, first.items[0])]: true, [checkKey(review.id, "Your own items", "Mine")]: true };
  const total = review.groups.reduce((s, g) => s + g.items.length, 0);
  assert.deepEqual(listProgress(review, checks, ["Mine", "Other"]), { done: 2, total: total + 2 });
  assert.deepEqual(listProgress(review, {}, []), { done: 0, total });
  const all = overallProgress(lists, checks, { "contract-review": ["Mine"] });
  assert.equal(all.done, 2);
  assert.ok(all.total > total);
});

test("checklist state helpers tick, add, remove and reset without touching other lists", () => {
  let s: WorkspaceState = { ...INITIAL_STATE };
  s = setCheck(s, checkKey("records", "Organize", "A"), true);
  s = setCheck(s, checkKey("policy-rollout", "Maintain", "B"), true);
  assert.deepEqual(Object.keys(s.checks).sort(), ["policy-rollout::Maintain::B", "records::Organize::A"]);
  s = setCheck(s, checkKey("records", "Organize", "A"), false);
  assert.deepEqual(Object.keys(s.checks), ["policy-rollout::Maintain::B"]);
  s = addCustomItem(s, "records", "  Mine  ");
  s = addCustomItem(s, "records", "Mine");
  s = addCustomItem(s, "records", "   ");
  assert.deepEqual(s.customItems, { records: ["Mine"] });
  s = setCheck(s, checkKey("records", "Your own items", "Mine"), true);
  s = removeCustomItem(s, "records", "Mine");
  assert.deepEqual(s.customItems, {});
  assert.deepEqual(Object.keys(s.checks), ["policy-rollout::Maintain::B"]);
  s = setCheck(s, checkKey("records", "Protect", "C"), true);
  s = resetList(s, "records");
  assert.deepEqual(Object.keys(s.checks), ["policy-rollout::Maintain::B"]);
});
