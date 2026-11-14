"use client";

import { GeneratorTool, bool, num, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import type { Scope, Source } from "./logic";
import { SOURCE_LABEL, buildPlan } from "./plan";

const fields: FieldDef[] = [
  { type: "date", key: "frozenDate", label: "Date the account was frozen", default: "today" },
  { type: "date", key: "today", label: "Today's date", default: "today" },
  {
    type: "select",
    key: "scope",
    label: "What is frozen?",
    default: "unknown",
    options: [
      { value: "amount", label: "Only a specific amount (lien)" },
      { value: "whole", label: "The whole account (no debits allowed)" },
      { value: "unknown", label: "I don't know" },
    ],
  },
  { type: "number", key: "lien", label: "Disputed amount on hold", default: 0, min: 0, prefix: "₹", hint: "0 if you don't know" },
  { type: "number", key: "balance", label: "Money in your account", default: 0, min: 0, prefix: "₹", hint: "0 if you don't want to say" },
  { type: "select", key: "source", label: "Where did the suspected credit come from?", default: "unknown", width: "full", options: Object.entries(SOURCE_LABEL).map(([value, label]) => ({ value, label })) },
  { type: "toggle", key: "courtOrder", label: "A court has already passed an order about this money", default: false, width: "full" },
  { type: "heading", key: "h-letters", label: "For the letters (optional)" },
  { type: "text", key: "name", label: "Your name", optional: true },
  { type: "text", key: "bank", label: "Bank name", optional: true },
  { type: "text", key: "accountLast4", label: "Last 4 digits of account", optional: true },
  { type: "text", key: "city", label: "Branch city", optional: true },
  { type: "text", key: "complaintNo", label: "Complaint / NCRP / FIR no.", optional: true },
  { type: "text", key: "policeStation", label: "Police station that asked for the freeze", optional: true },
];

function generate(v: Values): GeneratedDoc {
  const { blocks, error } = buildPlan({
    frozenDate: str(v, "frozenDate"),
    today: str(v, "today"),
    scope: str(v, "scope") as Scope,
    lien: num(v, "lien"),
    balance: num(v, "balance"),
    courtOrder: bool(v, "courtOrder"),
    source: str(v, "source") as Source,
    name: str(v, "name"),
    bank: str(v, "bank"),
    accountLast4: str(v, "accountLast4").replace(/\D/g, "").slice(-4),
    city: str(v, "city"),
    complaintNo: str(v, "complaintNo"),
    policeStation: str(v, "policeStation"),
  });
  if (error) return { kind: "text", title: "Check your details", text: error };
  return { kind: "document", title: "Frozen account plan", blocks };
}

export default function FrozenBankAccountHelp() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="fraud-frozen-account"
      filename="frozen-account-plan"
      exports={["copy", "pdf", "doc", "print"]}
      previewTitle="Your plan and letters"
      disclaimer="General information, not legal advice. For large amounts or if the police do not respond, consult a lawyer."
    />
  );
}
