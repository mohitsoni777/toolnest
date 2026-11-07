import type { DocBlock } from "@/lib/doc-blocks";
import { fill, longDate, money, moneyWithWords, plural, spell, splitLines, trimStop } from "../../_shared/legal-p0-1/format";
import { resolveJurisdiction } from "../../_shared/legal-p0-1/jurisdiction";

export type OfferEmploymentType = "full-time" | "part-time" | "fixed-term";
export type OfferPayBasis = "annual" | "monthly" | "hourly";
export type OfferPayFrequency = "monthly" | "semi-monthly" | "biweekly";
export type OfferWorkMode = "onsite" | "hybrid" | "remote";

export interface OfferInput {
  companyName: string;
  companyAddress: string;
  companyEmail: string;
  signerName: string;
  signerTitle: string;
  candidateName: string;
  candidateAddress: string;
  letterDate: string;
  jobTitle: string;
  department: string;
  reportsTo: string;
  employmentType: OfferEmploymentType;
  joiningDate: string;
  /** Fixed-term offers only. */
  endDate: string;
  workMode: OfferWorkMode;
  workLocation: string;
  hoursPerWeek: number;
  probationMonths: number;
  noticeDays: number;
  currency: string;
  payBasis: OfferPayBasis;
  salary: number | null;
  payFrequency: OfferPayFrequency;
  variablePay: boolean;
  variableText: string;
  joiningBonus: boolean;
  joiningBonusAmount: number | null;
  joiningBonusRepayMonths: number;
  equityText: string;
  relocationText: string;
  benefits: string;
  annualLeaveDays: number;
  verifyDocuments: boolean;
  backgroundCheck: boolean;
  referenceCheck: boolean;
  signAgreements: boolean;
  agreementToFollow: boolean;
  acceptBy: string;
  /** Governing-law picker value; it decides at-will and work-eligibility wording. */
  jurisdiction: string;
  customLaw: string;
}

export const DEFAULT_OFFER_INPUT: OfferInput = {
  companyName: "",
  companyAddress: "",
  companyEmail: "",
  signerName: "",
  signerTitle: "",
  candidateName: "",
  candidateAddress: "",
  letterDate: "",
  jobTitle: "",
  department: "",
  reportsTo: "",
  employmentType: "full-time",
  joiningDate: "",
  endDate: "",
  workMode: "onsite",
  workLocation: "",
  hoursPerWeek: 40,
  probationMonths: 3,
  noticeDays: 30,
  currency: "INR",
  payBasis: "annual",
  salary: null,
  payFrequency: "monthly",
  variablePay: false,
  variableText: "",
  joiningBonus: false,
  joiningBonusAmount: null,
  joiningBonusRepayMonths: 12,
  equityText: "",
  relocationText: "",
  benefits: "",
  annualLeaveDays: 20,
  verifyDocuments: true,
  backgroundCheck: true,
  referenceCheck: true,
  signAgreements: true,
  agreementToFollow: true,
  acceptBy: "",
  jurisdiction: "india",
  customLaw: "",
};

const FREQUENCY: Record<OfferPayFrequency, string> = {
  monthly: "once a month, in arrears",
  "semi-monthly": "twice a month, in arrears",
  biweekly: "every two weeks, in arrears",
};

const HONORIFIC = /^(mr|mrs|ms|mx|miss|dr|prof|shri|smt|sri|kumari)\.?$/i;

/** "Dr. Priya Rao" -> "Priya". Empty when there is no name. */
export function firstName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  while (parts.length > 1 && HONORIFIC.test(parts[0])) parts.shift();
  return parts[0] ?? "";
}

function payPhrase(i: Pick<OfferInput, "salary" | "payBasis" | "currency">): string {
  if (i.payBasis === "hourly") return `${money(i.salary, i.currency, "Pay")} per hour`;
  return `${moneyWithWords(i.salary, i.currency, "Salary")} per ${i.payBasis === "annual" ? "year" : "month"}`;
}

const TYPE_LABEL: Record<OfferEmploymentType, string> = { "full-time": "Full-time", "part-time": "Part-time", "fixed-term": "Fixed term" };

export function buildOfferLetter(i: OfferInput): { title: string; blocks: DocBlock[] } {
  const title = "Offer Letter";
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  const region = jur.region;
  const fixedTerm = i.employmentType === "fixed-term";
  const company = fill(i.companyName, "Company name");
  const role = fill(i.jobTitle, "Job title");
  const first = firstName(i.candidateName);
  const blocks: DocBlock[] = [];
  const p = (text: string) => blocks.push({ type: "p", text });
  const h3 = (text: string) => blocks.push({ type: "h3", text });
  const kv = (label: string, value: string) => blocks.push({ type: "kv", label, value });
  const li = (text: string) => blocks.push({ type: "li", text });

  blocks.push({ type: "h1", text: company });
  blocks.push({ type: "small", text: [fill(i.companyAddress, "Company address"), i.companyEmail.trim()].filter(Boolean).join("\n") });
  blocks.push({ type: "spacer", size: 8 });
  p(longDate(i.letterDate, "Date"));
  p([fill(i.candidateName, "Candidate name"), i.candidateAddress.trim()].filter(Boolean).join("\n"));
  h3(`Offer of Employment: ${role}`);
  p(`Dear ${first || "[Candidate name]"},`);
  p(
    `We are pleased to offer you the position of ${role} at ${company}. We enjoyed getting to know you during the selection process and believe your skills and experience will be a strong addition to our team. The terms of this offer are set out below.`,
  );

  // Position
  h3("Position");
  kv("Job title", role);
  if (i.department.trim()) kv("Department", i.department.trim());
  kv("Reporting to", fill(i.reportsTo, "Manager name or title"));
  kv("Employment type", TYPE_LABEL[i.employmentType] + (fixedTerm ? ` (until ${longDate(i.endDate, "End date")})` : ""));
  kv("Joining date", longDate(i.joiningDate, "Joining date"));
  const location = fill(i.workLocation, "Work location");
  kv("Place of work", i.workMode === "remote" ? `Remote, from ${location}` : i.workMode === "hybrid" ? `Hybrid, based at ${location}` : location);
  kv("Working hours", `${plural(i.hoursPerWeek, "hour")} per week`);
  if (i.probationMonths > 0) kv("Probation", plural(i.probationMonths, "month"));
  blocks.push({ type: "spacer", size: 6 });

  // Compensation
  h3("Compensation");
  p(`Your gross ${i.payBasis === "hourly" ? "wage" : "salary"} will be ${payPhrase(i)}, paid ${FREQUENCY[i.payFrequency]}. Tax and any other deductions required by law will be made from your pay.`);
  if (i.variablePay) p(`Variable pay: ${trimStop(fill(i.variableText, "Variable pay terms"))}. Variable pay depends on the plan terms and is not guaranteed.`);
  if (i.joiningBonus) {
    p(
      `Joining bonus: you will receive a one-time joining bonus of ${moneyWithWords(i.joiningBonusAmount, i.currency, "Joining bonus")}, paid with your first salary. If you resign, or your employment ends for misconduct, within ${plural(i.joiningBonusRepayMonths, "month")} of joining, you agree to repay it to the extent the law allows.`,
    );
  }
  if (i.equityText.trim()) p(`Equity: ${i.equityText.trim()}`);
  if (i.relocationText.trim()) p(`Relocation: ${i.relocationText.trim()}`);
  if (region === "india") p("Statutory benefits, such as provident fund and gratuity, will apply to you where the law provides for them.");

  // Benefits and leave
  h3("Benefits and leave");
  p(`You will be entitled to ${plural(i.annualLeaveDays, "day")} of paid annual leave each year, plus the public holidays that ${company} observes. You will also receive:`);
  const benefits = splitLines(i.benefits);
  if (benefits.length > 0) for (const b of benefits) li(b);
  else li("The benefits described in the company policies that apply to your role");
  blocks.push({ type: "spacer", size: 6 });

  // Conditions
  const conditions: string[] = [];
  if (i.verifyDocuments) {
    conditions.push(
      region === "us"
        ? "Proof that you are eligible to work in the United States, using the documents the law requires, within the time the law allows"
        : "Verification of your identity, qualifications and previous employment, including your relieving or experience letters",
    );
  }
  if (i.backgroundCheck) conditions.push("A satisfactory background check, carried out with your consent and as the law allows");
  if (i.referenceCheck) conditions.push("Satisfactory references from your previous employers or other referees");
  if (i.signAgreements) conditions.push("Your signing the company's confidentiality and intellectual property terms and acknowledging its policies");
  if (conditions.length > 0) {
    h3("Conditions of this offer");
    p("This offer depends on the following being completed to our satisfaction before or on your joining date:");
    for (const c of conditions) li(c);
    blocks.push({ type: "spacer", size: 6 });
    p("We may withdraw this offer if any of them is not met, or if information you gave us turns out to be untrue.");
  }

  // Employment terms
  h3("Terms of employment");
  if (i.probationMonths > 0) {
    p(`Your first ${plural(i.probationMonths, "month")} of employment are a probation period, after which your confirmation will be communicated to you in writing.`);
  }
  if (region === "us" && !fixedTerm) {
    p("Your employment will be “at will”: you or the company may end it at any time, with or without cause or notice. This letter is not a contract of employment for any fixed period.");
  } else if (fixedTerm) {
    p(`Your employment is for a fixed term and ends on ${longDate(i.endDate, "End date")}, unless it is extended in writing or ended earlier under its terms. Either side may end it earlier by giving ${spell(i.noticeDays, "day")}' written notice.`);
  } else {
    p(`After probation, either you or ${company} may end your employment by giving ${spell(i.noticeDays, "day")}' written notice. The notice period may be shortened or paid in place of notice if both sides agree.`);
  }
  if (i.agreementToFollow) {
    p("The detailed terms of your employment will be set out in an employment agreement, which you will be asked to sign on or before your joining date. If this letter and that agreement differ, the agreement applies.");
  }
  p(`This offer is governed by ${jur.law}.`);

  // Acceptance and close
  h3("Next steps");
  const contact = i.companyEmail.trim() ? ` at ${i.companyEmail.trim()}` : "";
  p(`To accept this offer, please sign the acceptance below and return a copy by ${longDate(i.acceptBy, "Acceptance deadline")}, after which the offer lapses. If you have any questions, please contact ${fill(i.signerName, "Contact name")}${contact}.`);
  p(`We are excited about the possibility of you joining ${company} and look forward to hearing from you.`);
  p("Sincerely,");
  blocks.push({ type: "spacer", size: 24 });
  p([fill(i.signerName, "Signer name"), fill(i.signerTitle, "Signer title"), company].join("\n"));

  blocks.push({ type: "hr" });
  h3("Acceptance of offer");
  p(`I, ${fill(i.candidateName, "Candidate name")}, accept this offer of employment with ${company} on the terms in this letter, and confirm that I will join on ${longDate(i.joiningDate, "Joining date")}.`);
  blocks.push({ type: "spacer", size: 8 });
  kv("Signature", "______________________________");
  kv("Name", fill(i.candidateName, "Candidate name"));
  kv("Date", "______________________");
  return { title, blocks };
}
