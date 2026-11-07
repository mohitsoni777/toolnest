"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { currencyField } from "../../_shared/legal-p0-1/fields";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { DEFAULT_POLICY_INPUT as D, buildBusinessPolicy, type PolicyInput, type PolicyType } from "./logic";

const POLICIES: readonly PolicyType[] = ["remote", "security", "attendance", "conduct"];
const policyOf = (v: Values): PolicyType => oneOf(str(v, "policy"), POLICIES, "remote");
const is =
  (...p: PolicyType[]) =>
  (v: Values) =>
    p.includes(policyOf(v));
const and =
  (a: (v: Values) => boolean, b: (v: Values) => boolean) =>
  (v: Values) =>
    a(v) && b(v);

const fields: FieldDef[] = [
  {
    type: "segmented",
    key: "policy",
    label: "Which policy do you need?",
    default: D.policy,
    width: "full",
    options: [
      { value: "remote", label: "Remote work" },
      { value: "security", label: "Security" },
      { value: "attendance", label: "Attendance" },
      { value: "conduct", label: "Conduct" },
    ],
  },
  { type: "heading", key: "h-company", label: "Company and policy details" },
  { type: "text", key: "companyName", label: "Company name", optional: true, placeholder: "Acme Technologies Pvt Ltd" },
  { type: "text", key: "owner", label: "Policy owner", optional: true, placeholder: "HR Department", hint: "The team or role responsible for the policy." },
  { type: "text", key: "contactEmail", label: "Contact email", optional: true, placeholder: "hr@example.com" },
  { type: "date", key: "effectiveDate", label: "Effective date", default: "today", optional: true },
  {
    type: "select",
    key: "appliesTo",
    label: "Applies to",
    default: D.appliesTo,
    options: [
      { value: "employees", label: "Employees" },
      { value: "everyone", label: "Employees, contractors and temporary workers" },
    ],
  },
  { type: "number", key: "reviewMonths", label: "Review every", default: D.reviewMonths, min: 1, max: 60, suffix: "months" },
  {
    type: "select",
    key: "region",
    label: "Country or region",
    default: D.region,
    options: [
      { value: "india", label: "India" },
      { value: "us", label: "United States" },
      { value: "uk", label: "United Kingdom" },
      { value: "other", label: "Other or general" },
    ],
    hint: "Adds the right legal references and leave wording.",
    showIf: is("attendance", "conduct"),
  },
  currencyField({ showIf: is("remote", "conduct") }),
  { type: "toggle", key: "acknowledgment", label: "Add an acknowledgment signature block", default: D.acknowledgment, width: "full" },

  // Remote work
  { type: "heading", key: "h-remote", label: "Remote work rules", showIf: is("remote") },
  {
    type: "select",
    key: "remoteEligibility",
    label: "Who can work remotely",
    default: D.remoteEligibility,
    width: "full",
    options: [
      { value: "all", label: "All roles that can be done remotely" },
      { value: "after-probation", label: "After probation" },
      { value: "approval", label: "With manager and HR approval" },
    ],
    showIf: is("remote"),
  },
  {
    type: "segmented",
    key: "workModel",
    label: "Work model",
    default: D.workModel,
    width: "full",
    options: [
      { value: "fully-remote", label: "Fully remote" },
      { value: "hybrid", label: "Hybrid" },
      { value: "remote-optional", label: "Remote some days" },
    ],
    showIf: is("remote"),
  },
  { type: "number", key: "officeDays", label: "Office days per week", default: D.officeDays, min: 1, max: 5, showIf: and(is("remote"), (v) => str(v, "workModel") === "hybrid") },
  { type: "text", key: "coreHours", label: "Core hours", default: D.coreHours, optional: true, placeholder: "11:00 a.m. to 4:00 p.m.", hint: "When staff must be reachable.", showIf: is("remote") },
  {
    type: "select",
    key: "equipment",
    label: "Equipment",
    default: D.equipment,
    options: [
      { value: "company", label: "Company provides equipment" },
      { value: "stipend", label: "Monthly allowance" },
      { value: "byod", label: "Staff use their own devices" },
    ],
    showIf: is("remote"),
  },
  { type: "number", key: "allowance", label: "Monthly allowance", default: D.allowance, min: 0, optional: true, showIf: and(is("remote"), (v) => str(v, "equipment") === "stipend") },
  { type: "toggle", key: "expenses", label: "Reimburse pre-approved work expenses", default: D.expenses, width: "full", showIf: is("remote") },
  { type: "toggle", key: "homeOffice", label: "Include home workspace health and safety", default: D.homeOffice, width: "full", showIf: is("remote") },
  { type: "toggle", key: "abroad", label: "Include rules for working from another country", default: D.abroad, width: "full", showIf: is("remote") },
  { type: "number", key: "abroadDays", label: "Days abroad allowed per year", default: D.abroadDays, min: 0, max: 365, suffix: "days", hint: "0 means never without separate approval.", showIf: and(is("remote"), (v) => bool(v, "abroad")) },

  // Security
  { type: "heading", key: "h-security", label: "Security rules", showIf: is("security") },
  { type: "number", key: "passwordLength", label: "Minimum password length", default: D.passwordLength, min: 8, max: 64, suffix: "characters", showIf: is("security") },
  { type: "number", key: "screenLockMinutes", label: "Screen lock after", default: D.screenLockMinutes, min: 1, max: 60, suffix: "minutes", showIf: is("security") },
  { type: "number", key: "incidentHours", label: "Report incidents within", default: D.incidentHours, min: 1, max: 168, suffix: "hours", showIf: is("security") },
  { type: "toggle", key: "mfa", label: "Require multi-factor authentication", default: D.mfa, width: "full", showIf: is("security") },
  { type: "toggle", key: "deviceEncryption", label: "Require encrypted devices", default: D.deviceEncryption, width: "full", showIf: is("security") },
  { type: "toggle", key: "classification", label: "Classify data (public, internal, confidential, restricted)", default: D.classification, width: "full", showIf: is("security") },
  { type: "toggle", key: "approvedSoftware", label: "Only approved software may be installed", default: D.approvedSoftware, width: "full", showIf: is("security") },
  { type: "toggle", key: "removableMedia", label: "Restrict USB drives and removable media", default: D.removableMedia, width: "full", showIf: is("security") },
  { type: "toggle", key: "byod", label: "Allow personal devices for work", default: D.byod, width: "full", showIf: is("security") },
  { type: "toggle", key: "vpn", label: "Require a VPN outside the office", default: D.vpn, width: "full", showIf: is("security") },
  { type: "toggle", key: "backups", label: "Include regular backups", default: D.backups, width: "full", showIf: is("security") },
  { type: "toggle", key: "training", label: "Require yearly security training", default: D.training, width: "full", showIf: is("security") },

  // Attendance
  { type: "heading", key: "h-attendance", label: "Hours, attendance and leave", showIf: is("attendance") },
  { type: "number", key: "hoursPerWeek", label: "Working hours per week", default: D.hoursPerWeek, min: 1, max: 80, suffix: "hours", showIf: is("attendance") },
  { type: "text", key: "workDays", label: "Working days", default: D.workDays, optional: true, showIf: is("attendance") },
  { type: "text", key: "workHours", label: "Daily working hours", default: D.workHours, optional: true, placeholder: "9:30 a.m. to 6:00 p.m.", showIf: is("attendance") },
  { type: "toggle", key: "flexible", label: "Allow flexible start times", default: D.flexible, width: "full", showIf: is("attendance") },
  { type: "text", key: "flexWindow", label: "Flexible start window", default: D.flexWindow, optional: true, placeholder: "8:00 a.m. and 10:30 a.m.", showIf: and(is("attendance"), (v) => bool(v, "flexible")) },
  { type: "number", key: "graceMinutes", label: "Grace period for lateness", default: D.graceMinutes, min: 0, max: 120, suffix: "minutes", showIf: is("attendance") },
  { type: "number", key: "lateLimit", label: "Late arrivals before action", default: D.lateLimit, min: 1, max: 31, suffix: "per month", showIf: is("attendance") },
  { type: "text", key: "absenceNotice", label: "Reporting an absence", default: D.absenceNotice, optional: true, width: "full", showIf: is("attendance") },
  { type: "number", key: "annualLeave", label: "Paid annual leave", default: D.annualLeave, min: 0, max: 60, suffix: "days / year", showIf: is("attendance") },
  { type: "number", key: "sickLeave", label: "Paid sick leave", default: D.sickLeave, min: 0, max: 60, suffix: "days / year", showIf: is("attendance") },
  { type: "number", key: "casualLeave", label: "Casual leave", default: D.casualLeave, min: 0, max: 30, suffix: "days / year", hint: "0 leaves it out.", showIf: is("attendance") },
  { type: "number", key: "leaveNoticeDays", label: "Planned leave notice", default: D.leaveNoticeDays, min: 0, max: 60, suffix: "days", showIf: is("attendance") },
  { type: "number", key: "certificateDays", label: "Medical certificate after", default: D.certificateDays, min: 1, max: 14, suffix: "days of sick leave", showIf: is("attendance") },
  { type: "toggle", key: "carryForward", label: "Allow carrying leave forward", default: D.carryForward, width: "full", showIf: is("attendance") },
  { type: "number", key: "carryForwardDays", label: "Maximum days carried forward", default: D.carryForwardDays, min: 0, max: 60, suffix: "days", showIf: and(is("attendance"), (v) => bool(v, "carryForward")) },
  { type: "toggle", key: "overtime", label: "Include overtime and time off in lieu", default: D.overtime, width: "full", showIf: is("attendance") },
  { type: "text", key: "attendanceSystem", label: "Attendance and leave system (optional)", optional: true, placeholder: "the HR portal", showIf: is("attendance") },

  // Conduct
  { type: "heading", key: "h-conduct", label: "Code of conduct sections", showIf: is("conduct") },
  { type: "textarea", key: "values", label: "Company values (optional)", rows: 4, optional: true, width: "full", hint: "One per line.", placeholder: "Integrity\nRespect\nOwnership", showIf: is("conduct") },
  { type: "text", key: "reportingChannel", label: "Where to raise concerns", optional: true, placeholder: "ethics@example.com", hint: "Also used as the Internal Complaints Committee contact in India.", showIf: is("conduct") },
  { type: "toggle", key: "harassment", label: "Respect, equal opportunity and anti-harassment", default: D.harassment, width: "full", showIf: is("conduct") },
  { type: "toggle", key: "conflicts", label: "Conflicts of interest", default: D.conflicts, width: "full", showIf: is("conduct") },
  { type: "toggle", key: "antiBribery", label: "Anti-bribery and corruption", default: D.antiBribery, width: "full", showIf: is("conduct") },
  { type: "toggle", key: "gifts", label: "Gifts and hospitality", default: D.gifts, width: "full", showIf: is("conduct") },
  { type: "number", key: "giftLimit", label: "Gift value needing approval", default: D.giftLimit, min: 0, optional: true, showIf: and(is("conduct"), (v) => bool(v, "gifts")) },
  { type: "toggle", key: "confidentiality", label: "Confidentiality", default: D.confidentiality, width: "full", showIf: is("conduct") },
  { type: "toggle", key: "socialMedia", label: "Social media and public statements", default: D.socialMedia, width: "full", showIf: is("conduct") },
  { type: "toggle", key: "safety", label: "Health and safety", default: D.safety, width: "full", showIf: is("conduct") },
  { type: "toggle", key: "substances", label: "Alcohol and drugs", default: D.substances, width: "full", showIf: is("conduct") },
  { type: "toggle", key: "discipline", label: "List the disciplinary steps", default: D.discipline, width: "full", showIf: is("conduct") },
];

function toInput(v: Values): PolicyInput {
  return {
    policy: policyOf(v),
    companyName: str(v, "companyName").trim(),
    effectiveDate: str(v, "effectiveDate"),
    appliesTo: oneOf(str(v, "appliesTo"), ["employees", "everyone"] as const, "employees"),
    owner: str(v, "owner").trim(),
    contactEmail: str(v, "contactEmail").trim(),
    reviewMonths: num(v, "reviewMonths", D.reviewMonths),
    region: oneOf(str(v, "region"), ["india", "us", "uk", "other"] as const, "india"),
    acknowledgment: bool(v, "acknowledgment"),
    currency: str(v, "currency", D.currency),
    remoteEligibility: oneOf(str(v, "remoteEligibility"), ["all", "after-probation", "approval"] as const, "after-probation"),
    workModel: oneOf(str(v, "workModel"), ["fully-remote", "hybrid", "remote-optional"] as const, "hybrid"),
    officeDays: num(v, "officeDays", D.officeDays),
    coreHours: str(v, "coreHours").trim(),
    equipment: oneOf(str(v, "equipment"), ["company", "stipend", "byod"] as const, "company"),
    allowance: numOrNull(v, "allowance"),
    expenses: bool(v, "expenses"),
    homeOffice: bool(v, "homeOffice"),
    abroad: bool(v, "abroad"),
    abroadDays: num(v, "abroadDays", D.abroadDays),
    passwordLength: num(v, "passwordLength", D.passwordLength),
    mfa: bool(v, "mfa"),
    deviceEncryption: bool(v, "deviceEncryption"),
    screenLockMinutes: num(v, "screenLockMinutes", D.screenLockMinutes),
    byod: bool(v, "byod"),
    classification: bool(v, "classification"),
    approvedSoftware: bool(v, "approvedSoftware"),
    removableMedia: bool(v, "removableMedia"),
    vpn: bool(v, "vpn"),
    backups: bool(v, "backups"),
    training: bool(v, "training"),
    incidentHours: num(v, "incidentHours", D.incidentHours),
    hoursPerWeek: num(v, "hoursPerWeek", D.hoursPerWeek),
    workDays: str(v, "workDays").trim(),
    workHours: str(v, "workHours").trim(),
    flexible: bool(v, "flexible"),
    flexWindow: str(v, "flexWindow").trim(),
    graceMinutes: num(v, "graceMinutes", D.graceMinutes),
    lateLimit: num(v, "lateLimit", D.lateLimit),
    absenceNotice: str(v, "absenceNotice").trim(),
    annualLeave: num(v, "annualLeave", D.annualLeave),
    sickLeave: num(v, "sickLeave", D.sickLeave),
    casualLeave: num(v, "casualLeave", D.casualLeave),
    leaveNoticeDays: num(v, "leaveNoticeDays", D.leaveNoticeDays),
    certificateDays: num(v, "certificateDays", D.certificateDays),
    carryForward: bool(v, "carryForward"),
    carryForwardDays: num(v, "carryForwardDays", D.carryForwardDays),
    overtime: bool(v, "overtime"),
    attendanceSystem: str(v, "attendanceSystem").trim(),
    values: str(v, "values"),
    harassment: bool(v, "harassment"),
    conflicts: bool(v, "conflicts"),
    gifts: bool(v, "gifts"),
    giftLimit: numOrNull(v, "giftLimit"),
    antiBribery: bool(v, "antiBribery"),
    confidentiality: bool(v, "confidentiality"),
    socialMedia: bool(v, "socialMedia"),
    safety: bool(v, "safety"),
    substances: bool(v, "substances"),
    reportingChannel: str(v, "reportingChannel").trim(),
    discipline: bool(v, "discipline"),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildBusinessPolicy(toInput(v)) };
}

export default function BusinessPolicyGenerator() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="business-policy-generator"
      filename={(v) => `${policyOf(v)}-policy-${slugify(str(v, "companyName") || "company")}`}
      exports={["copy", "doc", "pdf", "md", "html", "txt", "print"]}
      previewTitle="Policy preview"
      disclaimer="This template is general information, not legal advice. Workplace, labor, privacy and security rules differ by country and state, and a policy only helps if you apply it as written. Have a qualified lawyer or HR adviser review it before you roll it out."
    />
  );
}
