import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_TERMS_INPUT, buildTerms, effectiveFeatures, impliedFeatures, type TermsInput } from "./logic";

const base: TermsInput = {
  ...DEFAULT_TERMS_INPUT,
  businessName: "Acme Store",
  legalName: "Acme Retail Pvt Ltd",
  website: "https://acme.example",
  contactEmail: "support@acme.example",
  effectiveDate: "2026-10-05",
  venue: "Mumbai",
};

const doc = (i: TermsInput) => buildTerms(i);
const text = (i: TermsInput) => plainText(doc(i).blocks);
const heads = (i: TermsInput) => clauseHeadings(doc(i).blocks).join("|");

test("core clauses always appear and numbering is continuous", () => {
  const d = doc(base);
  assert.equal(d.title, "Terms and Conditions");
  const h = clauseHeadings(d.blocks);
  for (const must of ["Eligibility and Use of the Service", "Changes to These Terms", "Prohibited Conduct", "Intellectual Property", "Privacy", "Disclaimers", "Limitation of Liability", "Suspension and Termination", "Governing Law and Disputes", "General", "Contact Us"]) {
    assert.ok(h.some((x) => x.endsWith(must)), must);
  }
  assert.ok(h.every((x, idx) => x.startsWith(`${idx + 1}. `)));
});

test("names, site, date and age appear", () => {
  const t = text(base);
  assert.ok(t.includes("Welcome to Acme Store") && t.includes("Acme Retail Pvt Ltd") && t.includes("https://acme.example"));
  assert.ok(t.includes("Last updated: October 5, 2026") && t.includes("at least 18 years old"));
  assert.ok(text({ ...base, minAge: 0 }).includes("If you use the Service for an organization") && !text({ ...base, minAge: 0 }).includes("years old"));
});

test("business types imply features", () => {
  assert.deepEqual(impliedFeatures("informational"), []);
  const store = effectiveFeatures({ ...base, businessType: "ecommerce" });
  assert.ok(store.payments && store.physicalGoods && !store.accounts);
  const market = effectiveFeatures({ ...base, businessType: "marketplace" });
  assert.ok(market.accounts && market.userContent && market.payments);
  const saas = effectiveFeatures({ ...base, businessType: "saas" });
  assert.ok(saas.accounts && saas.payments && !saas.subscriptions);
  assert.ok(effectiveFeatures({ ...base, businessType: "saas", subscriptions: true }).subscriptions);
  assert.ok(!effectiveFeatures({ ...base, subscriptions: true }).subscriptions);
});

test("online store gets orders, shipping and refunds sections", () => {
  const h = heads({ ...base, businessType: "ecommerce" });
  assert.ok(h.includes("Orders, Pricing and Payment") && h.includes("Shipping and Delivery") && h.includes("Refunds and Returns"));
  assert.ok(!heads(base).includes("Orders, Pricing and Payment"));
});

test("refund modes change the wording", () => {
  const store = { ...base, businessType: "ecommerce" as const };
  assert.ok(text({ ...store, refundMode: "separate" }).includes("governed by our Refund Policy"));
  assert.ok(text({ ...store, refundMode: "none" }).includes("All sales are final"));
  assert.ok(text({ ...store, refundMode: "window", refundDays: 14 }).includes("within 14 days of purchase"));
});

test("saas, app, marketplace, services and digital sections are specific", () => {
  assert.ok(heads({ ...base, businessType: "saas" }).includes("Service Availability and Your Data"));
  assert.ok(text({ ...base, businessType: "saas" }).includes("build a competing product"));
  assert.ok(heads({ ...base, businessType: "app" }).includes("App License and Updates") && text({ ...base, businessType: "app" }).includes("Apple App Store"));
  assert.ok(heads({ ...base, businessType: "marketplace" }).includes("Our Role as a Marketplace") && heads({ ...base, businessType: "marketplace" }).includes("User Content"));
  assert.ok(heads({ ...base, businessType: "services" }).includes("Our Services"));
  assert.ok(heads({ ...base, businessType: "digital" }).includes("Digital Products"));
});

test("subscriptions and free trials", () => {
  const saas = { ...base, businessType: "saas" as const };
  assert.ok(heads({ ...saas, subscriptions: true }).includes("Subscriptions and Free Trials"));
  assert.ok(text({ ...saas, subscriptions: true, changeNoticeDays: 45 }).includes("forty-five (45) days"));
  assert.ok(text({ ...saas, subscriptions: true, freeTrial: true }).includes("converts to a paid subscription"));
  assert.ok(text({ ...saas, freeTrial: true }).includes("access stops unless you buy a plan"));
  assert.ok(!heads(saas).includes("Subscriptions"));
});

test("liability cap options", () => {
  assert.ok(text(base).includes("amount you paid us for the Service in the twelve (12) months"));
  assert.ok(text({ ...base, liabilityCap: "paid12", liabilityAmount: 5000 }).includes("or INR 5,000 if that is more"));
  assert.ok(text({ ...base, liabilityCap: "fixed", liabilityAmount: 10000 }).includes("limited to INR 10,000."));
  const none = text({ ...base, liabilityCap: "none" });
  assert.ok(!none.includes("total liability to you") && none.includes("indirect, incidental, special"));
  assert.ok(text(base).includes("Nothing in these Terms excludes or limits liability that cannot be excluded"));
});

test("optional clauses: indemnity, DMCA, third-party links, affiliate", () => {
  assert.ok(heads(base).includes("Indemnification") && !heads({ ...base, indemnity: false }).includes("Indemnification"));
  assert.ok(!heads(base).includes("Copyright Complaints"));
  const dm = text({ ...base, dmca: true, dmcaEmail: "copyright@acme.example" });
  assert.ok(dm.includes("copyright@acme.example") && dm.includes("penalty of perjury"));
  assert.ok(!heads({ ...base, thirdPartyLinks: false }).includes("Third-Party Links"));
  assert.ok(text({ ...base, thirdPartyLinks: false, affiliate: true }).includes("affiliate links"));
});

test("India adds a grievance officer for stores and marketplaces only", () => {
  const t = text({ ...base, businessType: "ecommerce", grievanceOfficer: "Neha Kulkarni" });
  assert.ok(t.includes("Grievance Officer") && t.includes("Neha Kulkarni") && t.includes("Consumer Protection (E-Commerce) Rules, 2020"));
  assert.ok(!heads(base).includes("Grievance Officer"));
  assert.ok(!heads({ ...base, businessType: "ecommerce", jurisdiction: "us-california" }).includes("Grievance Officer"));
});

test("the dispute method and governing law flow through", () => {
  const t = text({ ...base, jurisdiction: "uk-england", venue: "London", disputes: "mediation" });
  assert.ok(t.includes("England and Wales") && t.includes("mediation") && t.includes("mandatory consumer laws"));
});

test("blank form uses bracketed blanks", () => {
  const t = text(DEFAULT_TERMS_INPUT);
  assert.ok(t.includes("[Business name]") && t.includes("[Website address]") && t.includes("[Contact email]") && t.includes("[Effective date]"));
});

test("a postal address that ends with a full stop does not double up", () => {
  const t = text({ ...base, address: "Baner, Pune, India." });
  assert.ok(t.includes("write to Acme Retail Pvt Ltd, Baner, Pune, India.") && !t.includes("India.."));
});
