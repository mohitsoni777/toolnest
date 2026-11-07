import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_PRIVACY_INPUT, buildPrivacyPolicy, effectiveData, impliedData, type PrivacyInput } from "./logic";

const base: PrivacyInput = {
  ...DEFAULT_PRIVACY_INPUT,
  businessName: "Acme Store",
  legalName: "Acme Retail Pvt Ltd",
  website: "https://acme.example",
  contactEmail: "privacy@acme.example",
  effectiveDate: "2026-10-05",
  gdpr: false,
  dpdp: false,
  ccpa: false,
};

const doc = (i: PrivacyInput) => buildPrivacyPolicy(i);
const text = (i: PrivacyInput) => plainText(doc(i).blocks);
const heads = (i: PrivacyInput) => clauseHeadings(doc(i).blocks).join("|");

test("core sections exist and are numbered continuously", () => {
  const d = doc(base);
  assert.equal(d.title, "Privacy Policy");
  const h = clauseHeadings(d.blocks);
  for (const must of ["Who We Are", "Information We Collect", "How We Use Your Information", "How We Share Your Information", "How Long We Keep Information", "How We Protect Information", "Children's Privacy", "Your Rights and Choices", "Changes to This Policy", "Contact Us"]) {
    assert.ok(h.some((x) => x.endsWith(must)), must);
  }
  assert.ok(h.every((x, idx) => x.startsWith(`${idx + 1}. `)));
  assert.ok(text(base).includes("Last updated: October 5, 2026"));
});

test("implied data follows the business type and merges with toggles", () => {
  assert.deepEqual(impliedData("informational"), ["device"]);
  assert.ok(effectiveData({ businessType: "ecommerce", data: [] }).has("payment"));
  const e = effectiveData({ businessType: "informational", data: ["marketing", "contact"] });
  assert.ok(e.has("device") && e.has("marketing") && e.has("contact") && !e.has("payment"));
});

test("only the selected data categories are described", () => {
  const minimal = text(base);
  assert.ok(minimal.includes("Device and log information") && !minimal.includes("Billing details") && !minimal.includes("Contact details, such as"));
  const store = text({ ...base, businessType: "ecommerce", paymentProviders: "Stripe and Razorpay" });
  assert.ok(store.includes("Billing details") && store.includes("(Stripe and Razorpay)") && store.includes("Process orders, payments, deliveries and refunds"));
  const extra = text({ ...base, data: ["location", "social", "support", "marketing", "userContent"] });
  assert.ok(extra.includes("approximate location") && extra.includes("social media account") && extra.includes("support requests") && extra.includes("unsubscribe") && extra.includes("Content you submit"));
});

test("cookies and analytics section appears only when used", () => {
  assert.ok(heads(base).includes("Cookies and Similar Technologies"));
  assert.ok(!heads({ ...base, cookies: false, analytics: false, advertising: false }).includes("Cookies"));
  const ga = text({ ...base, analyticsProvider: "Google Analytics" });
  assert.ok(ga.includes("We use Google Analytics") && ga.includes("tools.google.com/dlpage/gaoptout"));
  assert.ok(text({ ...base, analyticsProvider: "Plausible" }).includes("We use Plausible") && !text({ ...base, analyticsProvider: "Plausible" }).includes("gaoptout"));
  assert.ok(text(base).includes("third-party analytics tools") && text(base).includes("They may use cookies") && text({ ...base, analyticsProvider: "Plausible" }).includes("It may use cookies"));
  assert.ok(text({ ...base, advertising: false }).includes("to keep the Service working, remember your settings, and understand how it is used."));
  assert.ok(text({ ...base, advertising: true }).includes("understand how it is used, and show and measure ads."));
});

test("advertising changes the sharing statement", () => {
  assert.ok(text(base).includes("We do not sell your personal information, and we do not share it"));
  const ads = text({ ...base, advertising: true });
  assert.ok(ads.includes("limited information with advertising partners") && ads.includes("Advertising cookies"));
});

test("children policy variants and the directed-plus-advertising conflict", () => {
  assert.ok(text({ ...base, children: "under18" }).includes("not directed to anyone under 18"));
  assert.ok(text({ ...base, children: "under13" }).includes("Children's Online Privacy Protection Act"));
  assert.ok(text({ ...base, children: "under16" }).includes("under 16"));
  assert.ok(text({ ...base, children: "directed" }).includes("verifiable consent from a parent or guardian"));
  assert.throws(() => doc({ ...base, children: "directed", advertising: true }), /cannot be combined/);
});

test("security measures list only what is switched on", () => {
  const some = text({ ...base, secTls: true, secEncrypt: false, secAccess: false, secBackups: true });
  assert.ok(some.includes("Encryption of data in transit") && some.includes("Regular backups") && !some.includes("Encryption of stored data") && !some.includes("Access controls"));
  const none = text({ ...base, secTls: false, secAccess: false });
  assert.ok(!none.includes("These include:"));
  assert.ok(none.includes("cannot guarantee absolute security"));
});

test("retention uses custom text when given", () => {
  assert.ok(text({ ...base, retention: "Order records are kept for 8 years." }).includes("Order records are kept for 8 years."));
  assert.ok(text(base).includes("Account information is kept while your account is active"));
});

test("GDPR section adds legal bases, rights, ICO and transfer safeguards", () => {
  const t = text({ ...base, gdpr: true, dpoEmail: "dpo@acme.example" });
  assert.ok(heads({ ...base, gdpr: true }).includes("Additional Information for the EEA and the United Kingdom"));
  assert.ok(t.includes("legitimate interests") && t.includes("Information Commissioner's Office") && t.includes("standard contractual clauses") && t.includes("dpo@acme.example"));
  assert.ok(heads({ ...base, gdpr: true }).includes("International Transfers"));
  assert.ok(!heads(base).includes("Additional Information for the EEA"));
});

test("CCPA section lists categories, rights, response times and opt-out wording", () => {
  const store = { ...base, ccpa: true, businessType: "ecommerce" as const };
  const t = text(store);
  assert.ok(heads(store).includes("Additional Information for California Residents"));
  assert.ok(t.includes("Commercial information") && t.includes("Identifiers") && t.includes("within 45 days") && t.includes("another 45 days"));
  assert.ok(t.includes("do not sell or share personal information") && !t.includes("Global Privacy Control"));
  assert.ok(t.includes("Do Not Track"));
  const ads = text({ ...store, advertising: true });
  assert.ok(ads.includes("Global Privacy Control") && ads.includes("cross-context behavioral advertising"));
  const account = text({ ...base, ccpa: true, businessType: "saas" });
  assert.ok(account.includes("Sensitive personal information") && account.includes("right to limit its use does not apply"));
});

test("DPDP section lists Data Principal rights, consent withdrawal and the grievance officer", () => {
  const t = text({ ...base, dpdp: true, grievanceOfficer: "Neha Kulkarni", children: "under13" });
  assert.ok(heads({ ...base, dpdp: true }).includes("Additional Information for India"));
  assert.ok(t.includes("Digital Personal Data Protection Act, 2023") && t.includes("Data Principal") && t.includes("withdrawing it is as easy as giving it"));
  assert.ok(t.includes("Neha Kulkarni") && t.includes("Data Protection Board of India"));
  assert.ok(t.includes("a child is a person under 18"));
  assert.ok(!text({ ...base, dpdp: true, children: "under18" }).includes("a child is a person under 18"));
});

test("international transfers can be switched on without GDPR", () => {
  assert.ok(!heads(base).includes("International Transfers"));
  assert.ok(heads({ ...base, international: true }).includes("International Transfers"));
  assert.ok(text({ ...base, international: true, dpdp: true }).includes("restrictions that the Government of India notifies"));
});

test("the operator sentence appears only when the legal name differs from the brand", () => {
  assert.ok(!text({ ...base, legalName: "" }).includes("is operated by"));
  assert.ok(text({ ...base, legalName: "Acme Retail Pvt Ltd" }).includes("Acme Store is operated by Acme Retail Pvt Ltd. We are responsible"));
});

test("SaaS gets the service-provider statement and the controller wording follows GDPR/DPDP", () => {
  assert.ok(text({ ...base, businessType: "saas" }).includes("as its service provider"));
  const gdprOnly = text({ ...base, gdpr: true });
  assert.ok(gdprOnly.includes("“controller” under laws such as the GDPR") && !gdprOnly.includes("“data fiduciary” under India's"));
  const dpdpOnly = text({ ...base, dpdp: true });
  assert.ok(dpdpOnly.includes("“data fiduciary” under India's") && !dpdpOnly.includes("“controller”"));
  const both = text({ ...base, gdpr: true, dpdp: true });
  assert.ok(both.includes("“controller” under laws such as the GDPR and the “data fiduciary”"));
  assert.ok(!text(base).includes("“controller”"));
});

test("analytics and advertising imply usage information", () => {
  assert.ok(text({ ...base, analytics: true }).includes("Usage information"));
  assert.ok(text({ ...base, analytics: false, advertising: true }).includes("Usage information"));
  assert.ok(!text({ ...base, analytics: false, advertising: false }).includes("Usage information"));
});

test("blank form has bracketed blanks", () => {
  const t = text({ ...DEFAULT_PRIVACY_INPUT, dpdp: true });
  assert.ok(t.includes("[Business name]") && t.includes("[Website address]") && t.includes("[Contact email]") && t.includes("[Grievance Officer name]") && t.includes("[Effective date]"));
});
