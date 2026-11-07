import { test } from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES, DEFAULT_COMPLIANCE_INPUT, buildComplianceChecklist, countItems, type ComplianceInput, type ComplianceRegion } from "./logic";

const base: ComplianceInput = { ...DEFAULT_COMPLIANCE_INPUT };
const all = (i: ComplianceInput) => buildComplianceChecklist(i);
const flat = (i: ComplianceInput) => all(i).flatMap((g) => g.items);
const titles = (i: ComplianceInput) => all(i).map((g) => g.title);
const regions: ComplianceRegion[] = ["india", "us", "uk", "eu", "global"];

test("every group has items, a category prefix and unique item text", () => {
  for (const region of regions) {
    for (const entity of ["sole", "partnership", "company"] as const) {
      const groups = all({ ...base, region, entity, contractors: true, remote: true, ecommerce: true, subscriptions: true, payments: true, children: true, software: true });
      assert.ok(groups.length > 5, `${region} ${entity}`);
      const every = new Set<string>();
      for (const g of groups) {
        assert.ok(g.items.length > 0, g.title);
        assert.ok(CATEGORIES.some((c) => g.title.startsWith(`${c.label}: `)), g.title);
        assert.equal(new Set(g.items).size, g.items.length, `${region} ${entity} ${g.title}`);
        for (const item of g.items) every.add(`${g.title}::${item}`);
      }
      assert.equal(every.size, countItems(groups));
    }
  }
});

test("categories filter the groups", () => {
  const onlyData = titles({ ...base, categories: ["data"] });
  assert.ok(onlyData.length > 0 && onlyData.every((t) => t.startsWith("Data: ")));
  assert.deepEqual(titles({ ...base, categories: [] }), []);
  const two = titles({ ...base, categories: ["business", "security"] });
  assert.ok(two.every((t) => t.startsWith("Business: ") || t.startsWith("Security: ")));
});

test("India items mention GST, PF, POSH and DPDP; the US mentions EIN, I-9 and CCPA; the UK mentions HMRC and the ICO", () => {
  const india = flat({ ...base, region: "india" }).join("\n");
  assert.ok(india.includes("GST") && india.includes("provident fund") && india.includes("POSH Act") && india.includes("Digital Personal Data Protection Act, 2023") && india.includes("Registrar of Companies"));
  const us = flat({ ...base, region: "us", entity: "sole" }).join("\n");
  assert.ok(us.includes("EIN") && us.includes("Form I-9") && us.includes("CCPA") && us.includes("sales tax"));
  const uk = flat({ ...base, region: "uk" }).join("\n");
  assert.ok(uk.includes("HMRC") && uk.includes("ICO") && uk.includes("Companies House") && uk.includes("right-to-work"));
  assert.ok(!us.includes("GST") && !uk.includes("provident fund"));
});

test("entity type changes the registration items", () => {
  const sole = flat({ ...base, region: "india", entity: "sole" }).join("\n");
  const partnership = flat({ ...base, region: "india", entity: "partnership" }).join("\n");
  const company = flat({ ...base, region: "india", entity: "company" }).join("\n");
  assert.ok(sole.includes("Udyam") && !sole.includes("partnership deed") && !sole.includes("certificate of incorporation"));
  assert.ok(partnership.includes("partnership deed") && partnership.includes("LLP agreement"));
  assert.ok(company.includes("certificate of incorporation") && company.includes("first board meeting"));
});

test("HR groups depend on employees, contractors and remote work", () => {
  const none = titles({ ...base, employees: false, contractors: false, remote: false, categories: ["hr"] });
  assert.deepEqual(none, []);
  assert.ok(titles({ ...base, categories: ["hr"] }).includes("HR: Hiring and onboarding"));
  assert.ok(titles({ ...base, categories: ["hr"], contractors: true }).includes("HR: Contractors and freelancers"));
  assert.ok(!titles({ ...base, categories: ["hr"] }).includes("HR: Contractors and freelancers"));
  assert.ok(titles({ ...base, categories: ["hr"], remote: true }).includes("HR: Remote team"));
  assert.ok(flat({ ...base, region: "us", contractors: true, employees: false, categories: ["hr"] }).join("\n").includes("Form W-9"));
  assert.ok(flat({ ...base, region: "uk", contractors: true, employees: false, categories: ["hr"] }).join("\n").includes("IR35"));
});

test("data groups follow personal data, website, children and vendor traits", () => {
  assert.deepEqual(titles({ ...base, personalData: false, website: false, categories: ["data"] }), []);
  const t = titles({ ...base, categories: ["data"], children: true });
  assert.ok(t.includes("Data: Privacy foundations") && t.includes("Data: Website, cookies and marketing") && t.includes("Data: Children's data") && t.includes("Data: Vendors and processors"));
  assert.ok(!titles({ ...base, categories: ["data"], website: false, personalData: true }).includes("Data: Website, cookies and marketing"));
  assert.ok(flat({ ...base, region: "uk", categories: ["data"] }).join("\n").includes("cookie banner"));
  assert.ok(flat({ ...base, region: "us", categories: ["data"] }).join("\n").includes("CAN-SPAM"));
  assert.ok(flat({ ...base, region: "india", categories: ["data"], children: true }).join("\n").includes("under 18"));
  assert.ok(flat({ ...base, region: "us", categories: ["data"], children: true }).join("\n").includes("COPPA"));
});

test("security groups follow payments, software, cloud and people traits", () => {
  const minimal = titles({ ...base, categories: ["security"], employees: false, contractors: false, cloud: false, software: false, payments: false });
  assert.deepEqual(minimal, ["Security: Accounts and access", "Security: Devices and software", "Security: Backups and recovery"]);
  const full = titles({ ...base, categories: ["security"], payments: true, software: true });
  assert.ok(full.includes("Security: Taking payments") && full.includes("Security: Software and cloud") && full.includes("Security: People"));
  assert.ok(flat({ ...base, categories: ["security"], payments: true }).join("\n").includes("PCI DSS"));
  assert.ok(flat({ ...base, categories: ["security"], software: true }).join("\n").includes("source code"));
  assert.ok(flat({ ...base, categories: ["security"], remote: true }).join("\n").includes("VPN"));
});

test("e-commerce and subscription items appear only when selected", () => {
  assert.ok(!titles(base).includes("Business: Selling to consumers online"));
  assert.ok(flat({ ...base, ecommerce: true }).join("\n").includes("Grievance Officer"));
  const us = flat({ ...base, region: "us", ecommerce: true, subscriptions: true }).join("\n");
  assert.ok(us.includes("automatic-renewal") && us.includes("FTC"));
  assert.ok(!flat({ ...base, region: "us", ecommerce: true, subscriptions: false }).join("\n").includes("automatic-renewal"));
});

test("a typical India company has a substantial checklist", () => {
  const n = countItems(all(base));
  assert.ok(n >= 40 && n <= 120, String(n));
});
