"use client";

import { GeneratorTool, bool, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { JURISDICTION_OPTIONS } from "../../_shared/legal-p0-1/jurisdiction";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { ADVICE_TYPES, DEFAULT_DISCLAIMER_INPUT as D, PLATFORMS, buildDisclaimer, type AdviceType, type DisclaimerInput, type Platform } from "./logic";

const PLATFORM_VALUES = PLATFORMS.map((p) => p.value) as readonly Platform[];

const ADVICE_FIELDS: Record<AdviceType, string> = {
  general: "General: not professional advice",
  legal: "Legal information (not a law firm)",
  medical: "Medical or health information",
  fitness: "Fitness and nutrition",
  financial: "Financial or investment information",
  tax: "Tax or accounting information",
};

const fields: FieldDef[] = [
  { type: "heading", key: "h-business", label: "Your business" },
  { type: "text", key: "businessName", label: "Website or business name", optional: true, placeholder: "Fit Daily" },
  { type: "text", key: "legalName", label: "Legal owner (if different)", optional: true, placeholder: "Fit Daily Media LLP" },
  { type: "text", key: "website", label: "Website address", optional: true, placeholder: "https://www.example.com" },
  { type: "text", key: "contactEmail", label: "Contact email", optional: true, placeholder: "hello@example.com" },
  { type: "date", key: "effectiveDate", label: "Effective date", default: "today", optional: true },
  {
    type: "segmented",
    key: "platform",
    label: "What is the disclaimer for?",
    default: D.platform,
    width: "full",
    options: PLATFORMS.map((p) => ({ value: p.value, label: p.label })),
  },

  { type: "heading", key: "h-core", label: "Core disclaimers" },
  { type: "toggle", key: "general", label: "General information and no warranties", default: D.general, width: "full" },
  { type: "toggle", key: "liability", label: "Limitation of liability", default: D.liability, width: "full" },
  { type: "toggle", key: "externalLinks", label: "External links", default: D.externalLinks, width: "full" },
  { type: "toggle", key: "copyright", label: "Copyright and trademarks", default: D.copyright, width: "full" },

  { type: "heading", key: "h-advice", label: "Professional advice", hint: "Switch on every kind of information your content covers." },
  ...ADVICE_TYPES.map<FieldDef>((a) => ({ type: "toggle", key: `advice_${a}`, label: ADVICE_FIELDS[a], default: false, width: "full" })),

  { type: "heading", key: "h-more", label: "Marketing and content" },
  { type: "toggle", key: "results", label: "No guarantee of results or earnings", default: D.results, width: "full", hint: "For courses, coaching, business or income content." },
  { type: "toggle", key: "testimonials", label: "Testimonials and case studies", default: D.testimonials, width: "full" },
  { type: "toggle", key: "affiliate", label: "Affiliate links", default: D.affiliate, width: "full" },
  { type: "toggle", key: "sponsored", label: "Sponsored content and advertising", default: D.sponsored, width: "full" },
  { type: "toggle", key: "userContent", label: "User comments and reviews", default: D.userContent, width: "full" },
  { type: "toggle", key: "emergency", label: "Not for emergency or safety-critical use", default: D.emergency, width: "full" },
  { type: "toggle", key: "governingLaw", label: "State the governing law", default: D.governingLaw, width: "full" },
  { type: "select", key: "jurisdiction", label: "Governing law", default: D.jurisdiction, options: JURISDICTION_OPTIONS, showIf: (v) => bool(v, "governingLaw") },
  { type: "text", key: "customLaw", label: "Governing law (other)", optional: true, placeholder: "e.g. Ireland", showIf: (v) => bool(v, "governingLaw") && v.jurisdiction === "other" },
];

function toInput(v: Values): DisclaimerInput {
  return {
    businessName: str(v, "businessName").trim(),
    legalName: str(v, "legalName").trim(),
    website: str(v, "website").trim(),
    contactEmail: str(v, "contactEmail").trim(),
    effectiveDate: str(v, "effectiveDate"),
    platform: oneOf(str(v, "platform"), PLATFORM_VALUES, "website"),
    general: bool(v, "general"),
    adviceTypes: ADVICE_TYPES.filter((a) => bool(v, `advice_${a}`)),
    results: bool(v, "results"),
    testimonials: bool(v, "testimonials"),
    affiliate: bool(v, "affiliate"),
    sponsored: bool(v, "sponsored"),
    externalLinks: bool(v, "externalLinks"),
    userContent: bool(v, "userContent"),
    copyright: bool(v, "copyright"),
    emergency: bool(v, "emergency"),
    liability: bool(v, "liability"),
    governingLaw: bool(v, "governingLaw"),
    jurisdiction: str(v, "jurisdiction", D.jurisdiction),
    customLaw: str(v, "customLaw").trim(),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildDisclaimer(toInput(v)) };
}

export default function DisclaimerGenerator() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="disclaimer-generator"
      filename={(v) => `disclaimer-${slugify(str(v, "businessName") || "website")}`}
      exports={["copy", "doc", "pdf", "md", "html", "txt", "print"]}
      previewTitle="Disclaimer preview"
      disclaimer="This template is general information, not legal advice. A disclaimer cannot override the law, and rules on advertising, health and financial claims differ by country. Have a qualified lawyer review it before you publish."
    />
  );
}
