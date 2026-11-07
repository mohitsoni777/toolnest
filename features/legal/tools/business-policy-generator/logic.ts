import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder, type ClauseItem } from "../../_shared/legal-p0-1/builder";
import { addMonths, fill, longDate, money, plural, spell, splitLines, trimStop } from "../../_shared/legal-p0-1/format";

export type PolicyType = "remote" | "security" | "attendance" | "conduct";
export type PolicyRegion = "india" | "us" | "uk" | "other";
export type WorkModel = "fully-remote" | "hybrid" | "remote-optional";
export type RemoteEligibility = "all" | "after-probation" | "approval";
export type EquipmentMode = "company" | "stipend" | "byod";

export const POLICY_TITLES: Record<PolicyType, string> = {
  remote: "Remote Work Policy",
  security: "Information Security Policy",
  attendance: "Attendance and Leave Policy",
  conduct: "Code of Conduct",
};

export interface PolicyInput {
  policy: PolicyType;
  companyName: string;
  effectiveDate: string;
  appliesTo: "employees" | "everyone";
  owner: string;
  contactEmail: string;
  reviewMonths: number;
  region: PolicyRegion;
  acknowledgment: boolean;
  currency: string;
  // Remote work
  remoteEligibility: RemoteEligibility;
  workModel: WorkModel;
  officeDays: number;
  coreHours: string;
  equipment: EquipmentMode;
  allowance: number | null;
  expenses: boolean;
  homeOffice: boolean;
  abroad: boolean;
  abroadDays: number;
  // Security
  passwordLength: number;
  mfa: boolean;
  deviceEncryption: boolean;
  screenLockMinutes: number;
  byod: boolean;
  classification: boolean;
  approvedSoftware: boolean;
  removableMedia: boolean;
  vpn: boolean;
  backups: boolean;
  training: boolean;
  incidentHours: number;
  // Attendance
  hoursPerWeek: number;
  workDays: string;
  workHours: string;
  flexible: boolean;
  flexWindow: string;
  graceMinutes: number;
  lateLimit: number;
  absenceNotice: string;
  annualLeave: number;
  sickLeave: number;
  casualLeave: number;
  leaveNoticeDays: number;
  certificateDays: number;
  carryForward: boolean;
  carryForwardDays: number;
  overtime: boolean;
  attendanceSystem: string;
  // Conduct
  values: string;
  harassment: boolean;
  conflicts: boolean;
  gifts: boolean;
  giftLimit: number | null;
  antiBribery: boolean;
  confidentiality: boolean;
  socialMedia: boolean;
  safety: boolean;
  substances: boolean;
  reportingChannel: string;
  discipline: boolean;
}

export const DEFAULT_POLICY_INPUT: PolicyInput = {
  policy: "remote",
  companyName: "",
  effectiveDate: "",
  appliesTo: "employees",
  owner: "",
  contactEmail: "",
  reviewMonths: 12,
  region: "india",
  acknowledgment: true,
  currency: "INR",
  remoteEligibility: "after-probation",
  workModel: "hybrid",
  officeDays: 3,
  coreHours: "11:00 a.m. to 4:00 p.m.",
  equipment: "company",
  allowance: null,
  expenses: true,
  homeOffice: true,
  abroad: true,
  abroadDays: 30,
  passwordLength: 12,
  mfa: true,
  deviceEncryption: true,
  screenLockMinutes: 5,
  byod: false,
  classification: true,
  approvedSoftware: true,
  removableMedia: true,
  vpn: true,
  backups: true,
  training: true,
  incidentHours: 24,
  hoursPerWeek: 40,
  workDays: "Monday to Friday",
  workHours: "9:30 a.m. to 6:00 p.m.",
  flexible: false,
  flexWindow: "8:00 a.m. and 10:30 a.m.",
  graceMinutes: 15,
  lateLimit: 3,
  absenceNotice: "as early as possible, and no later than one hour after the start of the working day",
  annualLeave: 18,
  sickLeave: 10,
  casualLeave: 0,
  leaveNoticeDays: 7,
  certificateDays: 3,
  carryForward: true,
  carryForwardDays: 5,
  overtime: true,
  attendanceSystem: "",
  values: "",
  harassment: true,
  conflicts: true,
  gifts: true,
  giftLimit: null,
  antiBribery: true,
  confidentiality: true,
  socialMedia: true,
  safety: true,
  substances: true,
  reportingChannel: "",
  discipline: true,
};

function checkRange(value: number, min: number, max: number, label: string): void {
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(`${label} must be between ${min} and ${max}.`);
}

type Ctx = { i: PolicyInput; d: DocBuilder; company: string; staff: string; contact: string };

function remote({ i, d, company, contact }: Ctx): void {
  const eligibility: Record<RemoteEligibility, string> = {
    all: `Remote work is open to all roles at ${company} where the work can be done well away from the office.`,
    "after-probation": `Remote work is open to staff in roles where the work can be done well away from the office, after they have completed their probation period.`,
    approval: `Remote work is available in roles where the work can be done well away from the office, with the prior written approval of the staff member's manager and HR.`,
  };
  d.clause(
    "Eligibility",
    [
      eligibility[i.remoteEligibility],
      "Remote work is a work arrangement and not an entitlement. It depends on the needs of the role, the business and the individual's performance, and it does not change any other term of employment.",
    ],
    { subNumbers: false },
  );

  const model: Record<WorkModel, string> = {
    "fully-remote": "Staff in fully remote roles work from their agreed remote location. They may be asked to travel to the office or to team events from time to time, with reasonable notice.",
    hybrid: `Staff in hybrid roles work from the office for at least ${plural(i.officeDays, "day")} each week, on the days their team or manager sets, and work remotely on the other days.`,
    "remote-optional": "Staff may work remotely on days agreed with their manager, as long as their team's work is not affected. The office remains their main place of work.",
  };
  d.clause("Work Arrangements", [model[i.workModel], "Staff must work from the location recorded in their remote work agreement, and tell their manager before they change it."], { subNumbers: false });

  d.clause(
    "Working Hours and Availability",
    [
      `Staff are expected to be available during core hours, which are ${fill(i.coreHours, "Core hours")}, by chat, email or phone. Outside core hours, they may organize their time flexibly as long as their work is done and they complete the hours in their contract.`,
      "Staff should keep their calendar and chat status up to date, answer messages in a reasonable time, and attend scheduled meetings with their camera on when the meeting calls for it.",
      "Leave, overtime and breaks follow the Attendance and Leave Policy and the law in the same way as when working in the office.",
    ],
    { subNumbers: false },
  );

  const equipment: Record<EquipmentMode, string> = {
    company: `${company} provides the laptop and other equipment needed for the role. Company equipment remains the property of ${company}, must be used for work only, and must be returned when requested or when employment ends.`,
    stipend: `${company} pays a monthly allowance${i.allowance ? ` of ${money(i.allowance, i.currency)}` : ""} towards the equipment staff need to work remotely. Staff provide their own equipment, which must meet the requirements of the Information Security Policy.`,
    byod: `Staff may use their own devices for work if the devices meet the requirements of the Information Security Policy. ${company} may remove company data from a personal device when employment ends or the device is lost.`,
  };
  d.clause(
    "Equipment and Expenses",
    [
      equipment[i.equipment],
      i.expenses && `${company} reimburses reasonable work-related expenses that were approved in advance, on receipt of valid bills and in line with its expense policy.`,
    ],
    { subNumbers: false },
  );

  d.clause(
    "Security and Confidentiality",
    [
      "Staff working remotely must follow the Information Security Policy and these rules:",
      {
        bullets: [
          "use company-approved tools and accounts for work",
          "work on a secure, password-protected Wi-Fi network, and use a company VPN where it is provided",
          "lock the screen when away from the device, and do not let anyone else use a work device",
          "do not print or store confidential documents at home unless they are approved to",
          "report a lost or stolen device, or a suspected security problem, straight away",
        ],
      },
    ],
    { subNumbers: false },
  );

  if (i.homeOffice) {
    d.clause(
      "Workspace, Health and Safety",
      ["Staff should set up a safe and comfortable workspace, with suitable seating, lighting and ventilation. The company's duties for health and safety apply to remote work as far as the law provides. Staff must report any work-related injury or hazard promptly."],
      { subNumbers: false },
    );
  }

  if (i.abroad) {
    checkRange(i.abroadDays, 0, 365, "Days allowed abroad");
    d.clause(
      "Working from Another Country",
      [
        `Staff must work from the country where they are employed and have the right to work, unless HR approves otherwise in writing before they travel.${i.abroadDays > 0 ? ` Short periods of work from another country, up to ${plural(i.abroadDays, "day")} in a calendar year, may be approved on request.` : ""}`,
        "Working from another country can create tax, immigration, social security and data protection issues for the staff member and for the company, so approval may be refused or made conditional.",
      ],
      { subNumbers: false },
    );
  }

  d.clause(
    "Performance and Communication",
    [`Performance is judged on results and quality of work, not on hours online. Managers and staff should hold regular check-ins, agree clear goals, and raise problems early. Staff should contact ${contact} or their manager if remote work is not working for them.`],
    { subNumbers: false },
  );

  d.clause(
    "Changing or Ending a Remote Arrangement",
    [`${company} may change or end a remote arrangement with reasonable written notice, or immediately for performance, conduct or security reasons. Staff may ask to change their arrangement by writing to their manager.`],
    { subNumbers: false },
  );
}

function security({ i, d, company, contact }: Ctx): void {
  checkRange(i.passwordLength, 8, 64, "Minimum password length");
  checkRange(i.screenLockMinutes, 1, 60, "Screen lock time");
  checkRange(i.incidentHours, 1, 168, "Incident reporting time");

  d.clause(
    "Responsibilities",
    [
      "Everyone who uses company information or systems is responsible for protecting them.",
      "Managers make sure that their team understands and follows this policy.",
      `The policy owner (${fill(i.owner, "Policy owner")}) keeps the security controls up to date, monitors for threats, and leads the response to incidents.`,
    ],
    { subNumbers: false },
  );

  if (i.classification) {
    d.clause(
      "Data Classification",
      [
        "Company information is classified so that it can be handled in the right way:",
        {
          bullets: [
            "Public: information that is meant to be shared openly, such as published marketing material",
            "Internal: information for staff only, such as internal announcements and general procedures",
            "Confidential: information that could harm the company or others if it were exposed, such as contracts, financial data, customer data and source code",
            "Restricted: the most sensitive information, such as passwords, encryption keys, personal data of a sensitive kind and unreleased financial results, which only named people may see",
          ],
        },
        "Staff must share Confidential and Restricted information only with people who need it for their work, and must label and store it as the data owner directs.",
      ],
      { subNumbers: false },
    );
  }

  d.clause(
    "Access Control",
    [
      "Every person has their own account. Accounts and passwords must not be shared.",
      "Access is given on a need-to-know basis, with the least access needed for the job, and is reviewed regularly.",
      i.mfa && "Multi-factor authentication is required for email, remote access, cloud services and any system that holds Confidential or Restricted information.",
      "Access is removed no later than the last working day of a person who leaves, and is changed when a person changes role.",
    ],
    { subNumbers: false },
  );

  d.clause(
    "Passwords",
    [
      `Passwords must be at least ${plural(i.passwordLength, "character")} long. Longer passphrases are better.`,
      "Use a different password for every account, store them in an approved password manager, and never write them down or send them by email or chat.",
      "Change a password immediately if you think it has been exposed.",
    ],
    { subNumbers: false },
  );

  const devices: string[] = [];
  if (i.deviceEncryption) devices.push("Laptops and phones that hold company information must have their storage encrypted");
  devices.push(`Devices must lock automatically after ${plural(i.screenLockMinutes, "minute")} of inactivity and need a password, PIN or biometric to unlock`);
  devices.push("Operating systems, browsers and apps must be kept up to date, and devices must run approved security software");
  if (i.approvedSoftware) devices.push("Only software approved by the company may be installed on company devices");
  if (i.removableMedia) devices.push("USB drives and other removable media must not be used to store company information unless they are approved and encrypted");
  devices.push("A lost or stolen device must be reported straight away so that it can be locked and wiped");
  d.clause(
    "Devices and Software",
    [
      "Devices that are used for company work must meet these rules:",
      { bullets: devices },
      i.byod ? "Personal devices may be used for work only if they meet these rules, and the company may remove company data from them if the device is lost or the person leaves." : "Personal devices must not be used to store company information unless the company approves it in writing.",
    ],
    { subNumbers: false },
  );

  d.clause(
    "Email, Internet and Phishing",
    [
      "Be careful with unexpected emails, links and attachments, even when they appear to come from someone you know. Check the sender, do not click on links you do not trust, and never give out passwords or codes.",
      `Report suspicious messages to ${fill(i.contactEmail, "Security contact email")}. Company accounts and systems must not be used for illegal, offensive or harmful activity.`,
      i.vpn && "When working outside the office, use a company VPN or other approved secure connection, and avoid public Wi-Fi for Confidential or Restricted work.",
    ],
    { subNumbers: false },
  );

  d.clause(
    "Personal Data and Privacy",
    ["Personal data about customers, staff and others must be handled in line with the privacy laws that apply and the company's privacy policy. Use it only for the purpose it was collected for, share it only with people who need it, and delete it when it is no longer needed."],
    { subNumbers: false },
  );

  if (i.backups) {
    d.clause("Backups", ["Business-critical data is backed up regularly, backups are protected, and the company tests from time to time that data can be restored."], { subNumbers: false });
  }

  d.clause(
    "Reporting Incidents",
    [
      `Report any suspected security incident, such as a lost device, phishing, malware, unauthorized access or a data leak, to ${contact} within ${plural(i.incidentHours, "hour")} of finding it. Do not try to investigate it yourself or delete evidence.`,
      `${company} will investigate, limit the damage, and tell regulators and affected people where the law requires it. Reporting an incident in good faith will not lead to punishment.`,
    ],
    { subNumbers: false },
  );

  d.clause("Suppliers and Third Parties", ["Suppliers and partners that can access Confidential or Restricted information must be approved before they get access, and must agree to confidentiality and security terms that are at least as strong as this policy."], { subNumbers: false });

  if (i.training) {
    d.clause("Security Awareness Training", ["All staff must complete security awareness training when they join and then at least once a year. Staff who handle Restricted information may need extra training."], { subNumbers: false });
  }
}

function attendance({ i, d }: Ctx): void {
  checkRange(i.hoursPerWeek, 1, 80, "Working hours per week");
  checkRange(i.graceMinutes, 0, 120, "Grace period (minutes)");
  checkRange(i.lateLimit, 1, 31, "Late arrivals allowed");

  const system = i.attendanceSystem.trim();
  d.clause(
    "Working Hours",
    [
      `The standard working week is ${plural(i.hoursPerWeek, "hour")}, ${trimStop(fill(i.workDays, "Working days"))}, from ${trimStop(fill(i.workHours, "Working hours"))}. Staff on other schedules follow the schedule in their contract.`,
      i.flexible && `Flexible start times are allowed. Staff may start between ${fill(i.flexWindow, "Flexible start window")}, as long as they complete their standard hours and are available for meetings and team needs.`,
    ],
    { subNumbers: false },
  );

  d.clause(
    "Recording Attendance",
    [`Staff record their attendance ${system ? `in ${system}` : "in the way their manager or HR sets"}. Staff are responsible for keeping their own records accurate. Recording time that was not worked, or recording another person's attendance, is misconduct.`],
    { subNumbers: false },
  );

  d.clause(
    "Lateness",
    [
      `Arriving more than ${plural(i.graceMinutes, "minute")} after the start of the working day counts as late, unless it was agreed in advance.`,
      `If a person is late ${plural(i.lateLimit, "time")} or more in a month, their manager will discuss it with them, and continued lateness may lead to action under the Code of Conduct.`,
    ],
    { subNumbers: false },
  );

  d.clause(
    "Absence",
    [
      `If you cannot come to work, tell your manager ${trimStop(i.absenceNotice) || "as early as possible"}. Say why you are absent and when you expect to return.`,
      "Absence that was not reported, or that was reported in a way that is not allowed here, is unauthorized and may lead to disciplinary action.",
    ],
    { subNumbers: false },
  );

  const leave: string[] = [`Paid annual leave: ${plural(i.annualLeave, "day")} each year`, `Paid sick leave: ${plural(i.sickLeave, "day")} each year`];
  if (i.casualLeave > 0) leave.push(`Casual leave: ${plural(i.casualLeave, "day")} each year`);
  leave.push("Public holidays: those on the company's holiday calendar");
  leave.push("Parental, maternity, paternity and other statutory leave: as the law provides");
  leave.push("Unpaid leave: with the written approval of the manager and HR");
  d.clause(
    "Leave Entitlements",
    [
      "Full-time staff are entitled to the following leave. Leave for part-time staff is pro-rated.",
      { bullets: leave },
      i.region === "uk" && "Total paid leave, including public holidays, will never be less than the statutory minimum.",
      i.region === "india" && "Leave is also subject to the labor laws that apply to the company and its location.",
    ],
    { subNumbers: false },
  );

  d.clause(
    "Applying for Leave",
    [
      `Ask for planned leave at least ${spell(i.leaveNoticeDays, "day")} in advance ${system ? `through ${system}` : "by writing to your manager"}. Leave is approved by the manager, taking account of business needs, and is not confirmed until it has been approved.`,
      `For sick leave of more than ${spell(i.certificateDays, "consecutive day")}, a medical certificate may be required.`,
      i.carryForward ? `Up to ${plural(i.carryForwardDays, "day")} of unused annual leave may be carried forward to the next year. Any other unused leave lapses, unless the law says otherwise.` : "Unused annual leave does not carry forward to the next year, unless the law says otherwise.",
    ],
    { subNumbers: false },
  );

  if (i.overtime) {
    d.clause(
      "Overtime and Time Off in Lieu",
      ["Overtime must be approved by the manager in advance. Approved overtime is paid or given back as time off in line with the employee's contract, this policy and the law."],
      { subNumbers: false },
    );
  }

}

function conduct({ i, d, company, contact }: Ctx): void {
  const values = splitLines(i.values);
  const channel = i.reportingChannel.trim() || i.contactEmail.trim();
  if (values.length > 0) {
    d.clause("Our Values", [`The way we work at ${company} is guided by these values:`, { bullets: values }], { subNumbers: false });
  }

  d.clause(
    "Our Standards",
    [
      "We expect everyone to act honestly and fairly, to treat others with respect, to follow the law and company policies, and to take responsibility for their actions.",
      "When something is not covered by a rule, ask yourself whether you would be comfortable if your decision were made public, and whether it is fair to others. If you are unsure, ask your manager or HR.",
    ],
    { subNumbers: false },
  );

  if (i.harassment) {
    const regional: string | false =
      i.region === "india"
        ? `${company} follows the Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013. Complaints of sexual harassment can be made to the Internal Complaints Committee, which can be reached at ${fill(channel, "Complaints contact")}. Complaints are handled fairly and confidentially.`
        : i.region === "us"
          ? `${company} is an equal opportunity employer and follows the federal, state and local laws that prohibit discrimination and harassment.`
          : i.region === "uk"
            ? `${company} follows the Equality Act 2010 and does not tolerate discrimination, harassment or victimization.`
            : false;
    d.clause(
      "Respect, Equal Opportunity and Anti-Harassment",
      [
        "We treat everyone with dignity and respect. We do not tolerate discrimination, harassment, bullying or victimization on the basis of race, color, religion, sex, gender identity, sexual orientation, age, disability, national origin, marital status or any other protected characteristic.",
        "Harassment includes unwelcome conduct, comments, jokes, messages, images or contact that creates an intimidating, hostile or offensive environment, whether it happens at work, at work events, online or elsewhere in connection with work.",
        regional,
      ],
      { subNumbers: false },
    );
  }

  if (i.conflicts) {
    d.clause(
      "Conflicts of Interest",
      [
        "Staff must avoid situations where their personal interests, or those of their family or close friends, conflict with the interests of the company. Examples are outside work for a competitor, a financial interest in a supplier or customer, and hiring or managing a relative.",
        `Tell your manager or HR about any actual or possible conflict as soon as you become aware of it, so that it can be managed. Staff may take on outside work only if it does not conflict with their job and has been approved where this is required.`,
      ],
      { subNumbers: false },
    );
  }

  if (i.gifts || i.antiBribery) {
    const lawName: Record<PolicyRegion, string> = {
      india: "the Prevention of Corruption Act, 1988",
      us: "the US Foreign Corrupt Practices Act",
      uk: "the UK Bribery Act 2010",
      other: "the anti-corruption laws that apply to the company",
    };
    d.clause(
      "Gifts, Hospitality and Anti-Bribery",
      [
        i.antiBribery && `We do not offer, give, ask for or accept bribes, kickbacks or improper payments of any kind, directly or through others. This includes payments to speed up routine actions by officials. We follow ${lawName[i.region]}.`,
        i.gifts && `Staff must not accept or give gifts, meals or entertainment worth more than ${i.giftLimit ? money(i.giftLimit, i.currency) : "a modest amount set by the company"} without their manager's approval. Cash and cash equivalents are never acceptable, and no gift may be given or accepted while a purchasing or tender decision is being made.`,
      ],
      { subNumbers: false },
    );
  }

  if (i.confidentiality) {
    d.clause(
      "Confidentiality",
      ["Staff must keep the company's confidential information, and confidential information that customers, suppliers and colleagues share with us, private. They may use it only for their work, and must not share it outside the company without approval. This duty continues after employment ends."],
      { subNumbers: false },
    );
  }

  d.clause(
    "Company Property and Systems",
    [
      "Staff must look after company property, money, equipment and information, and use them for company business. Limited personal use of company systems is allowed if it is reasonable, does not interfere with work and does not break this Code.",
      `The company may monitor the use of its systems to the extent the law allows, to protect its business and people. Staff should contact ${contact} if they have questions about this.`,
    ],
    { subNumbers: false },
  );

  if (i.socialMedia) {
    d.clause(
      "Social Media and Public Statements",
      ["Staff must make clear that their personal posts are their own views and not those of the company. They must not share confidential information, post anything that harasses or discriminates against others, or speak to the media on behalf of the company unless they are authorized to."],
      { subNumbers: false },
    );
  }

  if (i.safety || i.substances) {
    d.clause(
      "Health, Safety and Substances",
      [
        i.safety && "Everyone is responsible for health and safety at work. Follow safety rules and instructions, and report accidents, near misses and hazards promptly.",
        i.substances && "Staff must not work, or represent the company, while under the influence of alcohol, illegal drugs or any substance that affects their ability to work safely. The use, sale or possession of illegal drugs on company premises is not allowed.",
      ],
      { subNumbers: false },
    );
  }

  d.clause(
    "Raising Concerns",
    [
      `Staff who see or suspect a breach of this Code, or other wrongdoing, should report it to their manager, to HR or to ${fill(channel, "Reporting contact")}. Reports are treated confidentially as far as possible.`,
      "No one will be punished or treated unfairly for raising a concern in good faith, or for helping with an investigation. Knowingly making a false report is a breach of this Code.",
    ],
    { subNumbers: false },
  );
}

export function buildBusinessPolicy(i: PolicyInput): { title: string; blocks: DocBlock[] } {
  const title = POLICY_TITLES[i.policy];
  checkRange(i.reviewMonths, 1, 60, "Review period (months)");
  const company = fill(i.companyName, "Company name");
  const staff = i.appliesTo === "everyone" ? "employees, contractors and temporary workers" : "employees";
  const contact = fill(i.contactEmail || i.owner, "Contact");
  const d = new DocBuilder();
  const ctx: Ctx = { i, d, company, staff, contact };
  const opts = { subNumbers: false };

  d.title(title);
  d.kv("Company", company);
  d.kv("Policy owner", fill(i.owner, "Policy owner"));
  d.kv("Effective date", longDate(i.effectiveDate, "Effective date"));
  const review = addMonths(i.effectiveDate, i.reviewMonths);
  d.kv("Next review", review ? longDate(review) : `Within ${plural(i.reviewMonths, "month")} of the effective date`);
  d.spacer(6);

  const purpose: Record<PolicyType, string> = {
    remote: `This policy explains how ${company} supports remote work, so that work is done well, securely and fairly wherever people work.`,
    security: `This policy sets out how everyone at ${company} must protect company, customer and personal information and the systems that hold it.`,
    attendance: `This policy explains the working hours, attendance, absence and leave rules at ${company}, so that everyone knows what is expected and what they are entitled to.`,
    conduct: `This Code of Conduct sets out the standards of behavior that ${company} expects from everyone who works for it or on its behalf.`,
  };
  d.clause("Purpose", [purpose[i.policy]], opts);
  d.clause("Scope", [`This policy applies to all ${staff} of ${company} (“staff”), in every location where they work${i.policy === "security" ? ", and to all company information and systems, wherever they are held" : ""}.`], opts);

  if (i.policy === "remote") remote(ctx);
  else if (i.policy === "security") security(ctx);
  else if (i.policy === "attendance") attendance(ctx);
  else conduct(ctx);

  const consequence: ClauseItem[] = [
    `Breaking this policy may lead to disciplinary action, which can include a warning, suspension or ending of employment or contract, in line with the law and the company's disciplinary procedure.`,
  ];
  if (i.policy === "conduct" && i.discipline) {
    consequence.push({ bullets: ["Informal discussion or coaching", "Verbal warning", "Written warning", "Suspension", "Termination of employment or contract"] });
    consequence.push("Serious misconduct may lead to immediate termination. Each case is considered fairly, and the person concerned has the chance to respond before a decision is made.");
  }
  d.clause("Compliance and Consequences", consequence, opts);
  d.clause("Review and Changes", [`${fill(i.owner, "The policy owner")} reviews this policy at least every ${plural(i.reviewMonths, "month")}, and whenever the law or the business changes in a way that affects it. ${company} may update it at any time and will tell staff about material changes in writing.`], opts);
  d.clause("Questions", [`If you have questions about this policy, ask your manager or contact ${contact}.`], opts);

  if (i.acknowledgment) {
    d.spacer(12);
    d.subheading("Acknowledgment");
    d.p(`I confirm that I have read and understood the ${title} and I agree to follow it.`);
    d.kv("Name", "______________________");
    d.kv("Signature", "______________________________");
    d.kv("Date", "______________________");
  }
  return { title, blocks: d.blocks };
}
