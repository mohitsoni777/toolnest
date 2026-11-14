"use client";

import { GeneratorTool, bool, num, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { Alert } from "@/components/ui";
import type { AccountType, FraudType } from "./logic";
import { TYPE_LABEL, buildPlan } from "./plan";

const fields: FieldDef[] = [
  { type: "select", key: "type", label: "What happened?", default: "upi", width: "full", options: Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label })) },
  {
    type: "toggle",
    key: "youApproved",
    label: "I entered the PIN/OTP or sent the money myself because I was tricked",
    default: false,
    width: "full",
    showIf: (v) => ["upi", "card", "netbanking", "sim-swap"].includes(str(v, "type")),
  },
  { type: "number", key: "amount", label: "Amount lost", default: 20000, min: 0, prefix: "₹" },
  { type: "date", key: "fraudDate", label: "Date of the fraud", default: "today" },
  { type: "date", key: "today", label: "Today's date", default: "today" },
  { type: "date", key: "bankReportDate", label: "Date you told the bank", optional: true, hint: "Leave empty if you have not told the bank yet" },
  {
    type: "select",
    key: "account",
    label: "Account type",
    default: "savings",
    options: [
      { value: "basic", label: "Basic savings (BSBD / Jan Dhan)" },
      { value: "savings", label: "Savings account" },
      { value: "current", label: "Current / business account" },
    ],
  },
  { type: "toggle", key: "creditAbove5L", label: "Credit card with a limit above ₹5 lakh", default: false, showIf: (v) => str(v, "type") === "card" },
  { type: "heading", key: "h-letter", label: "For the bank letter (optional)" },
  { type: "text", key: "name", label: "Your name", optional: true },
  { type: "text", key: "bank", label: "Bank name", optional: true, placeholder: "State Bank of India" },
  { type: "text", key: "accountLast4", label: "Last 4 digits of account", optional: true, placeholder: "1234" },
  { type: "text", key: "txnRef", label: "Transaction reference / UTR", optional: true },
  { type: "text", key: "ackNo", label: "1930 / NCRP acknowledgement no.", optional: true },
  { type: "text", key: "city", label: "Branch city", optional: true },
];

function generate(v: Values): GeneratedDoc {
  const { blocks, error } = buildPlan({
    type: str(v, "type") as FraudType,
    youApproved: bool(v, "youApproved"),
    fraudDate: str(v, "fraudDate"),
    today: str(v, "today"),
    bankReportDate: str(v, "bankReportDate"),
    amount: num(v, "amount"),
    account: str(v, "account") as AccountType,
    creditAbove5L: bool(v, "creditAbove5L"),
    name: str(v, "name"),
    bank: str(v, "bank"),
    accountLast4: str(v, "accountLast4").replace(/\D/g, "").slice(-4),
    txnRef: str(v, "txnRef"),
    city: str(v, "city"),
    ackNo: str(v, "ackNo"),
  });
  if (error) return { kind: "text", title: "Check your details", text: error };
  return { kind: "document", title: "Cyber fraud action plan", blocks };
}

export default function CyberFraudMoneyBack() {
  return (
    <div className="flex flex-col gap-4">
      <Alert tone="error" title="Lost money just now? Call 1930 first.">
        The National Cyber Crime Helpline (1930) or cybercrime.gov.in can ask banks to hold the money before it is withdrawn. Then come back and make your plan.
      </Alert>
      <GeneratorTool
        fields={fields}
        generate={generate}
        storageKey="fraud-money-back"
        filename="cyber-fraud-action-plan"
        exports={["copy", "pdf", "doc", "print"]}
        previewTitle="Your plan"
        disclaimer="General information based on RBI rules and the MHA procedure (reported January 2026), not legal advice."
      />
    </div>
  );
}
