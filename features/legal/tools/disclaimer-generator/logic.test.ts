import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_DISCLAIMER_INPUT, buildDisclaimer, type DisclaimerInput } from "./logic";

const base: DisclaimerInput = {
  ...DEFAULT_DISCLAIMER_INPUT,
  businessName: "Fit Daily",
  legalName: "Fit Daily Media LLP",
  website: "https://fitdaily.example",
  contactEmail: "hello@fitdaily.example",
  effectiveDate: "2026-10-05",
};

const doc = (i: DisclaimerInput) => buildDisclaimer(i);
const text = (i: DisclaimerInput) => plainText(doc(i).blocks);
const heads = (i: DisclaimerInput) => clauseHeadings(doc(i).blocks).join("|");

test("default disclaimer has the core sections and continuous numbering", () => {
  const d = doc(base);
  assert.equal(d.title, "Disclaimer");
  const h = clauseHeadings(d.blocks);
  for (const must of ["General Information", "External Links", "Copyright and Trademarks", "Limitation of Liability", "Changes to This Disclaimer", "Contact Us"]) {
    assert.ok(h.some((x) => x.endsWith(must)), must);
  }
  assert.ok(h.every((x, idx) => x.startsWith(`${idx + 1}. `)));
  assert.ok(text(base).includes("Last updated: October 5, 2026") && text(base).includes("Fit Daily Media LLP"));
});

test("the platform changes the defined term and the scope sentence", () => {
  assert.ok(text({ ...base, platform: "website" }).includes("the website at https://fitdaily.example (the “Website”)"));
  assert.ok(text({ ...base, platform: "app" }).includes("the Fit Daily mobile and web app (the “App”)"));
  assert.ok(text({ ...base, platform: "blog" }).includes("the blog at https://fitdaily.example (the “Blog”)"));
  const service = text({ ...base, platform: "service" });
  assert.ok(service.includes("(together, the “Services”)") && service.includes("which are operated by") && service.includes("By using the Services"));
  assert.ok(text({ ...base, platform: "app" }).includes("The information provided on the App is for general"));
  assert.ok(service.includes("The Services are provided on an “as is”") && service.includes("The information provided on the Services is"));
  assert.ok(text({ ...base, platform: "blog", adviceTypes: ["legal"] }).includes("The Blog gives general legal information only"));
  assert.ok(text({ ...base, platform: "service", adviceTypes: ["legal"] }).includes("The Services give general legal information only"));
});

test("platform-specific sections", () => {
  assert.ok(heads({ ...base, platform: "app" }).includes("App Notices"));
  assert.ok(heads({ ...base, platform: "blog" }).includes("Views and Opinions"));
  assert.ok(heads({ ...base, platform: "service" }).includes("Service Notices"));
  assert.ok(!heads(base).includes("App Notices") && !heads(base).includes("Views and Opinions") && !heads(base).includes("Service Notices"));
});

test("professional advice has one paragraph per selected type", () => {
  assert.ok(!heads(base).includes("No Professional Advice"));
  const t = text({ ...base, adviceTypes: ["medical", "fitness", "financial", "legal", "tax", "general"] });
  assert.ok(t.includes("not medical advice"));
  assert.ok(t.includes("call your local emergency number") && t.includes("exercise program") && t.includes("not financial, investment or trading advice"));
  assert.ok(t.includes("not a law firm") && t.includes("not tax, accounting or legal advice") && t.includes("not professional advice"));
  assert.ok(heads({ ...base, adviceTypes: ["tax"] }).includes("No Professional Advice"));
});

test("results, testimonials, affiliate, sponsored and user content toggles", () => {
  assert.ok(heads({ ...base, results: true }).includes("No Guarantee of Results") && text({ ...base, results: true }).includes("illustrations only"));
  assert.ok(heads({ ...base, testimonials: true }).includes("Testimonials and Case Studies"));
  assert.ok(text({ ...base, affiliate: true }).includes("affiliate links") && text({ ...base, affiliate: true }).includes("at no extra cost"));
  assert.ok(heads({ ...base, sponsored: true }).includes("Sponsored Content and Advertising"));
  assert.ok(heads({ ...base, userContent: true }).includes("User Content"));
  const off = heads({ ...base, externalLinks: false, copyright: false, liability: false, general: false });
  assert.ok(!off.includes("External Links") && !off.includes("Copyright") && !off.includes("Limitation of Liability") && !off.includes("General Information"));
});

test("emergency notice appears inside App Notices or as its own section", () => {
  assert.ok(text({ ...base, platform: "app", emergency: true }).includes("not designed for emergencies"));
  assert.ok(heads({ ...base, platform: "website", emergency: true }).includes("Not for Emergency Use"));
  assert.ok(!text({ ...base, platform: "app" }).includes("not designed for emergencies"));
});

test("governing law is optional and follows the jurisdiction", () => {
  assert.ok(!heads(base).includes("Governing Law"));
  assert.ok(text({ ...base, governingLaw: true }).includes("governed by the laws of India"));
  assert.ok(text({ ...base, governingLaw: true, jurisdiction: "us-newyork" }).includes("State of New York"));
});

test("liability clause keeps the consumer carve-out", () => {
  assert.ok(text(base).includes("cannot be excluded or limited by law"));
});

test("blank form uses bracketed blanks", () => {
  const t = text(DEFAULT_DISCLAIMER_INPUT);
  assert.ok(t.includes("[Legal business name]") && t.includes("[Website address]") && t.includes("[Contact email]") && t.includes("[Effective date]"));
});
