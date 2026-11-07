import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_REFUND_INPUT, EXCEPTIONS_BY_TYPE, REASONS_BY_TYPE, buildRefundPolicy, refundTitle, type RefundInput } from "./logic";

const base: RefundInput = {
  ...DEFAULT_REFUND_INPUT,
  businessName: "Acme Store",
  legalName: "Acme Retail Pvt Ltd",
  website: "https://acme.example",
  contactEmail: "support@acme.example",
  phone: "+91 20 5555 0100",
  effectiveDate: "2026-10-05",
};

const doc = (i: RefundInput) => buildRefundPolicy(i);
const text = (i: RefundInput) => plainText(doc(i).blocks);
const heads = (i: RefundInput) => clauseHeadings(doc(i).blocks).join("|");

test("physical stores get a Refund and Return Policy with eligibility, process and exceptions", () => {
  const d = doc(base);
  assert.equal(d.title, "Refund and Return Policy");
  const h = clauseHeadings(d.blocks);
  for (const must of ["Overview", "Eligibility", "Non-Refundable Items and Exceptions", "How to Request a Refund", "Returns and Shipping", "Late or Missing Refunds", "Contact Us"]) {
    assert.ok(h.some((x) => x.endsWith(must)), must);
  }
  assert.ok(h.every((x, idx) => x.startsWith(`${idx + 1}. `)));
  const t = text(base);
  assert.ok(t.includes("within 30 days of delivery") && t.includes("Last updated: October 5, 2026"));
});

test("other business types are titled Refund Policy and count from purchase", () => {
  assert.equal(refundTitle("saas"), "Refund Policy");
  const t = text({ ...base, businessType: "saas" });
  assert.ok(t.includes("within 30 days of purchase") && !t.includes("delivery"));
  assert.ok(!heads({ ...base, businessType: "saas" }).includes("Returns and Shipping"));
});

test("only the reasons that fit the business type are listed", () => {
  const store = text(base);
  assert.ok(store.includes("The item arrived damaged") && !store.includes("technical problem"));
  const course = text({ ...base, businessType: "course" });
  assert.ok(course.includes("technical problem") && !course.includes("arrived damaged"));
  assert.ok(REASONS_BY_TYPE.service.includes("serviceNotProvided") && !REASONS_BY_TYPE.physical.includes("serviceNotProvided"));
  const subset = text({ ...base, reasons: ["defective", "duplicate"] });
  assert.ok(subset.includes("defective") && subset.includes("charged more than once") && !subset.includes("different from the one you ordered") && !subset.includes("changed your mind"));
});

test("exceptions follow the business type and accept custom lines", () => {
  const store = text({ ...base, customExceptions: "- Mattresses\nOpened candles" });
  assert.ok(store.includes("Perishable goods") && store.includes("Mattresses") && store.includes("Opened candles") && !store.includes("downloaded, streamed"));
  const digital = text({ ...base, businessType: "digital" });
  assert.ok(digital.includes("downloaded, streamed or substantially used") && !digital.includes("Perishable"));
  assert.ok(EXCEPTIONS_BY_TYPE.service.includes("noShow"));
  const none = heads({ ...base, exceptions: [], customExceptions: "" });
  assert.ok(!none.includes("Non-Refundable Items"));
});

test("styles change the overview wording", () => {
  assert.ok(text({ ...base, style: "refund" }).includes("You may ask for a refund within 30 days of delivery"));
  assert.ok(text({ ...base, style: "refund-or-replace" }).includes("replacement or a refund"));
  const credit = text({ ...base, style: "store-credit" });
  assert.ok(credit.includes("for store credit") && credit.includes("issue your store credit") && !credit.includes("Refunds go back to the original payment method"));
  const final = text({ ...base, style: "no-refund" });
  assert.ok(final.includes("All sales are final") && !final.includes("changed your mind") && !heads({ ...base, style: "no-refund" }).includes("Returns and Shipping"));
});

test("physical conditions, shipping rules and restocking fee", () => {
  assert.ok(text(base).includes("unused and in the same condition") && text(base).includes("original packaging"));
  assert.ok(!text({ ...base, unused: false, originalPackaging: false }).includes("original packaging"));
  assert.ok(text({ ...base, returnShipping: "customer" }).includes("You pay the cost of return shipping, unless"));
  assert.ok(text({ ...base, returnShipping: "business" }).includes("We pay the cost of return shipping for approved returns"));
  assert.ok(text({ ...base, returnShipping: "business-if-fault" }).includes("We pay the cost of return shipping if the return is because of our mistake"));
  assert.ok(text({ ...base, restockingFee: true, restockingPct: 15 }).includes("restocking fee of 15%") && !text(base).includes("restocking fee"));
  assert.throws(() => doc({ ...base, restockingFee: true, restockingPct: 150 }), /between 0% and 100%/);
});

test("process steps mention the contact details and timeframes", () => {
  const t = text({ ...base, reviewDays: 2, refundDays: 5 });
  assert.ok(t.includes("support@acme.example or +91 20 5555 0100") && t.includes("within 2 business days") && t.includes("within 5 business days"));
  assert.ok(t.includes("Step 1:") && t.includes("Step 5:"));
});

test("exchanges section is optional", () => {
  assert.ok(heads(base).includes("Exchanges and Replacements") && !heads({ ...base, exchanges: false }).includes("Exchanges"));
});

test("subscriptions and free trials", () => {
  const saas = { ...base, businessType: "saas" as const };
  assert.ok(!heads(saas).includes("Subscriptions"));
  assert.ok(text({ ...saas, subscription: true, subscriptionMode: "no-partial" }).includes("do not refund the part of a billing period"));
  assert.ok(text({ ...saas, subscription: true, subscriptionMode: "prorata" }).includes("refund the unused part"));
  assert.ok(text({ ...saas, subscription: true, subscriptionMode: "renewal-window", renewalWindowDays: 10 }).includes("within 10 days of the charge"));
  assert.ok(heads({ ...saas, freeTrial: true }).includes("Free Trials") && !heads({ ...saas, freeTrial: true }).includes("Subscriptions and Free Trials"));
  assert.ok(heads({ ...saas, subscription: true, freeTrial: true }).includes("Subscriptions and Free Trials"));
});

test("service bookings have a cancellation window", () => {
  const svc = { ...base, businessType: "service" as const, cancelHours: 48 };
  assert.ok(text(svc).includes("at least 48 hours before it starts"));
  assert.ok(!heads({ ...svc, cancelHours: null }).includes("Booking Cancellations"));
  assert.ok(!heads(base).includes("Booking Cancellations"));
});

test("chargeback, legal-rights and India grievance sections are optional", () => {
  assert.ok(heads(base).includes("Disputes with Your Bank") && !heads({ ...base, chargebacks: false }).includes("Disputes with Your Bank"));
  assert.ok(text(base).includes("14 days") && text(base).includes("European Union or the United Kingdom"));
  assert.ok(!heads({ ...base, consumerRights: false }).includes("Your Legal Rights"));
  assert.ok(!heads(base).includes("Grievance Officer"));
  const india = text({ ...base, indiaRules: true, grievanceOfficer: "Neha Kulkarni" });
  assert.ok(india.includes("Consumer Protection (E-Commerce) Rules, 2020") && india.includes("Neha Kulkarni") && india.includes("48 hours") && india.includes("one month"));
});

test("the legal name is shown only when it differs from the store name", () => {
  assert.ok(text({ ...base, legalName: "" }).includes("bought from Acme Store at https://acme.example"));
  assert.ok(text(base).includes("bought from Acme Store (Acme Retail Pvt Ltd) at"));
});

test("window must be positive", () => {
  assert.throws(() => doc({ ...base, windowDays: 0 }), /at least 1 day/);
});

test("blank form uses bracketed blanks", () => {
  const t = text(DEFAULT_REFUND_INPUT);
  assert.ok(t.includes("[Business name]") && t.includes("[Website address]") && t.includes("[Contact email]") && t.includes("[Effective date]"));
});
