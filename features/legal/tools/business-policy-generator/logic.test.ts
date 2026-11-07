import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_POLICY_INPUT, POLICY_TITLES, buildBusinessPolicy, type PolicyInput, type PolicyType } from "./logic";

const base: PolicyInput = {
  ...DEFAULT_POLICY_INPUT,
  companyName: "Acme Technologies Pvt Ltd",
  effectiveDate: "2026-10-05",
  owner: "HR Department",
  contactEmail: "hr@acme.test",
};

const doc = (i: PolicyInput) => buildBusinessPolicy(i);
const text = (i: PolicyInput) => plainText(doc(i).blocks);
const heads = (i: PolicyInput) => clauseHeadings(doc(i).blocks).join("|");
const policies: PolicyType[] = ["remote", "security", "attendance", "conduct"];

test("each template has its title, header details, standard sections and continuous numbering", () => {
  for (const policy of policies) {
    const d = doc({ ...base, policy });
    assert.equal(d.title, POLICY_TITLES[policy]);
    const t = plainText(d.blocks);
    assert.ok(t.includes("Company: Acme Technologies Pvt Ltd") && t.includes("Policy owner: HR Department") && t.includes("Effective date: October 5, 2026"), policy);
    assert.ok(t.includes("Next review: October 5, 2027"), policy);
    const h = clauseHeadings(d.blocks);
    for (const must of ["Purpose", "Scope", "Compliance and Consequences", "Review and Changes", "Questions"]) assert.equal(h.filter((x) => x.endsWith(must)).length, 1, `${policy} ${must}`);
    assert.ok(h[h.length - 1].endsWith("Questions"), policy);
    assert.ok(h.every((x, idx) => x.startsWith(`${idx + 1}. `)), policy);
  }
});

test("scope follows who the policy applies to", () => {
  assert.ok(text(base).includes("all employees of Acme"));
  assert.ok(text({ ...base, appliesTo: "everyone" }).includes("employees, contractors and temporary workers of Acme"));
});

test("acknowledgment block is optional and review period changes the next review", () => {
  assert.ok(text(base).includes("I confirm that I have read and understood the Remote Work Policy"));
  assert.ok(!text({ ...base, acknowledgment: false }).includes("Acknowledgment"));
  assert.ok(text({ ...base, reviewMonths: 6 }).includes("Next review: April 5, 2027"));
  assert.ok(text({ ...base, effectiveDate: "" }).includes("Within 12 months of the effective date"));
  assert.throws(() => doc({ ...base, reviewMonths: 0 }), /Review period/);
});

test("remote work: eligibility, model, hours, equipment and abroad rules", () => {
  assert.ok(text({ ...base, remoteEligibility: "after-probation" }).includes("after they have completed their probation"));
  assert.ok(text({ ...base, remoteEligibility: "approval" }).includes("prior written approval"));
  assert.ok(text({ ...base, remoteEligibility: "all" }).includes("open to all roles"));
  assert.ok(text({ ...base, workModel: "hybrid", officeDays: 2 }).includes("at least 2 days each week"));
  assert.ok(text({ ...base, workModel: "fully-remote" }).includes("fully remote roles"));
  assert.ok(text({ ...base, workModel: "remote-optional" }).includes("days agreed with their manager"));
  assert.ok(text({ ...base, coreHours: "10:00 a.m. to 3:00 p.m." }).includes("core hours, which are 10:00 a.m. to 3:00 p.m."));
  assert.ok(text({ ...base, equipment: "company" }).includes("provides the laptop"));
  assert.ok(text({ ...base, equipment: "stipend", allowance: 3000 }).includes("monthly allowance of INR 3,000"));
  assert.ok(text({ ...base, equipment: "byod" }).includes("use their own devices"));
  assert.ok(text(base).includes("up to 30 days in a calendar year"));
  assert.ok(!heads({ ...base, abroad: false }).includes("Another Country") && !heads({ ...base, homeOffice: false }).includes("Workspace"));
  assert.ok(!text({ ...base, expenses: false }).includes("reimburses reasonable work-related expenses"));
});

test("security: toggles control the clauses and numbers appear in the rules", () => {
  const sec = { ...base, policy: "security" as const };
  const t = text({ ...sec, passwordLength: 14, screenLockMinutes: 3, incidentHours: 12 });
  assert.ok(t.includes("at least 14 characters") && t.includes("after 3 minutes of inactivity") && t.includes("within 12 hours"));
  assert.ok(t.includes("Multi-factor authentication") && t.includes("Data Classification") && t.includes("Backups") && t.includes("Security Awareness Training"));
  assert.ok(t.includes("encrypted") && t.includes("Only software approved") && t.includes("USB drives") && t.includes("company VPN"));
  const off = text({ ...sec, mfa: false, classification: false, backups: false, training: false, deviceEncryption: false, approvedSoftware: false, removableMedia: false, vpn: false });
  assert.ok(!off.includes("Multi-factor") && !off.includes("Data Classification") && !off.includes("Backups") && !off.includes("Security Awareness") && !off.includes("storage encrypted") && !off.includes("Only software approved") && !off.includes("USB drives") && !off.includes("company VPN"));
  assert.ok(text({ ...sec, byod: true }).includes("Personal devices may be used for work only if"));
  assert.ok(text(sec).includes("Personal devices must not be used"));
  assert.ok(text(sec).includes("policy owner (HR Department)"));
  assert.throws(() => doc({ ...sec, passwordLength: 4 }), /Minimum password length/);
});

test("attendance: hours, lateness, leave entitlements and rules", () => {
  const att = { ...base, policy: "attendance" as const };
  const t = text({ ...att, hoursPerWeek: 45, workDays: "Monday to Saturday", workHours: "9:00 a.m. to 6:00 p.m." });
  assert.ok(t.includes("45 hours, Monday to Saturday, from 9:00 a.m. to 6:00 p.m."));
  assert.ok(t.includes("more than 15 minutes") && t.includes("3 times or more in a month"));
  assert.ok(t.includes("Paid annual leave: 18 days") && t.includes("Paid sick leave: 10 days") && !t.includes("Casual leave"));
  assert.ok(text({ ...att, casualLeave: 6 }).includes("Casual leave: 6 days each year"));
  assert.ok(t.includes("seven (7) days in advance") && t.includes("three (3) consecutive days"));
  assert.ok(t.includes("Up to 5 days of unused annual leave may be carried forward") && text({ ...att, carryForward: false }).includes("does not carry forward"));
  assert.ok(heads(att).includes("Overtime") && !heads({ ...att, overtime: false }).includes("Overtime"));
  assert.ok(text({ ...att, flexible: true }).includes("Flexible start times are allowed") && !text(att).includes("Flexible start times"));
  assert.ok(text({ ...att, attendanceSystem: "the HR portal" }).includes("in the HR portal"));
  assert.ok(text({ ...att, region: "uk" }).includes("statutory minimum") && text(att).includes("labor laws"));
  assert.throws(() => doc({ ...att, hoursPerWeek: 0 }), /Working hours per week/);
});

test("conduct: regional anti-harassment wording, gifts and discipline", () => {
  const code = { ...base, policy: "conduct" as const, values: "- Integrity\n- Respect\n- Ownership" };
  const india = text({ ...code, reportingChannel: "ic@acme.test" });
  assert.ok(india.includes("Our Values") && india.includes("Integrity") && india.includes("Sexual Harassment of Women at Workplace") && india.includes("Internal Complaints Committee") && india.includes("ic@acme.test"));
  assert.ok(india.includes("Prevention of Corruption Act, 1988"));
  const us = text({ ...code, region: "us" });
  assert.ok(us.includes("equal opportunity employer") && us.includes("Foreign Corrupt Practices Act") && !us.includes("Internal Complaints Committee"));
  assert.ok(text({ ...code, region: "uk" }).includes("Equality Act 2010") && text({ ...code, region: "uk" }).includes("Bribery Act 2010"));
  assert.ok(text({ ...code, giftLimit: 2000 }).includes("worth more than INR 2,000"));
  assert.ok(text(code).includes("a modest amount set by the company"));
  assert.ok(text(code).includes("Written warning") && !text({ ...code, discipline: false }).includes("Written warning"));
  const off = heads({ ...code, harassment: false, conflicts: false, gifts: false, antiBribery: false, confidentiality: false, socialMedia: false, safety: false, substances: false, values: "" });
  assert.ok(!off.includes("Anti-Harassment") && !off.includes("Conflicts") && !off.includes("Gifts") && !off.includes("Confidentiality") && !off.includes("Social Media") && !off.includes("Health, Safety") && !off.includes("Our Values"));
  assert.ok(heads({ ...code, gifts: false, antiBribery: true }).includes("Gifts, Hospitality and Anti-Bribery"));
});

test("blank company details produce bracketed blanks", () => {
  const t = text({ ...DEFAULT_POLICY_INPUT, policy: "conduct" });
  assert.ok(t.includes("[Company name]") && t.includes("[Policy owner]") && t.includes("[Effective date]"));
});

test("user text that ends with a full stop does not produce a double period", () => {
  const att = { ...base, policy: "attendance" as const };
  const t = text({ ...att, workHours: "9:00 a.m. to 6:00 p.m.", workDays: "Monday to Friday." });
  assert.ok(t.includes("Monday to Friday, from 9:00 a.m. to 6:00 p.m. Staff on other schedules"));
  assert.ok(!t.includes(".."));
  assert.ok(text(att).includes("tell your manager as early as possible, and no later than one hour after the start of the working day. Say why you are absent and when you expect to return."));
  assert.ok(text({ ...att, absenceNotice: "" }).includes("tell your manager as early as possible. Say why"));
});
