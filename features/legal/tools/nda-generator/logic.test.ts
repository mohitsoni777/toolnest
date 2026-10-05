import { test } from "node:test";
import assert from "node:assert/strict";
import { buildNda, type NdaInput } from "./logic";

const input: NdaInput = {
  kind: "mutual",
  partyA: "Acme Pvt Ltd",
  partyAAddress: "Pune, India",
  partyB: "Beta LLC",
  partyBAddress: "Austin, Texas",
  effectiveDate: "2026-10-05",
  purpose: "evaluating a software partnership",
  termYears: 2,
  survivalYears: 3,
  governingLaw: "India",
  venue: "Pune",
  nonSolicit: true,
  signerA: "A. Sharma",
  signerATitle: "Director",
  signerB: "J. Smith",
  signerBTitle: "CEO",
};

test("mutual NDA has the right title and parties", () => {
  const doc = buildNda(input);
  assert.equal(doc.title, "Mutual Non-Disclosure Agreement");
  const text = JSON.stringify(doc.blocks);
  assert.ok(text.includes("Acme Pvt Ltd") && text.includes("Beta LLC"));
  assert.ok(text.includes("October 5, 2026"));
  assert.ok(text.includes("Non-Solicitation"));
});

test("one-way NDA names the disclosing party and omits optional clause", () => {
  const doc = buildNda({ ...input, kind: "one-way", nonSolicit: false });
  assert.equal(doc.title, "Non-Disclosure Agreement");
  const text = JSON.stringify(doc.blocks);
  assert.ok(text.includes("Disclosing Party"));
  assert.ok(!text.includes("Non-Solicitation"));
});
