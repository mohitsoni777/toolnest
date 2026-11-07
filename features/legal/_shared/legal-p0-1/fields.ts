import type { FieldDef, Values } from "@/components/tool-kit";
import { CURRENCY_OPTIONS } from "./format";
import { JURISDICTION_OPTIONS, type DisputeMethod } from "./jurisdiction";
import type { LawInput, PartyInput } from "./types";

export type { LawInput, PartyInput } from "./types";

/** Form-field factories and readers shared by the legal generators. Used by index.tsx files only. */

const text = (v: Values, key: string): string => (typeof v[key] === "string" ? (v[key] as string).trim() : "");

export function currencyField(opts: { showIf?: (v: Values) => boolean; key?: string; label?: string; default?: string } = {}): FieldDef {
  return {
    type: "select",
    key: opts.key ?? "currency",
    label: opts.label ?? "Currency",
    default: opts.default ?? "INR",
    options: CURRENCY_OPTIONS.map((c) => ({ value: c.value, label: c.label })),
    showIf: opts.showIf,
  };
}

/** Name, address and (optionally) email fields for one party. Keys: <prefix>, <prefix>Address, <prefix>Email. */
export function partyFields(p: {
  prefix: string;
  heading: string;
  nameLabel: string;
  namePlaceholder?: string;
  addressPlaceholder?: string;
  email?: boolean;
  nameHint?: string;
  showIf?: (v: Values) => boolean;
}): FieldDef[] {
  const fields: FieldDef[] = [
    { type: "heading", key: `${p.prefix}-heading`, label: p.heading, showIf: p.showIf },
    { type: "text", key: p.prefix, label: p.nameLabel, hint: p.nameHint, placeholder: p.namePlaceholder ?? "Full legal name", optional: true, showIf: p.showIf },
    { type: "text", key: `${p.prefix}Address`, label: "Address", placeholder: p.addressPlaceholder ?? "Street, city, state, country", optional: true, showIf: p.showIf },
  ];
  if (p.email) fields.push({ type: "text", key: `${p.prefix}Email`, label: "Email for notices", placeholder: "name@example.com", optional: true, showIf: p.showIf });
  return fields;
}

/** Signer name and title fields for each party. Keys: <prefix>Signer, <prefix>SignerTitle. */
export function signerFields(parties: { prefix: string; label: string }[], opts: { showIf?: (v: Values) => boolean } = {}): FieldDef[] {
  const fields: FieldDef[] = [
    { type: "heading", key: "signers-heading", label: "Signatories (optional)", hint: "Names printed under the signature lines. Leave empty to print blank lines.", showIf: opts.showIf },
  ];
  for (const p of parties) {
    fields.push(
      { type: "text", key: `${p.prefix}Signer`, label: `${p.label} - signer name`, optional: true, showIf: opts.showIf },
      { type: "text", key: `${p.prefix}SignerTitle`, label: "Signer title", optional: true, showIf: opts.showIf },
    );
  }
  return fields;
}

export function readParty(v: Values, prefix: string): PartyInput {
  return {
    name: text(v, prefix),
    address: text(v, `${prefix}Address`),
    email: text(v, `${prefix}Email`),
    signer: text(v, `${prefix}Signer`),
    signerTitle: text(v, `${prefix}SignerTitle`),
  };
}

/** Governing law, venue and dispute-resolution method. */
export function lawFields(opts: { showIf?: (v: Values) => boolean; venuePlaceholder?: string; defaultDisputes?: DisputeMethod } = {}): FieldDef[] {
  return [
    { type: "heading", key: "law-heading", label: "Governing law and disputes", showIf: opts.showIf },
    { type: "select", key: "jurisdiction", label: "Governing law", default: "india", options: JURISDICTION_OPTIONS, showIf: opts.showIf },
    {
      type: "text",
      key: "customLaw",
      label: "Governing law (other)",
      placeholder: "e.g. Ireland",
      optional: true,
      showIf: (v) => v.jurisdiction === "other" && (opts.showIf ? opts.showIf(v) : true),
    },
    { type: "text", key: "venue", label: "Courts or arbitration seat (city)", placeholder: opts.venuePlaceholder ?? "Mumbai", optional: true, showIf: opts.showIf },
    {
      type: "select",
      key: "disputes",
      label: "Dispute resolution",
      default: opts.defaultDisputes ?? "courts",
      options: [
        { value: "courts", label: "Courts" },
        { value: "mediation", label: "Mediation first, then courts" },
        { value: "arbitration", label: "Binding arbitration" },
      ],
      showIf: opts.showIf,
    },
  ];
}

export function readLaw(v: Values): LawInput {
  const method = text(v, "disputes");
  return {
    jurisdiction: text(v, "jurisdiction") || "india",
    customLaw: text(v, "customLaw"),
    venue: text(v, "venue"),
    disputes: method === "arbitration" || method === "mediation" ? method : "courts",
  };
}
