import type { DocBlock } from "@/lib/doc-blocks";
import { EMPTY_PARTY, type LawInput, type PartyInput } from "../../_shared/legal-p0-1/types";
import { DEFAULT_BUSINESS_AGREEMENT_INPUT, buildBusinessAgreement, type AgreementType } from "../business-agreement-generator/logic";
import { DEFAULT_POLICY_INPUT, buildBusinessPolicy, type PolicyRegion, type PolicyType } from "../business-policy-generator/logic";
import { DEFAULT_CONTRACT_INPUT, buildContract } from "../contract-template-generator/logic";
import { DEFAULT_DISCLAIMER_INPUT, buildDisclaimer } from "../disclaimer-generator/logic";
import { DEFAULT_EMPLOYMENT_INPUT, buildEmploymentAgreement } from "../employment-agreement-template/logic";
import { DEFAULT_FREELANCE_INPUT, buildFreelanceAgreement } from "../freelance-agreement-builder/logic";
import { DEFAULT_OFFER_INPUT, buildOfferLetter } from "../offer-letter-generator/logic";
import { DEFAULT_PARTNERSHIP_INPUT, buildPartnershipAgreement } from "../partnership-agreement-builder/logic";
import { DEFAULT_PRIVACY_INPUT, buildPrivacyPolicy } from "../privacy-policy-generator/logic";
import { DEFAULT_REFUND_INPUT, buildRefundPolicy } from "../refund-policy-generator/logic";
import { DEFAULT_SERVICE_INPUT, buildServiceAgreement } from "../service-agreement-builder/logic";
import { DEFAULT_TERMS_INPUT, buildTerms } from "../terms-and-conditions-generator/logic";

/** The company details the workspace keeps, used to fill templates. */
export interface TemplateProfile {
  companyName: string;
  companyAddress: string;
  contactEmail: string;
  jurisdiction: string;
  customLaw: string;
  venue: string;
  currency: string;
}

export interface TemplateContext {
  profile: TemplateProfile;
  /** yyyy-mm-dd */
  today: string;
}

export interface WorkspaceTemplate {
  id: string;
  module: "contracts" | "policies" | "agreements";
  name: string;
  description: string;
  build: (c: TemplateContext) => { title: string; blocks: DocBlock[] };
}

const company = (p: TemplateProfile): PartyInput => ({ ...EMPTY_PARTY, name: p.companyName.trim(), address: p.companyAddress.trim(), email: p.contactEmail.trim() });
const law = (p: TemplateProfile): LawInput => ({ jurisdiction: p.jurisdiction, customLaw: p.customLaw.trim(), venue: p.venue.trim(), disputes: "courts" });

export function policyRegion(jurisdiction: string): PolicyRegion {
  if (jurisdiction === "india") return "india";
  if (jurisdiction.startsWith("us-")) return "us";
  if (jurisdiction === "uk-england") return "uk";
  return "other";
}

const policy = (kind: PolicyType) => (c: TemplateContext) =>
  buildBusinessPolicy({ ...DEFAULT_POLICY_INPUT, policy: kind, companyName: c.profile.companyName.trim(), contactEmail: c.profile.contactEmail.trim(), effectiveDate: c.today, currency: c.profile.currency, region: policyRegion(c.profile.jurisdiction) });

const agreement = (type: AgreementType, companyIsB = false) => (c: TemplateContext) =>
  buildBusinessAgreement({
    ...DEFAULT_BUSINESS_AGREEMENT_INPUT,
    ...law(c.profile),
    type,
    partyA: companyIsB ? EMPTY_PARTY : company(c.profile),
    partyB: companyIsB ? company(c.profile) : EMPTY_PARTY,
    effectiveDate: c.today,
    currency: c.profile.currency,
  });

export const TEMPLATES: WorkspaceTemplate[] = [
  {
    id: "service-contract",
    module: "contracts",
    name: "Service contract (short)",
    description: "A basic contract for one party doing work for another. Your company is the provider.",
    build: (c) => buildContract({ ...DEFAULT_CONTRACT_INPUT, ...law(c.profile), template: "service", partyA: company(c.profile), effectiveDate: c.today, currency: c.profile.currency }),
  },
  {
    id: "service-agreement",
    module: "contracts",
    name: "Service agreement (full)",
    description: "A detailed business service agreement with fees, renewal, change control and liability. Your company is the provider.",
    build: (c) => buildServiceAgreement({ ...DEFAULT_SERVICE_INPUT, ...law(c.profile), provider: company(c.profile), effectiveDate: c.today, currency: c.profile.currency }),
  },
  {
    id: "freelance-agreement",
    module: "contracts",
    name: "Freelance agreement",
    description: "Scope, deliverables, payment, IP and termination for hiring a freelancer. Your company is the client.",
    build: (c) => buildFreelanceAgreement({ ...DEFAULT_FREELANCE_INPUT, ...law(c.profile), client: company(c.profile), effectiveDate: c.today, currency: c.profile.currency }),
  },
  {
    id: "sale-of-goods",
    module: "contracts",
    name: "Sale of goods contract",
    description: "Price, delivery, inspection and warranty for selling products. Your company is the seller.",
    build: (c) => buildContract({ ...DEFAULT_CONTRACT_INPUT, ...law(c.profile), template: "sale", partyA: company(c.profile), effectiveDate: c.today, currency: c.profile.currency }),
  },
  {
    id: "employment-agreement",
    module: "contracts",
    name: "Employment agreement",
    description: "Position, pay, probation, leave, policies and termination. Your company is the employer.",
    build: (c) => buildEmploymentAgreement({ ...DEFAULT_EMPLOYMENT_INPUT, ...law(c.profile), employer: company(c.profile), effectiveDate: c.today, currency: c.profile.currency }),
  },
  {
    id: "offer-letter",
    module: "contracts",
    name: "Offer letter",
    description: "A job offer with role, pay, joining date, conditions and an acceptance slip.",
    build: (c) =>
      buildOfferLetter({
        ...DEFAULT_OFFER_INPUT,
        companyName: c.profile.companyName.trim(),
        companyAddress: c.profile.companyAddress.trim(),
        companyEmail: c.profile.contactEmail.trim(),
        letterDate: c.today,
        currency: c.profile.currency,
        jurisdiction: c.profile.jurisdiction,
        customLaw: c.profile.customLaw.trim(),
      }),
  },
  { id: "policy-remote", module: "policies", name: "Remote work policy", description: "Eligibility, hours, equipment, security and rules for working remotely.", build: policy("remote") },
  { id: "policy-security", module: "policies", name: "Information security policy", description: "Access, passwords, devices, phishing, incidents and training.", build: policy("security") },
  { id: "policy-attendance", module: "policies", name: "Attendance and leave policy", description: "Working hours, lateness, absence and leave entitlements.", build: policy("attendance") },
  { id: "policy-conduct", module: "policies", name: "Code of conduct", description: "Standards of behavior, anti-harassment, conflicts, gifts and reporting concerns.", build: policy("conduct") },
  {
    id: "policy-privacy",
    module: "policies",
    name: "Privacy policy",
    description: "What personal data your website or app collects and how it is used and protected.",
    build: (c) => {
      const j = c.profile.jurisdiction;
      return buildPrivacyPolicy({
        ...DEFAULT_PRIVACY_INPUT,
        businessName: c.profile.companyName.trim(),
        legalName: c.profile.companyName.trim(),
        contactEmail: c.profile.contactEmail.trim(),
        address: c.profile.companyAddress.trim(),
        effectiveDate: c.today,
        dpdp: j === "india",
        ccpa: j === "us-california",
        gdpr: j === "uk-england" || j === "other",
      });
    },
  },
  {
    id: "policy-terms",
    module: "policies",
    name: "Terms and conditions",
    description: "Website terms covering use, restrictions, intellectual property and liability.",
    build: (c) =>
      buildTerms({ ...DEFAULT_TERMS_INPUT, ...law(c.profile), businessName: c.profile.companyName.trim(), legalName: c.profile.companyName.trim(), contactEmail: c.profile.contactEmail.trim(), address: c.profile.companyAddress.trim(), effectiveDate: c.today, currency: c.profile.currency }),
  },
  {
    id: "policy-refund",
    module: "policies",
    name: "Refund policy",
    description: "Eligibility, process and exceptions for refunds and returns.",
    build: (c) => buildRefundPolicy({ ...DEFAULT_REFUND_INPUT, businessName: c.profile.companyName.trim(), legalName: c.profile.companyName.trim(), contactEmail: c.profile.contactEmail.trim(), address: c.profile.companyAddress.trim(), effectiveDate: c.today }),
  },
  {
    id: "policy-disclaimer",
    module: "policies",
    name: "Website disclaimer",
    description: "General information, external links, copyright and limitation of liability.",
    build: (c) => buildDisclaimer({ ...DEFAULT_DISCLAIMER_INPUT, businessName: c.profile.companyName.trim(), legalName: c.profile.companyName.trim(), contactEmail: c.profile.contactEmail.trim(), effectiveDate: c.today, jurisdiction: c.profile.jurisdiction, customLaw: c.profile.customLaw.trim() }),
  },
  { id: "agreement-collaboration", module: "agreements", name: "Business collaboration agreement", description: "Objectives, responsibilities, governance and costs for working together.", build: agreement("collaboration") },
  { id: "agreement-referral", module: "agreements", name: "Referral and commission agreement", description: "Commission for introducing customers. Your company pays the commission.", build: agreement("referral", true) },
  { id: "agreement-reseller", module: "agreements", name: "Reseller agreement", description: "Appointing a reseller with discount, territory and warranty. Your company is the supplier.", build: agreement("reseller") },
  { id: "agreement-supply", module: "agreements", name: "Supply agreement", description: "Prices, delivery, inspection and warranty for ongoing supply. Your company is the supplier.", build: agreement("supply") },
  { id: "agreement-mou", module: "agreements", name: "Memorandum of understanding", description: "A mostly non-binding record of intentions before a definitive agreement.", build: agreement("mou") },
  {
    id: "agreement-partnership",
    module: "agreements",
    name: "Partnership agreement or deed",
    description: "Partners, capital, profit sharing, management, exit and dissolution.",
    build: (c) => buildPartnershipAgreement({ ...DEFAULT_PARTNERSHIP_INPUT, ...law(c.profile), firmName: c.profile.companyName.trim(), principalPlace: c.profile.companyAddress.trim(), effectiveDate: c.today, currency: c.profile.currency, disputes: "arbitration" }),
  },
];

export function templatesFor(module: WorkspaceTemplate["module"]): WorkspaceTemplate[] {
  return TEMPLATES.filter((t) => t.module === module);
}

export function buildTemplate(id: string, ctx: TemplateContext): { title: string; blocks: DocBlock[] } | null {
  const t = TEMPLATES.find((x) => x.id === id);
  return t ? t.build(ctx) : null;
}
