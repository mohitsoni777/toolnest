"use client";

import { GeneratorTool, bool, num, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { buildNda } from "./logic";

const fields: FieldDef[] = [
  {
    type: "segmented",
    key: "kind",
    label: "Agreement type",
    default: "mutual",
    width: "full",
    options: [
      { value: "mutual", label: "Mutual (both share)" },
      { value: "one-way", label: "One-way" },
    ],
  },
  { type: "heading", key: "h1", label: "Parties" },
  { type: "text", key: "partyA", label: "First party (discloser for one-way)", placeholder: "Acme Pvt Ltd" },
  { type: "text", key: "partyAAddress", label: "First party address", placeholder: "City, State, Country" },
  { type: "text", key: "partyB", label: "Second party", placeholder: "Beta LLC" },
  { type: "text", key: "partyBAddress", label: "Second party address", placeholder: "City, State, Country" },
  { type: "heading", key: "h2", label: "Terms" },
  { type: "date", key: "effectiveDate", label: "Effective date", default: "today" },
  { type: "text", key: "purpose", label: "Purpose of sharing", placeholder: "evaluating a potential business partnership" },
  { type: "number", key: "termYears", label: "Agreement term", default: 2, min: 1, max: 20, suffix: "years" },
  { type: "number", key: "survivalYears", label: "Confidentiality lasts after end", default: 3, min: 0, max: 20, suffix: "years" },
  { type: "text", key: "governingLaw", label: "Governing law", default: "India", placeholder: "India / the State of California" },
  { type: "text", key: "venue", label: "Courts of (city)", placeholder: "Mumbai" },
  { type: "toggle", key: "nonSolicit", label: "Add non-solicitation of employees", default: false, width: "full" },
  { type: "heading", key: "h3", label: "Signatories (optional)" },
  { type: "text", key: "signerA", label: "First party signer", optional: true },
  { type: "text", key: "signerATitle", label: "Title", optional: true },
  { type: "text", key: "signerB", label: "Second party signer", optional: true },
  { type: "text", key: "signerBTitle", label: "Title", optional: true },
];

function generate(v: Values): GeneratedDoc {
  const doc = buildNda({
    kind: str(v, "kind") === "one-way" ? "one-way" : "mutual",
    partyA: str(v, "partyA").trim(),
    partyAAddress: str(v, "partyAAddress").trim(),
    partyB: str(v, "partyB").trim(),
    partyBAddress: str(v, "partyBAddress").trim(),
    effectiveDate: str(v, "effectiveDate"),
    purpose: str(v, "purpose").trim(),
    termYears: num(v, "termYears", 2),
    survivalYears: num(v, "survivalYears", 3),
    governingLaw: str(v, "governingLaw").trim(),
    venue: str(v, "venue").trim(),
    nonSolicit: bool(v, "nonSolicit"),
    signerA: str(v, "signerA").trim(),
    signerATitle: str(v, "signerATitle").trim(),
    signerB: str(v, "signerB").trim(),
    signerBTitle: str(v, "signerBTitle").trim(),
  });
  return { kind: "document", ...doc };
}

export default function NdaGenerator() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="nda-generator"
      filename={(v) => `nda-${slugify(str(v, "partyA") || "draft")}-${slugify(str(v, "partyB") || "party")}`}
      exports={["copy", "doc", "pdf", "txt", "print"]}
      disclaimer="This template is general information, not legal advice. Laws differ by country and state — have a qualified lawyer review the agreement before you sign it."
    />
  );
}
