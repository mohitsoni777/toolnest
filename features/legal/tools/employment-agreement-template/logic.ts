import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder, type ClauseItem } from "../../_shared/legal-p0-1/builder";
import { confidentialityItems, generalItems, partyLine } from "../../_shared/legal-p0-1/clauses";
import { fill, linesOrBlank, longDate, money, moneyWithWords, plural, spell, splitLines, trimStop } from "../../_shared/legal-p0-1/format";
import { disputeItems, resolveJurisdiction } from "../../_shared/legal-p0-1/jurisdiction";
import { EMPTY_PARTY, type LawInput, type PartyInput } from "../../_shared/legal-p0-1/types";

export type WorkMode = "onsite" | "hybrid" | "remote";
export type EmploymentType = "full-time" | "part-time" | "fixed-term";
export type PayBasis = "annual" | "monthly" | "hourly";
export type PayFrequency = "monthly" | "semi-monthly" | "biweekly";
export type PolicyKey = "conduct" | "harassment" | "it" | "attendance" | "remote" | "expenses";

export const POLICY_KEYS: readonly PolicyKey[] = ["conduct", "harassment", "it", "attendance", "remote", "expenses"];

export interface EmploymentInput extends LawInput {
  employer: PartyInput;
  employee: PartyInput;
  effectiveDate: string;
  jobTitle: string;
  department: string;
  reportsTo: string;
  workLocation: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  startDate: string;
  /** Fixed-term contracts only. */
  endDate: string;
  probationMonths: number;
  probationNoticeDays: number;
  hoursPerWeek: number;
  responsibilities: string;
  exclusive: boolean;
  currency: string;
  payBasis: PayBasis;
  salary: number | null;
  payFrequency: PayFrequency;
  bonus: boolean;
  bonusText: string;
  overtimeEligible: boolean;
  annualLeaveDays: number;
  sickLeaveDays: number;
  healthInsurance: boolean;
  retirement: boolean;
  otherBenefits: string;
  policies: PolicyKey[];
  confidentiality: boolean;
  ipAssignment: boolean;
  nonSolicit: boolean;
  nonSolicitMonths: number;
  nonCompete: boolean;
  nonCompeteMonths: number;
  dataProtection: boolean;
  noticeDays: number;
}

export const DEFAULT_EMPLOYMENT_INPUT: EmploymentInput = {
  employer: EMPTY_PARTY,
  employee: EMPTY_PARTY,
  effectiveDate: "",
  jobTitle: "",
  department: "",
  reportsTo: "",
  workLocation: "",
  workMode: "onsite",
  employmentType: "full-time",
  startDate: "",
  endDate: "",
  probationMonths: 3,
  probationNoticeDays: 15,
  hoursPerWeek: 40,
  responsibilities: "",
  exclusive: true,
  currency: "INR",
  payBasis: "annual",
  salary: null,
  payFrequency: "monthly",
  bonus: false,
  bonusText: "",
  overtimeEligible: false,
  annualLeaveDays: 20,
  sickLeaveDays: 10,
  healthInsurance: true,
  retirement: true,
  otherBenefits: "",
  policies: ["conduct", "harassment", "it", "attendance"],
  confidentiality: true,
  ipAssignment: true,
  nonSolicit: false,
  nonSolicitMonths: 12,
  nonCompete: false,
  nonCompeteMonths: 6,
  dataProtection: true,
  noticeDays: 30,
  jurisdiction: "india",
  customLaw: "",
  venue: "",
  disputes: "courts",
};

const FREQUENCY_TEXT: Record<PayFrequency, string> = {
  monthly: "once a month, in arrears",
  "semi-monthly": "twice a month, in arrears",
  biweekly: "every two weeks, in arrears",
};

export function policyLabel(key: PolicyKey, region: string): string {
  switch (key) {
    case "conduct":
      return "Code of conduct and ethics";
    case "harassment":
      return region === "india" ? "Equal opportunity and prevention of sexual harassment at the workplace (POSH)" : "Equal opportunity and anti-harassment";
    case "it":
      return "IT acceptable use and information security";
    case "attendance":
      return "Attendance and leave";
    case "remote":
      return "Remote and hybrid work";
    default:
      return "Travel and expense reimbursement";
  }
}

/** A human description of the pay, e.g. "INR 12,00,000 (twelve lakh Indian rupees) per year". */
export function payText(i: Pick<EmploymentInput, "salary" | "payBasis" | "currency">): string {
  const unit = i.payBasis === "annual" ? "per year" : i.payBasis === "monthly" ? "per month" : "per hour";
  const amount = i.payBasis === "hourly" ? money(i.salary, i.currency, "Pay") : moneyWithWords(i.salary, i.currency, "Salary");
  return `${amount} ${unit}`;
}

function checkRange(value: number, min: number, max: number, label: string): void {
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(`${label} must be between ${min} and ${max}.`);
}

export function buildEmploymentAgreement(i: EmploymentInput): { title: string; blocks: DocBlock[] } {
  const title = "Employment Agreement";
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  const region = jur.region;
  const fixedTerm = i.employmentType === "fixed-term";
  const partTime = i.employmentType === "part-time";
  checkRange(i.hoursPerWeek, 1, 80, "Working hours per week");
  checkRange(i.probationMonths, 0, 12, "Probation period (months)");
  const d = new DocBuilder();

  d.title(title);
  d.p(`This ${title} (the “Agreement”) is made on ${longDate(i.effectiveDate, "Effective date")} (the “Effective Date”) between:`);
  d.partyList([partyLine(i.employer, "Employer", "Employer"), partyLine(i.employee, "Employee", "Employee")]);
  d.p("The Employer and the Employee are each a “Party” and together the “Parties”.");

  // 1. Position
  const dept = i.department.trim() ? ` in the ${i.department.trim()} department` : "";
  const location = fill(i.workLocation, "Work location");
  const place =
    i.workMode === "remote"
      ? `The Employee will normally work remotely from ${location}, and shall attend the Employer's premises or meetings when reasonably asked.`
      : i.workMode === "hybrid"
        ? `The Employee will work in a hybrid pattern based at ${location}, with days in the office and days at home as the Employer's policy and the Employee's manager set.`
        : `The Employee's place of work is ${location}. The Employer may reasonably ask the Employee to work at another location, or to travel, for business needs.`;
  d.clause("Position and Duties", [
    `The Employer employs the Employee as ${fill(i.jobTitle, "Job title")}${dept}. The Employee will report to ${fill(i.reportsTo, "Manager name or title")}.`,
    place,
    "The Employee's main responsibilities are:",
    { bullets: linesOrBlank(i.responsibilities, "Responsibilities") },
    "The Employer may reasonably change or add to these duties, consistent with the Employee's skills and role. The Employee shall carry out their duties diligently and in good faith, follow the Employer's lawful and reasonable instructions, and not do anything that would damage the Employer's reputation.",
    i.exclusive && "The Employee shall give their working time to the Employer and shall not take other paid work, or run a business that conflicts with their duties, without the Employer's prior written consent.",
  ]);

  // 2. Term and probation
  const typeText = fixedTerm
    ? `is for a fixed term and ends on ${longDate(i.endDate, "End date")}, unless it is ended earlier under this Agreement or the Parties agree in writing to extend or renew it`
    : partTime
      ? "is part-time and continues until it is ended under this Agreement"
      : "is full-time and continues until it is ended under this Agreement";
  d.clause("Term and Probation", [
    `The Employee's employment begins on ${longDate(i.startDate, "Start date")} (the “Start Date”) and ${typeText}.`,
    i.probationMonths > 0 &&
      `The first ${plural(i.probationMonths, "month")} of employment are a probation period. During probation either Party may end the employment by giving ${spell(i.probationNoticeDays, "day")}' written notice. The Employer may extend the probation period once, by written notice, if it needs more time to assess the Employee's performance. Confirmation of employment after probation will be in writing.`,
    "The Employee confirms that the information they gave about their qualifications and previous employment is true, and that the Employer may end the employment if it is found to be false.",
  ]);

  // 3. Hours
  d.clause("Working Hours", [
    `The Employee's normal working time is ${plural(i.hoursPerWeek, "hour")} a week${partTime ? ", on the days and times agreed with the Employee's manager" : ", on the days and times set by the Employer"}. The Employee may be asked to work extra hours when the job reasonably requires it.`,
    i.overtimeEligible
      ? "The Employee is eligible for overtime pay for approved hours worked beyond the normal working time, at the rate the law or the Employer's policy requires."
      : "The Employee's pay covers all the hours reasonably needed to do the job. The Employee is not entitled to overtime pay except where the law requires it.",
  ]);

  // 4. Pay
  d.clause("Salary and Payment", [
    `The Employer shall pay the Employee a gross ${i.payBasis === "hourly" ? "wage" : "salary"} of ${payText(i)}, paid ${FREQUENCY_TEXT[i.payFrequency]} by bank transfer.`,
    "The Employer shall deduct from pay the taxes and other amounts that the law requires, and any other amounts the Employee has agreed to in writing, such as repayment of an advance.",
    i.bonus && `The Employee is eligible for a bonus as follows: ${trimStop(fill(i.bonusText, "Bonus terms"))}. Any bonus is paid at the Employer's discretion unless the terms say otherwise, and the Employee must still be employed and not under notice on the payment date.`,
    "The Employer will review the Employee's pay each year. A review does not mean the pay will increase.",
    "The Employee shall promptly return any overpayment of pay or expenses, and the Employer may recover it from later payments to the extent the law allows.",
  ]);

  // 5. Benefits
  const benefitLines: string[] = [];
  if (i.healthInsurance) benefitLines.push("Health insurance, under the Employer's group or company plan");
  if (i.retirement) {
    benefitLines.push(
      region === "india"
        ? "Provident fund and other statutory retirement benefits that apply to the Employee"
        : region === "us"
          ? "Participation in the Employer's retirement savings plan, if one is offered, under the plan's terms"
          : region === "uk"
            ? "Enrollment in a workplace pension scheme, as the law requires"
            : "Participation in the Employer's retirement or pension arrangements, where they apply",
    );
  }
  benefitLines.push(...splitLines(i.otherBenefits));
  d.clause("Benefits and Expenses", [
    benefitLines.length > 0 && "The Employee is entitled to the following benefits, which are subject to the terms of the relevant plan or policy:",
    benefitLines.length > 0 && { bullets: benefitLines },
    region === "india" && "The Employee is also entitled to the statutory benefits that apply under Indian labor and social security laws, such as gratuity and employee state insurance where they apply.",
    "The Employer shall reimburse reasonable business expenses that the Employee incurred with prior approval, on receipt of valid bills and in line with the Employer's expense policy.",
  ]);

  // 6. Leave
  d.clause("Leave", [
    `The Employee is entitled to ${plural(i.annualLeaveDays, "day")} of paid annual leave in each year, plus the public holidays that the Employer observes. Leave must be approved in advance by the Employee's manager, and unused leave is carried over or paid out only as the Employer's policy or the law provides.`,
    `The Employee is entitled to ${plural(i.sickLeaveDays, "day")} of paid sick leave in each year. The Employer may ask for a medical certificate for absences of more than three (3) consecutive days.`,
    "The Employee is also entitled to maternity, paternity, parental and other leave that the law provides.",
    region === "uk" && "The Employee's total paid leave, including public holidays, will never be less than the statutory minimum.",
  ]);

  // 7. Policies
  const policyLabels = i.policies.map((k) => policyLabel(k, region));
  d.clause("Company Policies", [
    "The Employee shall follow the Employer's policies and procedures as they are in force from time to time, including those on:",
    policyLabels.length > 0 ? { bullets: policyLabels } : { bullets: ["Any other policy the Employer provides to the Employee in writing"] },
    "The Employer may update its policies. Policies are not part of the terms of this Agreement, except where this Agreement or the law says otherwise. If a policy and this Agreement conflict, this Agreement applies.",
  ]);

  if (i.confidentiality) {
    d.clause("Confidentiality", confidentialityItems({ mutual: false, discloser: "the Employer", recipient: "the Employee", years: 3 }));
  }

  if (i.ipAssignment) {
    d.clause("Intellectual Property", [
      "All inventions, works, designs, software, data and other materials that the Employee creates in the course of their employment, or using the Employer's resources or confidential information, belong to the Employer. The Employee assigns to the Employer all rights in them, worldwide and for the full term of the rights, and waives any moral rights to the extent the law allows.",
      "The Employee shall promptly tell the Employer about anything covered by this clause and shall sign the documents and do the things reasonably needed to confirm the Employer's rights.",
      "This clause does not apply to an invention that the Employee develops entirely on their own time, without using the Employer's equipment, supplies, facilities or confidential information, and that does not relate to the Employer's business or result from work done for the Employer.",
    ]);
  }

  if (i.nonSolicit || i.nonCompete) {
    const items: ClauseItem[] = [];
    if (i.nonSolicit) {
      checkRange(i.nonSolicitMonths, 1, 36, "Non-solicitation period (months)");
      items.push(
        `For ${plural(i.nonSolicitMonths, "month")} after the employment ends, the Employee shall not, directly or through others, solicit the Employer's employees to leave their jobs, or solicit the Employer's customers with whom the Employee dealt in the last twelve (12) months of employment to stop or reduce doing business with the Employer.`,
      );
    }
    if (i.nonCompete) {
      checkRange(i.nonCompeteMonths, 1, 36, "Non-compete period (months)");
      items.push(
        `For ${plural(i.nonCompeteMonths, "month")} after the employment ends, the Employee shall not work for or provide services to a business that competes with the Employer in a role similar to the Employee's role with the Employer.`,
      );
    }
    items.push("These restrictions apply only to the extent they are allowed by the law that applies to the Employee. If a court finds a restriction too broad, it shall apply to the extent the court considers reasonable.");
    d.clause("Restrictions After Employment", items);
  }

  if (i.dataProtection) {
    d.clause("Personal Data", [
      "The Employer collects and uses the Employee's personal data to manage the employment, run payroll and benefits, meet legal duties and protect its business. It shall do so in line with its employee privacy notice and the data protection law that applies.",
      "The Employee shall protect personal data of colleagues, customers and others that they handle at work, and use it only for their duties.",
    ]);
  }

  // Termination
  const usAtWill = region === "us" && !fixedTerm;
  const termination: ClauseItem[] = [];
  if (usAtWill) {
    termination.push(
      `The employment is “at will”. Either the Employee or the Employer may end it at any time, with or without cause or notice. Nothing in this Agreement guarantees employment for any period. As a courtesy, the Employee is asked to give ${spell(i.noticeDays, "day")}' notice of resignation, which the Employer may waive.`,
    );
  } else {
    termination.push(
      `After probation, either Party may end the employment by giving ${spell(i.noticeDays, "day")}' written notice. The Employer may pay the Employee salary in place of all or part of the notice period and ask the Employee not to attend work during it.${region === "uk" ? " Notice will never be less than the statutory minimum." : ""}`,
      "If the Employee does not serve the full notice period, the Employer may deduct an amount equal to the pay for the unserved part from any amount owed to the Employee, to the extent the law allows.",
    );
  }
  termination.push(
    "The Employer may end the employment immediately, without notice or payment in place of notice, for serious misconduct, such as fraud or dishonesty, theft, violence or harassment, a serious breach of this Agreement or the Employer's policies, working under the influence of drugs or alcohol, or a conviction that affects the Employee's suitability for the role, after following any process the law requires.",
    "On or before the last day of employment, the Employee shall return all of the Employer's property, including equipment, documents, keys, access cards and data, and shall help hand over their work.",
    region === "india"
      ? "The Employer shall pay all salary and statutory dues owed to the Employee up to the last working day, after deducting any amounts the Employee legally owes the Employer, within the time the law requires."
      : "The Employer shall pay all salary and other amounts owed to the Employee up to the last day of employment, within the time the law requires.",
    "Clauses that by their nature should continue after the employment ends, including those on confidentiality, intellectual property, restrictions after employment and governing law, continue to apply.",
  );
  d.clause("Termination", termination);

  if (region === "us") {
    d.clause("Eligibility to Work", ["This offer of employment depends on the Employee proving, with the documents the law requires and within the time the law allows, that they are eligible to work in the United States."]);
  }

  d.clause("Governing Law and Disputes", disputeItems({ method: i.disputes, jur, venue: i.venue }));
  d.clause("General", [
    ...generalItems().filter((x) => typeof x !== "string" || !x.startsWith("Neither Party may assign")),
    "The Employee may not assign this Agreement. The Employer may assign it to a successor to its business.",
    "Nothing in this Agreement removes any right the Employee has under the law that cannot be waived by agreement.",
  ]);

  d.p("The Employee confirms that they have read and understood this Agreement and have had the chance to take independent advice before signing it.");
  d.signatures(
    [
      { heading: `For the Employer: ${fill(i.employer.name, "Employer name")}`, name: i.employer.signer, title: i.employer.signerTitle },
      { heading: `Employee: ${fill(i.employee.name, "Employee name")}` },
    ],
    { intro: "IN WITNESS WHEREOF, the Parties have signed this Agreement as of the Effective Date." },
  );
  return { title, blocks: d.blocks };
}
