import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder, type ClauseItem } from "../../_shared/legal-p0-1/builder";
import {
  confidentialityItems,
  forceMajeureItems,
  generalItems,
  lateInterestItem,
  liabilityItems,
  noticesItems,
  partyLine,
  taxItem,
  terminationItems,
} from "../../_shared/legal-p0-1/clauses";
import { fill, longDate, money, moneyWithWords, pct, plural, spell, splitLines, trimStop } from "../../_shared/legal-p0-1/format";
import { disputeItems, resolveJurisdiction } from "../../_shared/legal-p0-1/jurisdiction";
import { EMPTY_PARTY, type LawInput, type PartyInput } from "../../_shared/legal-p0-1/types";

export type FeeModel = "fixed" | "monthly" | "hourly";
export type IpOwner = "client" | "provider";

export interface ServiceAgreementInput extends LawInput {
  provider: PartyInput;
  client: PartyInput;
  effectiveDate: string;
  serviceTitle: string;
  services: string;
  deliverables: string;
  exclusions: string;
  subcontract: boolean;
  serviceLevels: boolean;
  supportHours: string;
  responseHours: number;
  startDate: string;
  termMonths: number;
  autoRenew: boolean;
  renewalMonths: number;
  renewalNoticeDays: number;
  currency: string;
  feeModel: FeeModel;
  fee: number | null;
  advancePct: number;
  hourlyRate: number | null;
  estimatedHours: number | null;
  monthlyCap: number | null;
  paymentDays: number;
  lateInterest: number;
  expenses: boolean;
  priceIncreasePct: number;
  suspension: boolean;
  providerDuties: string;
  clientDuties: string;
  providerRep: string;
  clientRep: string;
  acceptance: boolean;
  acceptanceDays: number;
  ipOwner: IpOwner;
  confidentiality: boolean;
  dataProtection: boolean;
  warrantyDays: number;
  indemnity: boolean;
  liabilityCap: boolean;
  insurance: boolean;
  insuranceAmount: number | null;
  nonSolicit: boolean;
  nonSolicitMonths: number;
  noticeDays: number;
  cureDays: number;
  witnesses: boolean;
}

export const DEFAULT_SERVICE_INPUT: ServiceAgreementInput = {
  provider: EMPTY_PARTY,
  client: EMPTY_PARTY,
  effectiveDate: "",
  serviceTitle: "",
  services: "",
  deliverables: "",
  exclusions: "",
  subcontract: false,
  serviceLevels: false,
  supportHours: "9:00 a.m. to 6:00 p.m., Monday to Friday",
  responseHours: 8,
  startDate: "",
  termMonths: 12,
  autoRenew: true,
  renewalMonths: 12,
  renewalNoticeDays: 60,
  currency: "INR",
  feeModel: "monthly",
  fee: null,
  advancePct: 30,
  hourlyRate: null,
  estimatedHours: null,
  monthlyCap: null,
  paymentDays: 15,
  lateInterest: 1.5,
  expenses: true,
  priceIncreasePct: 0,
  suspension: true,
  providerDuties: "",
  clientDuties: "",
  providerRep: "",
  clientRep: "",
  acceptance: true,
  acceptanceDays: 10,
  ipOwner: "client",
  confidentiality: true,
  dataProtection: false,
  warrantyDays: 30,
  indemnity: true,
  liabilityCap: true,
  insurance: false,
  insuranceAmount: null,
  nonSolicit: false,
  nonSolicitMonths: 12,
  noticeDays: 30,
  cureDays: 15,
  witnesses: false,
  jurisdiction: "india",
  customLaw: "",
  venue: "",
  disputes: "courts",
};

function checkPercent(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error(`${label} must be between 0% and 100%.`);
}

export function buildServiceAgreement(i: ServiceAgreementInput): { title: string; blocks: DocBlock[] } {
  const title = "Service Agreement";
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  if (i.feeModel === "fixed") checkPercent(i.advancePct, "The advance payment");
  if (i.priceIncreasePct < 0 || i.priceIncreasePct > 100) throw new Error("The annual price increase must be between 0% and 100%.");
  const d = new DocBuilder();
  const provider = fill(i.provider.name, "Provider name");
  const client = fill(i.client.name, "Client name");

  d.title(title);
  d.p(`This ${title} (the “Agreement”) is made on ${longDate(i.effectiveDate, "Effective date")} (the “Effective Date”) between:`);
  d.partyList([partyLine(i.provider, "Provider", "Provider"), partyLine(i.client, "Client", "Client")]);
  d.p("The Provider and the Client are each a “Party” and together the “Parties”.");

  // 1. Definitions
  d.clause("Definitions", [
    "In this Agreement:",
    {
      bullets: [
        "“Business Day” means a day other than a Saturday, a Sunday or a public holiday in the place where the Provider is based",
        "“Change Order” means a written change to the Services, the Fees or the schedule, agreed by both Parties under the Change Control clause",
        "“Deliverables” means the items that the Provider delivers to the Client as part of the Services",
        "“Fees” means the fees payable by the Client under the Fees and Payment clause",
        "“Services” means the services described in the Services clause",
        "“Term” means the Initial Term and any renewal period described in the Term and Renewal clause",
      ],
    },
  ]);

  // 2. Services
  const deliverables = splitLines(i.deliverables);
  const exclusions = splitLines(i.exclusions);
  d.clause("Services", [
    `The Provider shall provide the following services to the Client${i.serviceTitle.trim() ? `, known as “${i.serviceTitle.trim()}”` : ""} (the “Services”):\n${fill(i.services, "Description of the services")}`,
    deliverables.length > 0 && "The Provider shall deliver the following:",
    deliverables.length > 0 && { bullets: deliverables },
    exclusions.length > 0 && "The following are not part of the Services unless they are added by a Change Order:",
    exclusions.length > 0 && { bullets: exclusions },
    "The Provider shall perform the Services with reasonable skill, care and diligence, in line with generally accepted industry standards, using suitably qualified and experienced personnel, and in line with the law that applies to the Services.",
    i.subcontract
      ? "The Provider may use subcontractors for part of the Services. It remains responsible for their work as if it were its own, and shall make sure they follow this Agreement."
      : "The Provider shall not subcontract any part of the Services without the Client's prior written consent, which shall not be unreasonably withheld. The Provider remains responsible for the work of any approved subcontractor.",
  ]);

  // 3. Service levels
  if (i.serviceLevels) {
    d.clause("Service Levels", [
      `The Provider shall provide support during the following hours (the “Support Hours”): ${trimStop(fill(i.supportHours, "Support hours"))}.`,
      `The Provider shall respond to a support request from the Client within ${spell(i.responseHours, "hour")} during the Support Hours. A response means that the Provider has acknowledged the request and started work on it, not that it has been resolved.`,
      "The Provider shall tell the Client promptly about planned maintenance and about any event that is likely to affect the Services.",
      "If the Provider repeatedly fails to meet these service levels, the Parties shall meet to agree a plan to put it right. A continued failure that is a material breach and is not remedied may be treated as grounds for termination under the Termination clause.",
    ]);
  }

  // 4. Term
  d.clause("Term and Renewal", [
    `This Agreement starts on ${i.startDate ? longDate(i.startDate) : "the Effective Date"} and continues for an initial term of ${plural(i.termMonths, "month")} (the “Initial Term”), unless it is ended earlier under this Agreement.`,
    i.autoRenew
      ? `After the Initial Term, this Agreement renews automatically for successive periods of ${plural(i.renewalMonths, "month")}, unless either Party gives the other at least ${spell(i.renewalNoticeDays, "day")}' written notice of non-renewal before the end of the current period.`
      : "After the Initial Term, this Agreement ends unless the Parties agree in writing to renew it.",
  ]);

  // 5. Fees
  const fees: ClauseItem[] = [];
  if (i.feeModel === "fixed") {
    fees.push(`The Client shall pay the Provider a fixed fee of ${moneyWithWords(i.fee, i.currency, "Fee")} for the Services (the “Fees”).`);
    if (i.advancePct > 0 && i.fee !== null) {
      const advance = Math.round(((i.fee * i.advancePct) / 100) * 100) / 100;
      fees.push(`${pct(i.advancePct)} of the Fees (${money(advance, i.currency)}) is due when this Agreement is signed, and the balance of ${money(Math.round((i.fee - advance) * 100) / 100, i.currency)} is due within ${spell(i.paymentDays, "day")} after the Provider invoices it on completion of the Services.`);
    } else if (i.advancePct > 0) {
      fees.push(`${pct(i.advancePct)} of the Fees is due when this Agreement is signed, and the balance is due within ${spell(i.paymentDays, "day")} after the Provider invoices it on completion of the Services.`);
    } else {
      fees.push(`The Provider shall invoice the Fees on completion of the Services, and the Client shall pay the invoice within ${spell(i.paymentDays, "day")} of the invoice date.`);
    }
  } else if (i.feeModel === "monthly") {
    fees.push(
      `The Client shall pay the Provider ${money(i.fee, i.currency, "Monthly fee")} per month for the Services (the “Fees”). The Provider shall invoice the Fees monthly in advance, and the Client shall pay each invoice within ${spell(i.paymentDays, "day")} of the invoice date.`,
    );
  } else {
    fees.push(
      `The Client shall pay the Provider ${money(i.hourlyRate, i.currency, "Hourly rate")} per hour for time spent on the Services (the “Fees”), as shown in the Provider's time records. The Provider shall invoice the Fees monthly in arrears with a summary of the time worked, and the Client shall pay each invoice within ${spell(i.paymentDays, "day")} of the invoice date.`,
    );
    if (i.estimatedHours) fees.push(`The Provider estimates that the Services will take about ${i.estimatedHours} hours. This is an estimate, not a limit.`);
    if (i.monthlyCap && i.monthlyCap > 0) fees.push(`Without the Client's prior written approval, the Provider shall not incur Fees above ${money(i.monthlyCap, i.currency)} in a calendar month.`);
  }
  fees.push(
    i.expenses ? "The Client shall reimburse reasonable out-of-pocket expenses that it approved in writing in advance, against receipts." : "The Provider bears its own expenses unless the Client agrees in writing to pay them.",
    taxItem(jur.region, "the Client"),
    lateInterestItem(i.lateInterest, "the Client"),
    `If the Client disputes an invoice in good faith, it shall tell the Provider in writing within ${spell(7, "day")} of receiving it, explain the reason, and pay the part that is not in dispute on time. The Parties shall work together to settle the dispute promptly.`,
    i.autoRenew && i.priceIncreasePct > 0 && `On each renewal, the Provider may increase the Fees by up to ${pct(i.priceIncreasePct)} by giving the Client at least ${spell(60, "day")}' written notice before the renewal date.`,
    i.suspension && `If an undisputed invoice remains unpaid ${spell(7, "day")} after the Provider has given written notice that it is overdue, the Provider may suspend the Services until it is paid. Suspension does not relieve the Client of its duty to pay.`,
  );
  d.clause("Fees and Payment", fees);

  // 6. Provider responsibilities
  d.clause("Responsibilities of the Provider", [
    "The Provider shall:",
    {
      bullets: [
        "perform the Services as described in this Agreement and on time, as long as the Client meets its responsibilities",
        "give the Client regular updates on progress and raise promptly any issue that could affect delivery",
        "follow the Client's reasonable site and security rules when it has access to the Client's premises or systems",
        "keep accurate records of the work done and the Fees charged",
        ...splitLines(i.providerDuties),
      ],
    },
  ]);

  // 7. Client responsibilities
  d.clause("Responsibilities of the Client", [
    "The Client shall:",
    {
      bullets: [
        "give the Provider the information, access, materials and decisions it reasonably needs, on time and free of charge",
        `respond to the Provider's requests for information or approval within ${spell(3, "Business Day")}`,
        "make sure it has the right to give the Provider any materials, data or system access that it provides",
        "pay the Fees on time",
        "follow the law that applies to the Client's use of the Services",
        ...splitLines(i.clientDuties),
      ],
    },
    "If the Client does not meet its responsibilities, the Provider is not responsible for the resulting delay, and the schedule and Fees may be adjusted by a Change Order.",
  ]);

  if (i.providerRep.trim() || i.clientRep.trim()) {
    d.clause("Representatives", [
      `Each Party names a representative for day-to-day matters. The Provider's representative is ${fill(i.providerRep, "Provider representative")}. The Client's representative is ${fill(i.clientRep, "Client representative")}. A Party may replace its representative by giving written notice.`,
    ]);
  }

  // 8. Acceptance and change control
  const acceptance: ClauseItem[] = [];
  if (i.acceptance) {
    acceptance.push(
      `The Client shall review each Deliverable within ${spell(i.acceptanceDays, "Business Day")} after delivery and either accept it or tell the Provider in writing how it fails to meet the agreed requirements. The Provider shall correct any failure promptly and deliver the Deliverable again. A Deliverable that the Client does not reject within that period is treated as accepted.`,
    );
  }
  acceptance.push(
    `Either Party may ask for a change to the Services, the Fees or the schedule. The Provider shall reply within ${spell(5, "Business Day")} with the effect of the change on the Fees and the schedule. No change takes effect until both Parties have agreed it in a Change Order.`,
  );
  d.clause(i.acceptance ? "Acceptance and Change Control" : "Change Control", acceptance);

  // 9. IP
  d.clause(
    "Intellectual Property",
    i.ipOwner === "client"
      ? [
          "When the Client has paid the Fees for a Deliverable in full, the Provider assigns to the Client, worldwide and for the full term of the rights, all intellectual property rights in that Deliverable that were created specifically for the Client.",
          "The Provider keeps ownership of its pre-existing materials, tools, software, methods and know-how (the “Provider Materials”) and grants the Client a non-exclusive, perpetual, worldwide, royalty-free license to use them as part of the Deliverables.",
          "The Client keeps ownership of the materials and data that it provides (the “Client Materials”) and grants the Provider a limited license to use them only to perform the Services.",
        ]
      : [
          "The Provider keeps ownership of the Deliverables and the Provider's materials, tools, software, methods and know-how. When the Client has paid the Fees in full, the Provider grants the Client a non-exclusive, perpetual, worldwide license to use the Deliverables for its internal business purposes.",
          "The Client keeps ownership of the materials and data that it provides (the “Client Materials”) and grants the Provider a limited license to use them only to perform the Services.",
        ],
  );

  if (i.confidentiality) d.clause("Confidentiality", confidentialityItems({ mutual: true, discloser: "", recipient: "", years: 3 }));

  if (i.dataProtection) {
    d.clause("Data Protection", [
      "Each Party shall follow the data protection laws that apply to it.",
      "If the Provider handles personal data on the Client's behalf while providing the Services, it shall: use the data only on the Client's written instructions; keep it confidential and secure with appropriate technical and organizational measures; use another processor only with the Client's permission; help the Client respond to requests from individuals; tell the Client without undue delay after it becomes aware of a personal data breach; and delete or return the data at the end of the Services, unless the law requires it to be kept.",
      "The Parties shall sign a separate data processing agreement if the law requires one.",
    ]);
  }

  d.clause("Warranties", [
    "Each Party warrants that it has the power and authority to enter into and carry out this Agreement.",
    `The Provider warrants that the Services will be performed in line with the Services clause, and that the Deliverables will meet the agreed requirements for ${spell(i.warrantyDays, "day")} after they are delivered. If a Deliverable does not meet this warranty and the Client tells the Provider within that period, the Provider shall correct or redo it at no extra charge or, if it cannot, refund the Fees paid for it. This is the Client's only remedy for breach of this warranty.`,
    "The Client warrants that it has the right to give the Provider the Client Materials and that they do not infringe a third party's rights.",
    "Except as stated in this Agreement, the Provider gives no other warranties, express or implied, to the extent the law allows.",
  ]);

  if (i.indemnity) {
    d.clause("Indemnification", [
      "The Provider shall defend and indemnify the Client against claims by a third party that the Deliverables (other than the Client Materials) infringe that third party's intellectual property rights, and against damages and reasonable costs finally awarded or agreed in settlement.",
      "The Client shall defend and indemnify the Provider against claims by a third party arising from the Client Materials, or from the Client's use of the Services in breach of the law or of this Agreement, and against damages and reasonable costs finally awarded or agreed in settlement.",
      "The Party seeking indemnity shall tell the other promptly about the claim, let it control the defense and settlement, and give reasonable help at the indemnifying Party's cost.",
    ]);
  }

  d.clause(
    "Limitation of Liability",
    liabilityItems({ cap: i.liabilityCap ? "fees" : "none", feesPhrase: "the Fees paid or payable under this Agreement in the twelve (12) months before the event that gave rise to the claim", payer: "the Client" }),
  );

  if (i.insurance) {
    d.clause("Insurance", [
      `Throughout the Term and for one (1) year after it, the Provider shall maintain professional indemnity insurance and public liability insurance with cover of at least ${money(i.insuranceAmount, i.currency, "Insurance amount")} for each claim, and shall give the Client evidence of that cover on request.`,
    ]);
  }

  if (i.nonSolicit) {
    d.clause("Non-Solicitation", [
      `During the Term and for ${plural(i.nonSolicitMonths, "month")} after it ends, neither Party shall directly solicit for employment any employee or contractor of the other Party who was involved in the Services, without the other Party's written consent, to the extent the law allows such a restriction. A general advertisement that is not aimed at those people is not a breach.`,
    ]);
  }

  d.clause("Termination", [
    ...terminationItems({ convenience: true, noticeDays: i.noticeDays, cureDays: i.cureDays }),
    i.suspension && "The Provider may also suspend the Services for non-payment as set out in the Fees and Payment clause.",
    "When this Agreement ends, the Client shall pay all Fees for Services performed and Deliverables delivered up to the end date, and approved expenses. The Provider shall give the Client the completed Deliverables and, against payment, the work in progress.",
    i.confidentiality && "Each Party shall return or delete the other Party's Confidential Information as set out in the Confidentiality clause.",
    "Fees paid in advance for Services not yet performed are not refundable, except where the Client ends this Agreement because the Provider has materially breached it and has not remedied the breach. In that case the Provider shall refund the Fees paid for Services that it did not perform.",
    "Clauses that by their nature should continue after this Agreement ends, including those on payment, intellectual property, confidentiality, liability and governing law, continue.",
  ]);

  d.clause("Force Majeure", forceMajeureItems());
  d.clause("Notices", noticesItems({ name: provider, email: i.provider.email }, { name: client, email: i.client.email }));
  d.clause("Governing Law and Disputes", disputeItems({ method: i.disputes, jur, venue: i.venue }));
  d.clause("General", generalItems({ relationship: "independent" }));

  d.signatures(
    [
      { heading: `For the Provider: ${provider}`, name: i.provider.signer, title: i.provider.signerTitle },
      { heading: `For the Client: ${client}`, name: i.client.signer, title: i.client.signerTitle },
    ],
    { witnesses: i.witnesses },
  );
  return { title, blocks: d.blocks };
}

