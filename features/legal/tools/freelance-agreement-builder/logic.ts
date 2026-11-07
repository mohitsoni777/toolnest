import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder, type ClauseItem } from "../../_shared/legal-p0-1/builder";
import { confidentialityItems, generalItems, lateInterestItem, liabilityItems, partyLine, taxItem, terminationItems } from "../../_shared/legal-p0-1/clauses";
import { fill, linesOrBlank, longDate, money, moneyWithWords, pct, plural, spell, splitLines } from "../../_shared/legal-p0-1/format";
import { disputeItems, resolveJurisdiction } from "../../_shared/legal-p0-1/jurisdiction";
import { EMPTY_PARTY, type LawInput, type PartyInput } from "../../_shared/legal-p0-1/types";

export type PaymentModel = "fixed" | "hourly" | "milestone" | "retainer";
export type InvoiceFrequency = "weekly" | "biweekly" | "monthly";
export type IpModel = "assign" | "exclusive-license" | "license";

export interface FreelanceInput extends LawInput {
  client: PartyInput;
  freelancer: PartyInput;
  effectiveDate: string;
  projectTitle: string;
  scope: string;
  deliverables: string;
  outOfScope: string;
  startDate: string;
  endDate: string;
  /** One per line: Description | Due date | Amount */
  milestones: string;
  paymentModel: PaymentModel;
  currency: string;
  fixedFee: number | null;
  depositPct: number;
  hourlyRate: number | null;
  estimatedHours: number | null;
  invoiceFrequency: InvoiceFrequency;
  monthlyFee: number | null;
  hoursIncluded: number | null;
  paymentDays: number;
  /** Percent per month; 0 means no late interest. */
  lateInterest: number;
  expenses: boolean;
  killFee: boolean;
  killFeePct: number;
  revisions: number;
  extraRate: number | null;
  reviewDays: number;
  ipModel: IpModel;
  portfolio: boolean;
  subcontract: boolean;
  confidentiality: boolean;
  indemnity: boolean;
  liabilityCap: boolean;
  noticeDays: number;
}

export const DEFAULT_FREELANCE_INPUT: FreelanceInput = {
  client: EMPTY_PARTY,
  freelancer: EMPTY_PARTY,
  effectiveDate: "",
  projectTitle: "",
  scope: "",
  deliverables: "",
  outOfScope: "",
  startDate: "",
  endDate: "",
  milestones: "",
  paymentModel: "fixed",
  currency: "INR",
  fixedFee: null,
  depositPct: 50,
  hourlyRate: null,
  estimatedHours: null,
  invoiceFrequency: "monthly",
  monthlyFee: null,
  hoursIncluded: null,
  paymentDays: 14,
  lateInterest: 1.5,
  expenses: true,
  killFee: true,
  killFeePct: 20,
  revisions: 2,
  extraRate: null,
  reviewDays: 7,
  ipModel: "assign",
  portfolio: true,
  subcontract: false,
  confidentiality: true,
  indemnity: true,
  liabilityCap: true,
  noticeDays: 7,
  jurisdiction: "india",
  customLaw: "",
  venue: "",
  disputes: "courts",
};

export interface Milestone {
  description: string;
  /** An ISO date, free text such as "end of week 2", or "". */
  due: string;
  amount: number | null;
}

function parseAmount(text: string): number | null {
  if (!/\d/.test(text)) return null;
  const n = Number(text.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** Parses lines like "Wireframes | 2026-11-01 | 20,000". Date and amount are optional. */
export function parseMilestones(text: string): Milestone[] {
  return splitLines(text)
    .map((line) => {
      const [description = "", due = "", amount = ""] = line.split("|").map((s) => s.trim());
      return { description, due, amount: parseAmount(amount) };
    })
    .filter((m) => m.description);
}

/** Sum of the milestone amounts, or null when any milestone has no amount (or there are none). */
export function milestoneTotal(ms: Milestone[]): number | null {
  if (ms.length === 0 || ms.some((m) => m.amount === null)) return null;
  return Math.round(ms.reduce((s, m) => s + (m.amount ?? 0), 0) * 100) / 100;
}

function dueText(due: string): string {
  if (!due) return "";
  return /^\d{4}-\d{2}-\d{2}$/.test(due) ? longDate(due) : due;
}

const FREQUENCY: Record<InvoiceFrequency, string> = { weekly: "every week", biweekly: "every two weeks", monthly: "every month" };

function checkPercent(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error(`${label} must be between 0% and 100%.`);
}

export function buildFreelanceAgreement(i: FreelanceInput): { title: string; blocks: DocBlock[] } {
  const title = "Freelance Agreement";
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  const model = i.paymentModel;
  if (model === "fixed") checkPercent(i.depositPct, "The deposit");
  if (i.killFee) checkPercent(i.killFeePct, "The cancellation fee");
  const milestones = parseMilestones(i.milestones);
  const fixedLike = model === "fixed" || model === "milestone";
  const d = new DocBuilder();

  d.title(title);
  d.p(`This ${title} (the “Agreement”) is made on ${longDate(i.effectiveDate, "Effective date")} (the “Effective Date”) between:`);
  d.partyList([partyLine(i.client, "Client", "Client"), partyLine(i.freelancer, "Freelancer", "Freelancer")]);
  d.p("The Client and the Freelancer are each a “Party” and together the “Parties”.");

  // 1. Scope
  d.clause("Project and Scope", [
    `The Freelancer shall provide the following services to the Client for the project “${fill(i.projectTitle, "Project title")}” (the “Project”):\n${fill(i.scope, "Description of the services")}`,
    splitLines(i.outOfScope).length > 0 && "The following work is outside the scope of this Agreement unless the Parties agree otherwise in writing:",
    splitLines(i.outOfScope).length > 0 && { bullets: splitLines(i.outOfScope) },
    "The Freelancer shall perform the services with professional skill and care, in line with generally accepted industry standards.",
    "Any change to the scope, the Deliverables, the schedule or the fees must be agreed in writing by both Parties (an email is enough). The Freelancer does not have to start changed work until the change is agreed.",
  ]);

  // 2. Deliverables
  const revisionRate = i.extraRate ? `${money(i.extraRate, i.currency)} per hour` : "the Freelancer's standard hourly rate";
  d.clause("Deliverables and Acceptance", [
    "The Freelancer shall deliver the following (the “Deliverables”):",
    { bullets: linesOrBlank(i.deliverables, "Deliverables") },
    `The Client shall review each Deliverable within ${spell(i.reviewDays, "day")} after receiving it and either accept it or send specific written feedback. A Deliverable that the Client has not responded to within that period is treated as accepted.`,
    fixedLike &&
      (i.revisions > 0
        ? `The fee includes up to ${plural(i.revisions, "round")} of revisions for each Deliverable, within the agreed scope. Further revisions, and changes outside the scope, are charged at ${revisionRate}.`
        : `The fee does not include revisions. Any revision, and any change outside the scope, is charged at ${revisionRate}.`),
  ]);

  // 3. Timeline
  const start = i.startDate ? `The Freelancer shall start work on ${longDate(i.startDate)}.` : "The Freelancer shall start work on the Effective Date, or on a later date agreed in writing.";
  let finish: string;
  if (fixedLike) finish = `The Freelancer shall deliver the final Deliverables by ${longDate(i.endDate, "Delivery date")}.`;
  else if (i.endDate) finish = `The Parties expect the work to be completed by ${longDate(i.endDate)}.`;
  else finish = "This Agreement continues until the work is complete or until either Party ends it under the Termination clause.";
  d.clause("Timeline", [
    start,
    finish,
    milestones.length > 0 && "The schedule for the Project is:",
    milestones.length > 0 && {
      bullets: milestones.map((m, idx) => {
        const parts = [`Milestone ${idx + 1}: ${m.description}`];
        if (m.due) parts.push(`due ${dueText(m.due)}`);
        if (model === "milestone") parts.push(`fee ${money(m.amount, i.currency, "Amount")}`);
        return parts.join(", ");
      }),
    },
    "The dates in this Agreement depend on the Client giving feedback, materials and approvals on time. If the Client is late, the Freelancer's deadlines move by the same amount of time and the Freelancer is not in breach.",
  ]);

  // 4. Fees
  const feeItems: ClauseItem[] = [];
  if (model === "fixed") {
    const fee = i.fixedFee;
    feeItems.push(`The Client shall pay the Freelancer a fixed fee of ${moneyWithWords(fee, i.currency, "Fee")} for the Project (the “Fee”).`);
    if (i.depositPct > 0 && fee !== null) {
      const deposit = Math.round(((fee * i.depositPct) / 100) * 100) / 100;
      const balance = Math.round((fee - deposit) * 100) / 100;
      feeItems.push(
        `A deposit of ${pct(i.depositPct)} of the Fee (${money(deposit, i.currency)}) is due when this Agreement is signed, and the balance of ${money(balance, i.currency)} is due within ${spell(i.paymentDays, "day")} after the Freelancer delivers the final Deliverables. The deposit is credited against the Fee and is not refundable once work has started, except as stated in the Termination clause.`,
      );
    } else if (i.depositPct > 0) {
      feeItems.push(
        `A deposit of ${pct(i.depositPct)} of the Fee is due when this Agreement is signed, and the balance is due within ${spell(i.paymentDays, "day")} after the Freelancer delivers the final Deliverables. The deposit is credited against the Fee and is not refundable once work has started, except as stated in the Termination clause.`,
      );
    } else {
      feeItems.push(`The Client shall pay the Fee within ${spell(i.paymentDays, "day")} after the Freelancer delivers the final Deliverables.`);
    }
  } else if (model === "hourly") {
    feeItems.push(`The Client shall pay the Freelancer ${money(i.hourlyRate, i.currency, "Hourly rate")} per hour for time spent on the Project (the “Fees”).`);
    feeItems.push(
      `The Freelancer shall keep a record of the time worked and send an invoice with the time record ${FREQUENCY[i.invoiceFrequency]}. The Client shall pay each invoice within ${spell(i.paymentDays, "day")} after receiving it.`,
    );
    if (i.estimatedHours) {
      feeItems.push(
        `The Freelancer estimates that the Project will take about ${i.estimatedHours} hours. This is an estimate, not a limit. The Freelancer shall tell the Client in advance if the work is likely to exceed the estimate by more than 20%.`,
      );
    }
  } else if (model === "retainer") {
    const included = i.hoursIncluded ? ` for up to ${plural(i.hoursIncluded, "hour")} of services each month` : " for the services";
    feeItems.push(`The Client shall pay the Freelancer a monthly retainer of ${money(i.monthlyFee, i.currency, "Monthly fee")}${included} (the “Fees”). The Freelancer shall invoice the retainer on the first day of each month, and the Client shall pay each invoice within ${spell(i.paymentDays, "day")}.`);
    if (i.hoursIncluded) {
      feeItems.push(
        `Unused hours do not carry over to the next month unless the Parties agree in writing. Hours beyond the included hours are charged at ${i.hourlyRate ? `${money(i.hourlyRate, i.currency)} per hour` : "the Freelancer's standard hourly rate"} if the Client approved them in advance.`,
      );
    }
  } else {
    const total = milestoneTotal(milestones);
    feeItems.push(`The Client shall pay the Freelancer a total fee of ${moneyWithWords(total, i.currency, "Total fee")} for the Project (the “Fee”), in the milestone payments set out in the Timeline clause.`);
    feeItems.push(`The Freelancer shall invoice each milestone payment when it delivers the Deliverables for that milestone, and the Client shall pay each invoice within ${spell(i.paymentDays, "day")} after receiving it.`);
  }
  feeItems.push("The Client shall pay by bank transfer or another method agreed in writing.");
  feeItems.push(
    i.expenses
      ? "The Client shall reimburse reasonable out-of-pocket expenses that it approved in writing in advance, against receipts."
      : "The Freelancer bears its own expenses unless the Client agrees otherwise in writing.",
  );
  feeItems.push(taxItem(jur.region, "the Client"));
  feeItems.push(lateInterestItem(i.lateInterest, "the Client") ?? false);
  feeItems.push("The Freelancer may pause work on the Project while an undisputed invoice is more than seven (7) days overdue, after telling the Client in writing.");
  d.clause("Fees and Payment", feeItems);

  // 5. Client responsibilities
  d.clause("Client Responsibilities", [
    "The Client shall name one person who can give feedback and approvals on its behalf, and shall give the Freelancer the content, access, information and decisions it reasonably needs, on time.",
    "The Client shall make sure that it has the right to give the Freelancer any materials it supplies.",
  ]);

  // 6. Independent contractor
  d.clause("Independent Contractor", [
    "The Freelancer is an independent contractor and not an employee, partner or agent of the Client. The Freelancer decides how, where and when to do the work, subject to the schedule, and uses its own equipment and software.",
    "The Freelancer is responsible for its own taxes, insurance and benefits. The Client shall not withhold taxes or provide employee benefits, except for tax that the law requires the Client to deduct from payments.",
    i.subcontract
      ? "The Freelancer may use subcontractors for parts of the work, and remains responsible for their work and for making sure they follow this Agreement, including the confidentiality and intellectual property clauses."
      : "The Freelancer shall perform the services personally and shall not subcontract any of them without the Client's written consent.",
    "The Freelancer is free to work for other clients, as long as it does not breach this Agreement.",
  ]);

  // 7. IP
  const ipMain =
    i.ipModel === "assign"
      ? [
          "Once the Client has paid all amounts due under this Agreement, the Freelancer assigns to the Client, worldwide and for the full term of the rights, all intellectual property rights in the Deliverables created specifically for the Client under this Agreement. To the extent the law allows, the Freelancer also waives any moral rights in them.",
          "Until the Client has paid all amounts due, the Freelancer keeps all rights in the Deliverables and the Client may use them only to review and evaluate them.",
        ]
      : i.ipModel === "exclusive-license"
        ? [
            "The Freelancer keeps ownership of the Deliverables. Once the Client has paid all amounts due under this Agreement, the Freelancer grants the Client an exclusive, perpetual, irrevocable, worldwide license to use, copy, modify and distribute the Deliverables for any lawful purpose, and shall not license or sell them to anyone else.",
            "Until the Client has paid all amounts due, the Client may use the Deliverables only to review and evaluate them.",
          ]
        : [
            "The Freelancer keeps ownership of the Deliverables. Once the Client has paid all amounts due under this Agreement, the Freelancer grants the Client a non-exclusive, perpetual, irrevocable, worldwide license to use, copy, modify and distribute the Deliverables for the Client's business purposes.",
            "Until the Client has paid all amounts due, the Client may use the Deliverables only to review and evaluate them.",
          ];
  d.clause("Intellectual Property", [
    ...ipMain,
    "The Freelancer keeps ownership of its pre-existing materials, tools, code libraries, templates and know-how (the “Freelancer Materials”) and grants the Client a non-exclusive, perpetual, worldwide, royalty-free license to use them as part of the Deliverables.",
    "The Client keeps ownership of the materials it provides (the “Client Materials”) and grants the Freelancer a limited license to use them only to perform the services.",
    "If the Deliverables include third-party materials, such as stock images, fonts or open-source software, the Freelancer shall tell the Client, the third party's license terms apply to those materials, and the Client shall pay any license fees that were agreed in advance.",
    i.portfolio
      ? "The Freelancer may show the Deliverables and describe the Project in its portfolio and marketing, unless the Client asks in writing that a specific item be kept private."
      : "The Freelancer shall not show the Deliverables or describe the Project publicly without the Client's written permission.",
  ]);

  if (i.confidentiality) d.clause("Confidentiality", confidentialityItems({ mutual: true, discloser: "", recipient: "", years: 3 }));

  d.clause("Warranties", [
    "The Freelancer warrants that it has the right to enter into this Agreement, that it will perform the services with professional skill and care, and that, to its knowledge, the Deliverables (other than the Client Materials) will be original or properly licensed and will not infringe a third party's intellectual property rights.",
    "The Client warrants that it has the right to give the Freelancer the Client Materials and that they do not infringe a third party's rights.",
    "Except as stated in this Agreement, the services and Deliverables are provided without other warranties, to the extent the law allows.",
  ]);

  if (i.indemnity) {
    d.clause("Indemnification", [
      "The Freelancer shall defend and indemnify the Client against claims by a third party that the Deliverables (other than the Client Materials) infringe that third party's intellectual property rights, and against the damages and reasonable costs finally awarded or agreed in settlement.",
      "The Client shall defend and indemnify the Freelancer against claims by a third party arising from the Client Materials, or from the Client's use of the Deliverables in breach of this Agreement, and against the damages and reasonable costs finally awarded or agreed in settlement.",
      "The Party seeking indemnity shall tell the other Party promptly about the claim, let it control the defense and settlement, and give reasonable help at the indemnifying Party's cost.",
    ]);
  }

  d.clause(
    "Limitation of Liability",
    liabilityItems({ cap: i.liabilityCap ? "fees" : "none", feesPhrase: "the total fees paid or payable to the Freelancer under this Agreement", payer: "the Client" }),
  );

  const termination: ClauseItem[] = [
    ...terminationItems({ convenience: true, noticeDays: i.noticeDays, cureDays: 7 }),
    "If this Agreement ends before the work is complete, the Client shall pay the Freelancer for the work done up to the end date, calculated by the hours worked or by the share of the work completed, and for approved expenses incurred. The Freelancer shall give the Client the completed and in-progress work, and rights in them pass as set out in the Intellectual Property clause once payment is made.",
    "If the Freelancer ends this Agreement for convenience, it shall refund any amount paid for work that it has not yet done.",
    fixedLike && i.killFee && `If the Client ends this Agreement for convenience, it shall also pay a cancellation fee of ${pct(i.killFeePct)} of the part of the fee that remains unpaid, to cover the time reserved for the Project.`,
    "Clauses that by their nature should continue, including those on payment, intellectual property, confidentiality, liability and governing law, continue after this Agreement ends.",
  ];
  d.clause("Termination", termination);

  d.clause("Governing Law and Disputes", disputeItems({ method: i.disputes, jur, venue: i.venue }));
  d.clause("General", generalItems({ relationship: "independent" }));

  d.signatures([
    { heading: `For the Client: ${fill(i.client.name, "Client name")}`, name: i.client.signer, title: i.client.signerTitle },
    { heading: `Freelancer: ${fill(i.freelancer.name, "Freelancer name")}`, name: i.freelancer.signer, title: i.freelancer.signerTitle },
  ]);
  return { title, blocks: d.blocks };
}
