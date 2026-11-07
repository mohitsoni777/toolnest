"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { currencyField, lawFields, partyFields, readLaw, readParty, signerFields } from "../../_shared/legal-p0-1/fields";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { DEFAULT_CONTRACT_INPUT as D, buildContract, type ContractInput, type ContractTemplate } from "./logic";

const TEMPLATES: readonly ContractTemplate[] = ["service", "business", "partnership", "sale"];
const is =
  (...t: ContractTemplate[]) =>
  (v: Values) =>
    t.includes(oneOf(str(v, "template"), TEMPLATES, "service"));
const isNot =
  (t: ContractTemplate) =>
  (v: Values) =>
    !is(t)(v);

const fields: FieldDef[] = [
  {
    type: "select",
    key: "template",
    label: "Contract template",
    default: D.template,
    width: "full",
    options: [
      { value: "service", label: "Service Contract" },
      { value: "business", label: "Business Agreement" },
      { value: "partnership", label: "Partnership Agreement" },
      { value: "sale", label: "Sale of Goods Contract" },
    ],
  },
  ...partyFields({
    prefix: "partyA",
    heading: "First party",
    nameLabel: "Name",
    namePlaceholder: "Acme Design LLP",
    nameHint: "Service Contract: the provider. Business Agreement: Party A. Partnership: Partner A. Sale: the seller.",
  }),
  ...partyFields({
    prefix: "partyB",
    heading: "Second party",
    nameLabel: "Name",
    namePlaceholder: "Beta Retail Pvt Ltd",
    nameHint: "Service Contract: the client. Business Agreement: Party B. Partnership: Partner B. Sale: the buyer.",
  }),
  { type: "date", key: "effectiveDate", label: "Effective date", default: "today", optional: true },

  // Service contract
  { type: "heading", key: "h-service", label: "Service details", showIf: is("service") },
  { type: "textarea", key: "services", label: "Services to be provided", rows: 4, optional: true, width: "full", placeholder: "e.g. Design a logo and brand guidelines, with 3 concepts and 2 rounds of revisions", showIf: is("service") },
  {
    type: "segmented",
    key: "feeType",
    label: "How the fee works",
    default: D.feeType,
    width: "full",
    options: [
      { value: "fixed", label: "Fixed fee" },
      { value: "hourly", label: "Hourly rate" },
      { value: "monthly", label: "Monthly fee" },
    ],
    showIf: is("service"),
  },
  { type: "number", key: "fee", label: "Fee amount", default: D.fee, min: 0, optional: true, hint: "The fixed fee, hourly rate or monthly fee, in the currency below.", showIf: is("service") },
  {
    type: "select",
    key: "termType",
    label: "How long it lasts",
    default: D.termType,
    options: [
      { value: "completion", label: "Until the services are complete" },
      { value: "fixed", label: "Until a fixed end date" },
      { value: "ongoing", label: "Ongoing until either party ends it" },
    ],
    showIf: is("service"),
  },
  { type: "date", key: "endDate", label: "End date", optional: true, showIf: (v) => is("service")(v) && str(v, "termType") === "fixed" },
  { type: "toggle", key: "ipToClient", label: "Client owns the deliverables once paid", default: D.ipToClient, width: "full", hint: "Off: the provider keeps ownership and licenses the work to the client.", showIf: is("service") },

  // Business agreement
  { type: "heading", key: "h-business", label: "Business details", showIf: is("business") },
  { type: "textarea", key: "purpose", label: "Business purpose", rows: 3, optional: true, width: "full", placeholder: "e.g. Co-market a meal-kit product to our combined customers", showIf: is("business") },
  { type: "textarea", key: "dutiesA", label: "Party A responsibilities", rows: 4, optional: true, hint: "One per line.", showIf: is("business") },
  { type: "textarea", key: "dutiesB", label: "Party B responsibilities", rows: 4, optional: true, hint: "One per line.", showIf: is("business") },
  { type: "number", key: "businessMonths", label: "Agreement term", default: D.businessMonths, min: 1, max: 120, suffix: "months", showIf: is("business") },
  { type: "toggle", key: "exclusive", label: "Make the agreement exclusive", default: D.exclusive, hint: "Neither party may set up a similar arrangement with someone else.", showIf: is("business") },
  { type: "toggle", key: "shareProfits", label: "Share revenue between the parties", default: D.shareProfits, showIf: is("business") },
  { type: "number", key: "shareA", label: "Party A share of revenue", default: D.shareA, min: 0, max: 100, step: 0.5, suffix: "%", hint: "Party B receives the rest.", showIf: (v) => is("business")(v) && bool(v, "shareProfits") },

  // Partnership
  { type: "heading", key: "h-partnership", label: "Partnership details", showIf: is("partnership") },
  { type: "text", key: "firmName", label: "Firm name", optional: true, placeholder: "Acme Brothers", showIf: is("partnership") },
  { type: "text", key: "place", label: "Principal place of business", optional: true, placeholder: "Pune, India", showIf: is("partnership") },
  { type: "text", key: "businessNature", label: "Nature of the business", optional: true, width: "full", placeholder: "Retail sale of stationery and office supplies", showIf: is("partnership") },
  { type: "number", key: "capitalA", label: "Partner A capital", default: D.capitalA, min: 0, optional: true, showIf: is("partnership") },
  { type: "number", key: "capitalB", label: "Partner B capital", default: D.capitalB, min: 0, optional: true, showIf: is("partnership") },
  { type: "number", key: "profitA", label: "Partner A share of profits and losses", default: D.profitA, min: 0, max: 100, step: 0.5, suffix: "%", hint: "Partner B receives the rest.", showIf: is("partnership") },
  { type: "textarea", key: "partnerDutiesA", label: "Partner A duties", rows: 3, optional: true, hint: "One per line.", showIf: is("partnership") },
  { type: "textarea", key: "partnerDutiesB", label: "Partner B duties", rows: 3, optional: true, hint: "One per line.", showIf: is("partnership") },

  // Sale of goods
  { type: "heading", key: "h-sale", label: "Goods and delivery", showIf: is("sale") },
  { type: "textarea", key: "goods", label: "Goods being sold", rows: 3, optional: true, width: "full", placeholder: "e.g. Cotton T-shirts, size M, navy blue", showIf: is("sale") },
  { type: "number", key: "quantity", label: "Quantity (units)", default: D.quantity, min: 0, optional: true, showIf: is("sale") },
  { type: "number", key: "unitPrice", label: "Price per unit", default: D.unitPrice, min: 0, optional: true, showIf: is("sale") },
  { type: "number", key: "advancePct", label: "Advance payment", default: D.advancePct, min: 0, max: 100, step: 5, suffix: "%", hint: "Paid when the contract is signed.", showIf: is("sale") },
  { type: "date", key: "deliveryDate", label: "Delivery date", optional: true, showIf: is("sale") },
  { type: "text", key: "deliveryPlace", label: "Delivery address", optional: true, width: "full", placeholder: "Warehouse 4, Hinjewadi, Pune", showIf: is("sale") },
  {
    type: "segmented",
    key: "deliveryPaidBy",
    label: "Delivery cost paid by",
    default: D.deliveryPaidBy,
    options: [
      { value: "seller", label: "Seller" },
      { value: "buyer", label: "Buyer" },
    ],
    showIf: is("sale"),
  },
  { type: "number", key: "inspectionDays", label: "Inspection period", default: D.inspectionDays, min: 1, max: 90, suffix: "days", showIf: is("sale") },
  { type: "number", key: "warrantyDays", label: "Warranty period", default: D.warrantyDays, min: 1, max: 1825, suffix: "days", showIf: is("sale") },

  // Money and options
  { type: "heading", key: "h-terms", label: "Payment and options", showIf: isNot("business") },
  currencyField({ showIf: isNot("business") }),
  { type: "number", key: "paymentDays", label: "Payment due within", default: D.paymentDays, min: 1, max: 180, suffix: "days", showIf: is("service", "sale") },
  { type: "number", key: "noticeDays", label: "Notice to end the agreement", default: D.noticeDays, min: 1, max: 365, suffix: "days", showIf: isNot("sale") },
  { type: "toggle", key: "confidentiality", label: "Add a confidentiality clause", default: D.confidentiality, width: "full", showIf: isNot("sale") },
  { type: "toggle", key: "liabilityCap", label: "Cap liability at the amount paid", default: D.liabilityCap, width: "full", hint: "Limits each party's total liability to the fees or price under this contract.", showIf: is("service", "sale") },
  { type: "toggle", key: "lateInterest", label: "Charge 1.5% monthly interest on late payments", default: D.lateInterest, width: "full", showIf: is("service", "sale") },

  ...lawFields(),
  ...signerFields(
    [
      { prefix: "partyA", label: "First party" },
      { prefix: "partyB", label: "Second party" },
    ],
    { showIf: isNot("partnership") },
  ),
];

function toInput(v: Values): ContractInput {
  const template = oneOf(str(v, "template"), TEMPLATES, "service");
  const partnership = template === "partnership";
  return {
    ...readLaw(v),
    template,
    partyA: readParty(v, "partyA"),
    partyB: readParty(v, "partyB"),
    effectiveDate: str(v, "effectiveDate"),
    currency: str(v, "currency", D.currency),
    noticeDays: num(v, "noticeDays", D.noticeDays),
    confidentiality: bool(v, "confidentiality"),
    liabilityCap: bool(v, "liabilityCap"),
    lateInterest: bool(v, "lateInterest"),
    services: str(v, "services").trim(),
    feeType: oneOf(str(v, "feeType"), ["fixed", "hourly", "monthly"] as const, "fixed"),
    fee: numOrNull(v, "fee"),
    paymentDays: num(v, "paymentDays", D.paymentDays),
    termType: oneOf(str(v, "termType"), ["completion", "fixed", "ongoing"] as const, "completion"),
    endDate: str(v, "endDate"),
    ipToClient: bool(v, "ipToClient"),
    purpose: str(v, "purpose").trim(),
    dutiesA: partnership ? str(v, "partnerDutiesA") : str(v, "dutiesA"),
    dutiesB: partnership ? str(v, "partnerDutiesB") : str(v, "dutiesB"),
    shareProfits: bool(v, "shareProfits"),
    shareA: num(v, "shareA", D.shareA),
    exclusive: bool(v, "exclusive"),
    businessMonths: num(v, "businessMonths", D.businessMonths),
    firmName: str(v, "firmName").trim(),
    businessNature: str(v, "businessNature").trim(),
    place: str(v, "place").trim(),
    capitalA: numOrNull(v, "capitalA"),
    capitalB: numOrNull(v, "capitalB"),
    profitA: num(v, "profitA", D.profitA),
    goods: str(v, "goods").trim(),
    quantity: numOrNull(v, "quantity"),
    unitPrice: numOrNull(v, "unitPrice"),
    deliveryDate: str(v, "deliveryDate"),
    deliveryPlace: str(v, "deliveryPlace").trim(),
    deliveryPaidBy: oneOf(str(v, "deliveryPaidBy"), ["seller", "buyer"] as const, "seller"),
    advancePct: num(v, "advancePct", D.advancePct),
    inspectionDays: num(v, "inspectionDays", D.inspectionDays),
    warrantyDays: num(v, "warrantyDays", D.warrantyDays),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildContract(toInput(v)) };
}

export default function ContractTemplateGenerator() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="contract-template-generator"
      filename={(v) => `${str(v, "template", "service")}-contract-${slugify(str(v, "partyA") || "draft")}-${slugify(str(v, "partyB") || "party")}`}
      exports={["copy", "doc", "pdf", "txt", "print"]}
      disclaimer="This template is general information, not legal advice. Contract law differs by country and state, and some contracts need stamp duty, notarization or registration. Have a qualified lawyer review the contract before you sign it."
    />
  );
}
