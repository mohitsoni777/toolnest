"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { currencyField, lawFields, readLaw } from "../../_shared/legal-p0-1/fields";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { DEFAULT_PARTNERSHIP_INPUT as D, buildPartnershipAgreement, type Partner, type PartnershipInput } from "./logic";

const MAX_PARTNERS = 5;
const COUNTS = ["2", "3", "4", "5"] as const;
const partnerCount = (v: Values): number => Number(oneOf(str(v, "partnerCount"), COUNTS, "2"));
const isCustom = (v: Values) => str(v, "profitMethod") === "custom";

function partnerFields(n: number): FieldDef[] {
  const show = (v: Values) => partnerCount(v) >= n;
  return [
    { type: "heading", key: `h-p${n}`, label: `Partner ${n}`, showIf: show },
    { type: "text", key: `p${n}Name`, label: "Name", optional: true, placeholder: "Full legal name", showIf: show },
    { type: "text", key: `p${n}Address`, label: "Address", optional: true, placeholder: "Street, city, state", showIf: show },
    { type: "number", key: `p${n}Capital`, label: "Capital contribution", default: null, min: 0, optional: true, showIf: show },
    {
      type: "number",
      key: `p${n}Share`,
      label: "Share of profits and losses",
      default: null,
      min: 0,
      max: 100,
      step: 0.5,
      suffix: "%",
      optional: true,
      hint: "All partners' shares must total 100%.",
      showIf: (v) => show(v) && isCustom(v),
    },
    { type: "toggle", key: `p${n}Active`, label: "Active partner (takes part in management)", default: true, width: "full", hint: "Off: a silent partner who only invests.", showIf: show },
    { type: "textarea", key: `p${n}Duties`, label: "Responsibilities", rows: 3, optional: true, width: "full", hint: "One per line.", placeholder: "Run daily operations\nManage staff", showIf: show },
  ];
}

const fields: FieldDef[] = [
  { type: "heading", key: "h-firm", label: "The firm" },
  { type: "text", key: "firmName", label: "Firm name", optional: true, placeholder: "Acme Brothers" },
  { type: "date", key: "effectiveDate", label: "Agreement date", default: "today", optional: true },
  { type: "text", key: "businessNature", label: "Nature of the business", optional: true, width: "full", placeholder: "Retail sale of stationery and office supplies" },
  { type: "text", key: "principalPlace", label: "Principal place of business", optional: true, width: "full", placeholder: "FC Road, Pune, Maharashtra, India" },
  { type: "number", key: "fixedTermYears", label: "Fixed term (optional)", default: D.fixedTermYears, min: 1, max: 99, optional: true, suffix: "years", hint: "Leave empty for a partnership with no fixed end date." },
  {
    type: "select",
    key: "partnerCount",
    label: "Number of partners",
    default: "2",
    options: COUNTS.map((c) => ({ value: c, label: `${c} partners` })),
  },
  ...Array.from({ length: MAX_PARTNERS }, (_, k) => partnerFields(k + 1)).flat(),

  { type: "heading", key: "h-money", label: "Capital and profit sharing" },
  currencyField(),
  {
    type: "segmented",
    key: "profitMethod",
    label: "Profits and losses are shared",
    default: D.profitMethod,
    width: "full",
    options: [
      { value: "equal", label: "Equally" },
      { value: "capital", label: "By capital" },
      { value: "custom", label: "Custom percentages" },
    ],
  },
  { type: "number", key: "interestOnCapital", label: "Interest on capital", default: D.interestOnCapital, min: 0, max: 50, step: 0.5, suffix: "% / year", hint: "0 means no interest. Paid only out of profits." },
  { type: "number", key: "remunerationMonthly", label: "Monthly remuneration per active partner", default: D.remunerationMonthly, min: 0, optional: true, hint: "Leave empty for none." },

  { type: "heading", key: "h-mgmt", label: "Management and accounts" },
  {
    type: "segmented",
    key: "decisionRule",
    label: "Everyday decisions",
    default: D.decisionRule,
    options: [
      { value: "majority", label: "Majority of partners" },
      { value: "unanimous", label: "All partners agree" },
    ],
  },
  { type: "number", key: "spendingLimit", label: "Consent needed above", default: D.spendingLimit, min: 0, optional: true, hint: "Any single purchase or commitment above this needs every partner's consent. Leave empty for no limit." },
  {
    type: "select",
    key: "bankSigning",
    label: "Bank withdrawals signed by",
    default: D.bankSigning,
    options: [
      { value: "any-one", label: "Any one active partner" },
      { value: "any-two", label: "Any two partners" },
      { value: "all", label: "All partners" },
    ],
  },
  {
    type: "select",
    key: "fiscalYearEnd",
    label: "Financial year ends",
    default: D.fiscalYearEnd,
    options: [
      { value: "auto", label: "Automatic (March 31 for India, otherwise December 31)" },
      { value: "mar-31", label: "March 31" },
      { value: "jun-30", label: "June 30" },
      { value: "sep-30", label: "September 30" },
      { value: "dec-31", label: "December 31" },
    ],
  },

  { type: "heading", key: "h-exit", label: "Exit and protections" },
  { type: "number", key: "noticeDays", label: "Notice to retire", default: D.noticeDays, min: 0, max: 365, suffix: "days" },
  {
    type: "select",
    key: "exitValuation",
    label: "Outgoing partner is paid",
    default: D.exitValuation,
    width: "full",
    options: [
      { value: "book", label: "Book value from the firm's accounts" },
      { value: "market", label: "Fair market value set by an independent valuer" },
      { value: "agreed", label: "An agreed amount (book value if they cannot agree)" },
    ],
  },
  { type: "number", key: "payoutMonths", label: "Paid out over", default: D.payoutMonths, min: 1, max: 60, suffix: "months", hint: "1 means a single payment." },
  { type: "toggle", key: "continueOnDeath", label: "Firm continues if a partner dies or becomes insolvent", default: D.continueOnDeath, width: "full" },
  { type: "toggle", key: "confidentiality", label: "Confidentiality clause", default: D.confidentiality, width: "full" },
  { type: "toggle", key: "postExitRestriction", label: "Outgoing partner may not compete or solicit afterwards", default: D.postExitRestriction, width: "full", hint: "Valid in India if reasonable (Partnership Act, s. 11). Void or limited in some places, such as California." },
  { type: "number", key: "postExitMonths", label: "Restriction period", default: D.postExitMonths, min: 1, max: 60, suffix: "months", showIf: (v) => bool(v, "postExitRestriction") },
  { type: "toggle", key: "witnesses", label: "Add witness lines", default: D.witnesses, width: "full", hint: "Partnership deeds are commonly witnessed by two people." },

  ...lawFields({ defaultDisputes: "arbitration" }),
];

function readPartners(v: Values): Partner[] {
  return Array.from({ length: partnerCount(v) }, (_, k) => {
    const n = k + 1;
    return {
      name: str(v, `p${n}Name`).trim(),
      address: str(v, `p${n}Address`).trim(),
      capital: numOrNull(v, `p${n}Capital`),
      share: numOrNull(v, `p${n}Share`),
      active: bool(v, `p${n}Active`),
      duties: str(v, `p${n}Duties`),
    };
  });
}

function toInput(v: Values): PartnershipInput {
  return {
    ...readLaw(v),
    firmName: str(v, "firmName").trim(),
    businessNature: str(v, "businessNature").trim(),
    principalPlace: str(v, "principalPlace").trim(),
    effectiveDate: str(v, "effectiveDate"),
    fixedTermYears: numOrNull(v, "fixedTermYears"),
    partners: readPartners(v),
    currency: str(v, "currency", D.currency),
    profitMethod: oneOf(str(v, "profitMethod"), ["equal", "capital", "custom"] as const, "equal"),
    interestOnCapital: num(v, "interestOnCapital", D.interestOnCapital),
    remunerationMonthly: numOrNull(v, "remunerationMonthly"),
    decisionRule: oneOf(str(v, "decisionRule"), ["majority", "unanimous"] as const, "majority"),
    spendingLimit: numOrNull(v, "spendingLimit"),
    bankSigning: oneOf(str(v, "bankSigning"), ["any-one", "any-two", "all"] as const, "any-two"),
    fiscalYearEnd: oneOf(str(v, "fiscalYearEnd"), ["auto", "mar-31", "jun-30", "sep-30", "dec-31"] as const, "auto"),
    noticeDays: num(v, "noticeDays", D.noticeDays),
    exitValuation: oneOf(str(v, "exitValuation"), ["book", "market", "agreed"] as const, "book"),
    payoutMonths: num(v, "payoutMonths", D.payoutMonths),
    continueOnDeath: bool(v, "continueOnDeath"),
    confidentiality: bool(v, "confidentiality"),
    postExitRestriction: bool(v, "postExitRestriction"),
    postExitMonths: num(v, "postExitMonths", D.postExitMonths),
    witnesses: bool(v, "witnesses"),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildPartnershipAgreement(toInput(v)) };
}

export default function PartnershipAgreementBuilder() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="partnership-agreement-builder"
      filename={(v) => `partnership-agreement-${slugify(str(v, "firmName") || "firm")}`}
      exports={["copy", "doc", "pdf", "txt", "print"]}
      disclaimer="This template builds a general partnership agreement, not a limited liability partnership (LLP) or company agreement. It is general information, not legal advice. Partnership, tax and stamp-duty rules differ by country and state, so have a qualified lawyer review the agreement before the partners sign it."
    />
  );
}
