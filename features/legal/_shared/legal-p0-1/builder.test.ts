import { test } from "node:test";
import assert from "node:assert/strict";
import { DocBuilder, clauseHeadings, plainText } from "./builder";
import { confidentialityItems, forceMajeureItems, generalItems, lateInterestItem, liabilityItems, noticesItems, taxItem, terminationItems } from "./clauses";
import { disputeItems, resolveJurisdiction } from "./jurisdiction";

test("clauses are numbered in order and skip empty ones", () => {
  const d = new DocBuilder();
  d.title("Test");
  d.clause("First", ["one", "two"]);
  assert.equal(d.clause("Empty", [false, null, undefined, ""]), 0);
  d.clause("Second", ["only"]);
  d.clause("Third", ["a", { bullets: ["x", "y"] }, "b"]);
  assert.deepEqual(clauseHeadings(d.blocks), ["1. First", "2. Second", "3. Third"]);
  const text = plainText(d.blocks);
  assert.ok(text.includes("1.1 one") && text.includes("1.2 two"));
  assert.ok(text.includes("\nonly") && !text.includes("2.1 only"));
  assert.ok(text.includes("3.1 a") && text.includes("3.2 b"));
  assert.equal(d.blocks.filter((b) => b.type === "li").length, 2);
});

test("sub-numbering can be turned off and sub-headings are supported", () => {
  const d = new DocBuilder();
  d.clause("Policy", [{ subheading: "Part one" }, "First paragraph", { bullets: ["x"] }, "Second paragraph"], { subNumbers: false });
  d.clause("Contract", ["a", "b"]);
  const text = plainText(d.blocks);
  assert.ok(text.includes("\nFirst paragraph") && text.includes("\nSecond paragraph") && !text.includes("1.1 First"));
  assert.ok(text.includes("2.1 a") && text.includes("2.2 b"));
  assert.equal(d.blocks.filter((b) => b.type === "h3").length, 1);
  assert.equal(d.clause("Only headings", [{ subheading: "  " }]), 0);
});

test("{n} refers to the clause's own number", () => {
  const d = new DocBuilder();
  d.clause("Intro", ["hello", "world"]);
  d.clause("Liability", liabilityItems({ cap: "fees", payer: "the Client" }));
  const text = plainText(d.blocks);
  assert.ok(text.includes("Subject to clause 2.1"));
  assert.ok(!text.includes("{n}"));
  assert.ok(text.includes("the Client's obligation to pay fees"));
});

test("signature blocks fall back to blank lines", () => {
  const d = new DocBuilder();
  d.signatures([{ heading: "Acme", name: "A. Sharma", title: "" }, { heading: "Beta" }], { witnesses: true });
  const text = plainText(d.blocks);
  assert.ok(text.includes("Name: A. Sharma"));
  assert.ok(text.includes("Title: ______"));
  assert.ok(text.includes("Witness 2"));
});

test("liability cap can be left out", () => {
  const withCap = liabilityItems({ cap: "fees" }).filter(Boolean).length;
  const noCap = liabilityItems({ cap: "none" }).filter(Boolean).length;
  assert.equal(withCap, 3);
  assert.equal(noCap, 2);
});

test("resolveJurisdiction handles known, custom and empty values", () => {
  assert.deepEqual(resolveJurisdiction("india"), { region: "india", law: "the laws of India", label: "India" });
  assert.equal(resolveJurisdiction("us-delaware").region, "us");
  const custom = resolveJurisdiction("other", "Ireland");
  assert.equal(custom.law, "the laws of Ireland");
  assert.equal(custom.region, "other");
  assert.equal(resolveJurisdiction("other", "the laws of England").law, "the laws of England");
  assert.equal(resolveJurisdiction("other", "Dubai").region, "uae");
  assert.equal(resolveJurisdiction("other", "").law, "[governing law]");
});

test("dispute clause follows the chosen method and region", () => {
  const india = resolveJurisdiction("india");
  const arb = disputeItems({ method: "arbitration", jur: india, venue: "Mumbai" }).join(" ");
  assert.ok(arb.includes("Arbitration and Conciliation Act, 1996") && arb.includes("Mumbai"));
  const us = disputeItems({ method: "courts", jur: resolveJurisdiction("us-california"), venue: "San Francisco, California" }).join(" ");
  assert.ok(us.includes("state and federal courts located in San Francisco, California"));
  const med = disputeItems({ method: "mediation", jur: india, venue: "" }).join(" ");
  assert.ok(med.includes("mediation") && med.includes("[City]"));
});

test("tax wording follows the region", () => {
  assert.ok(taxItem("india", "the Client").includes("GST"));
  assert.ok(taxItem("india", "the Client").includes("TDS"));
  assert.ok(taxItem("uk", "the Client").includes("VAT"));
  assert.ok(taxItem("us", "the Client").includes("sales, use"));
  assert.ok(taxItem("other", "the Client").includes("VAT, GST or sales tax"));
});

test("late interest, notices, confidentiality, termination and general items", () => {
  assert.equal(lateInterestItem(0, "the Client"), null);
  assert.ok(lateInterestItem(1.5, "the Client")?.includes("1.5% per month"));
  const notices = noticesItems({ name: "Acme", email: "a@acme.test" }, { name: "Beta", email: "" });
  assert.equal(notices.filter((i) => typeof i === "object" && i !== null && "bullets" in i).length, 1);
  assert.ok(confidentialityItems({ mutual: true, discloser: "x", recipient: "y", years: 3 }).join(" ").includes("three (3) years"));
  assert.ok(confidentialityItems({ mutual: false, discloser: "the Client", recipient: "the Freelancer", years: 2 }).join(" ").includes("the Client (the “Discloser”)"));
  assert.equal(terminationItems({ convenience: false, noticeDays: 30, cureDays: 15 }).filter(Boolean).length, 1);
  assert.equal(terminationItems({ convenience: true, noticeDays: 30, cureDays: 15 }).filter(Boolean).length, 2);
  assert.ok(generalItems({ relationship: "independent" }).filter(Boolean).length > generalItems().filter(Boolean).length);
  assert.ok(forceMajeureItems(45).join(" ").includes("forty-five (45) days"));
});
