import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder } from "../../_shared/legal-p0-1/builder";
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
import { cap, fill, linesOrBlank, longDate, money, pct, plural, spell, trimStop } from "../../_shared/legal-p0-1/format";
import { disputeItems, resolveJurisdiction } from "../../_shared/legal-p0-1/jurisdiction";
import { EMPTY_PARTY, type LawInput, type PartyInput } from "../../_shared/legal-p0-1/types";

export type AgreementType = "collaboration" | "referral" | "reseller" | "supply" | "mou";
export type MeetingFrequency = "monthly" | "quarterly" | "as-needed";
export type DeliveryTerms = "supplier" | "buyer";

export const AGREEMENT_TITLES: Record<AgreementType, string> = {
  collaboration: "Business Collaboration Agreement",
  referral: "Referral and Commission Agreement",
  reseller: "Reseller Agreement",
  supply: "Supply Agreement",
  mou: "Memorandum of Understanding",
};

/** Defined terms for each party in each agreement type. */
export const ROLES: Record<AgreementType, { a: string; b: string }> = {
  collaboration: { a: "Party A", b: "Party B" },
  referral: { a: "Referrer", b: "Company" },
  reseller: { a: "Supplier", b: "Reseller" },
  supply: { a: "Supplier", b: "Buyer" },
  mou: { a: "Party A", b: "Party B" },
};

export interface BusinessAgreementInput extends LawInput {
  type: AgreementType;
  partyA: PartyInput;
  partyB: PartyInput;
  effectiveDate: string;
  currency: string;
  objectives: string;
  dutiesA: string;
  dutiesB: string;
  termMonths: number;
  autoRenew: boolean;
  renewalMonths: number;
  // Collaboration
  meetings: MeetingFrequency;
  shareRevenue: boolean;
  shareA: number;
  // Referral
  commissionPct: number;
  commissionMonths: number;
  confirmDays: number;
  // Reseller and supply
  products: string;
  territory: string;
  exclusive: boolean;
  discountPct: number;
  minAnnualPurchase: number | null;
  pricing: string;
  leadDays: number;
  minOrder: string;
  deliveryTerms: DeliveryTerms;
  inspectionDays: number;
  warrantyMonths: number;
  // Money terms shared by all types
  paymentDays: number;
  lateInterest: number;
  // MoU
  definitiveDays: number;
  // Protections
  confidentiality: boolean;
  dataProtection: boolean;
  compliance: boolean;
  nonSolicit: boolean;
  nonSolicitMonths: number;
  indemnity: boolean;
  liabilityCap: boolean;
  noticeDays: number;
  cureDays: number;
  witnesses: boolean;
}

export const DEFAULT_BUSINESS_AGREEMENT_INPUT: BusinessAgreementInput = {
  type: "collaboration",
  partyA: EMPTY_PARTY,
  partyB: EMPTY_PARTY,
  effectiveDate: "",
  currency: "INR",
  objectives: "",
  dutiesA: "",
  dutiesB: "",
  termMonths: 12,
  autoRenew: false,
  renewalMonths: 12,
  meetings: "quarterly",
  shareRevenue: false,
  shareA: 50,
  commissionPct: 10,
  commissionMonths: 12,
  confirmDays: 7,
  products: "",
  territory: "",
  exclusive: false,
  discountPct: 20,
  minAnnualPurchase: null,
  pricing: "",
  leadDays: 14,
  minOrder: "",
  deliveryTerms: "supplier",
  inspectionDays: 7,
  warrantyMonths: 12,
  paymentDays: 30,
  lateInterest: 1.5,
  definitiveDays: 90,
  confidentiality: true,
  dataProtection: false,
  compliance: true,
  nonSolicit: false,
  nonSolicitMonths: 12,
  indemnity: true,
  liabilityCap: true,
  noticeDays: 30,
  cureDays: 30,
  witnesses: false,
  jurisdiction: "india",
  customLaw: "",
  venue: "",
  disputes: "courts",
};

const ref = (term: string) => (term.startsWith("Party") ? term : `the ${term}`);

function checkPercent(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error(`${label} must be between 0% and 100%.`);
}

export function buildBusinessAgreement(i: BusinessAgreementInput): { title: string; blocks: DocBlock[] } {
  const type = i.type;
  const title = AGREEMENT_TITLES[type];
  const roles = ROLES[type];
  const a = ref(roles.a);
  const b = ref(roles.b);
  const A = cap(a);
  const B = cap(b);
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  const mou = type === "mou";
  const doc = mou ? "MoU" : "Agreement";
  if (type === "collaboration" && i.shareRevenue) checkPercent(i.shareA, "Party A's share");
  if (type === "referral") checkPercent(i.commissionPct, "The commission");
  if (type === "reseller") checkPercent(i.discountPct, "The reseller discount");
  const d = new DocBuilder();
  const nameA = fill(i.partyA.name, `${roles.a} name`);
  const nameB = fill(i.partyB.name, `${roles.b} name`);

  d.title(title);
  d.p(`This ${title} (the “${doc}”) is made on ${longDate(i.effectiveDate, "Effective date")} (the “Effective Date”) between:`);
  d.partyList([partyLine(i.partyA, roles.a, roles.a), partyLine(i.partyB, roles.b, roles.b)]);
  d.p(`${cap(a)} and ${b} are each a “Party” and together the “Parties”.`);

  // 1. Background and objectives
  const background: Record<AgreementType, string> = {
    collaboration: "The Parties wish to work together on a business collaboration (the “Collaboration”).",
    referral: "The Referrer wishes to introduce potential customers to the Company, and the Company wishes to reward successful introductions with a commission.",
    reseller: "The Supplier makes or distributes the Products and wishes to appoint the Reseller to resell them, and the Reseller wishes to buy the Products and resell them.",
    supply: "The Supplier supplies the Products and the Buyer wishes to buy them from the Supplier on a continuing basis.",
    mou: "The Parties wish to record their shared understanding about a possible business relationship between them.",
  };
  d.clause("Background and Objectives", [background[type], "The objectives of the Parties are:", { bullets: linesOrBlank(i.objectives, "Objectives") }]);

  // 2. Responsibilities
  d.clause("Responsibilities", [
    `${A} shall be responsible for:`,
    { bullets: linesOrBlank(i.dutiesA, `${roles.a} responsibilities`) },
    `${B} shall be responsible for:`,
    { bullets: linesOrBlank(i.dutiesB, `${roles.b} responsibilities`) },
    `Each Party shall carry out its responsibilities with reasonable skill, care and diligence, cooperate in good faith, give the other Party the information it reasonably needs, and tell the other Party promptly about anything that may affect this ${doc}.`,
    "Each Party shall name a representative for day-to-day matters, and may replace them by written notice.",
  ]);

  // 3. Commercial terms by type
  if (type === "collaboration") {
    const freq: Record<MeetingFrequency, string> = { monthly: "every month", quarterly: "every quarter", "as-needed": "when either Party reasonably asks" };
    d.clause("Governance", [
      `The Parties' representatives shall meet ${freq[i.meetings]} to review progress, solve problems and plan next steps.`,
      "A decision to change the scope, the budget or the timetable of the Collaboration, or to make a public announcement about it, needs the written agreement of both Parties.",
    ]);
    d.clause(
      "Costs and Revenue",
      i.shareRevenue
        ? [
            `The Parties shall share the net revenue from the Collaboration, after deducting the costs they have agreed, as follows: Party A ${pct(i.shareA)} and Party B ${pct(100 - i.shareA)}.`,
            `The Party that receives revenue from the Collaboration shall pay the other Party its share within ${spell(i.paymentDays, "day")} after receiving it, with a statement showing how the share was calculated.`,
            "Each Party shall bear its own costs unless the Parties agree otherwise in writing. Each Party shall keep accurate records, and the other Party may inspect them once a year on reasonable notice.",
          ]
        : ["Each Party shall bear its own costs and keep its own revenue from the Collaboration, unless the Parties agree otherwise in writing."],
    );
  } else if (type === "referral") {
    d.clause("Referrals", [
      `The Referrer may introduce potential customers to the Company by sending the Company their contact details by email, after getting their consent to be contacted. A customer becomes a “Referred Customer” only if the Company confirms within ${spell(i.confirmDays, "day")} that the customer is new to it.`,
      "The Company decides whether and on what terms to do business with a Referred Customer, and has no duty to accept any customer.",
      "The Referrer has no authority to make promises, give warranties or sign contracts for the Company, and shall use only marketing materials that the Company has approved.",
      "The Referrer shall follow the laws on advertising, consumer protection and data protection when it refers customers, and shall tell people about its commission where the law requires it.",
    ]);
    d.clause("Commission", [
      `The Company shall pay the Referrer a commission of ${pct(i.commissionPct)} of the net revenue it receives from each Referred Customer's purchases made within ${plural(i.commissionMonths, "month")} after that customer's first purchase. Net revenue means the amounts the Company actually receives, excluding taxes, refunds and chargebacks.`,
      `The Company shall pay the commission within ${spell(i.paymentDays, "day")} after the end of each month in which it received the revenue, with a statement showing the Referred Customers and the revenue on which it was calculated. The Referrer may ask once a year to check the Company's records for this.`,
      taxItem(jur.region, `the ${roles.b}`),
      lateInterestItem(i.lateInterest, `the ${roles.b}`),
    ]);
  } else if (type === "reseller") {
    d.clause("Appointment", [
      `The Supplier appoints the Reseller as its ${i.exclusive ? "exclusive" : "non-exclusive"} reseller of the following products (the “Products”) in the following territory (the “Territory”) during the term of this Agreement:\nProducts: ${fill(i.products, "Products")}\nTerritory: ${fill(i.territory, "Territory")}`,
      "The Reseller buys the Products from the Supplier as principal and resells them in its own name and at its own risk. It is not the Supplier's agent and cannot bind the Supplier.",
      "The Reseller shall focus its sales efforts on the Territory. The Reseller is free to set its own resale prices.",
    ]);
    d.clause("Prices, Orders and Payment", [
      `The Reseller buys the Products at the Supplier's list price, less a discount of ${pct(i.discountPct)}. The Supplier may change its list prices by giving the Reseller at least ${spell(60, "day")}' written notice, and the new prices apply to orders placed after the notice period ends.`,
      "The Reseller orders Products by written purchase order. An order is binding when the Supplier confirms it in writing, and the Supplier shall not refuse a reasonable order without a good reason.",
      (i.minAnnualPurchase ?? 0) > 0 && `The Reseller shall buy Products with a total value of at least ${money(i.minAnnualPurchase, i.currency)} at the discounted price in each year of this Agreement.`,
      `The Reseller shall pay each invoice within ${spell(i.paymentDays, "day")} of the invoice date. Risk in the Products passes to the Reseller on delivery, and title passes when the Supplier has received payment in full.`,
      taxItem(jur.region, "the Reseller"),
      lateInterestItem(i.lateInterest, "the Reseller"),
    ]);
    d.clause("Reseller Obligations", [
      "The Reseller shall:",
      {
        bullets: [
          "use reasonable efforts to promote and sell the Products",
          "give customers accurate information about the Products, and make no promise or warranty beyond those the Supplier gives",
          "give customers first-line support, and tell the Supplier promptly about defects and complaints",
          "follow the Supplier's reasonable brand and product-handling guidelines",
          "give the Supplier a short sales report each quarter, if the Supplier asks",
        ],
      },
    ]);
    d.clause("Product Warranty and Returns", [
      `The Supplier warrants that the Products will conform to their specifications and be free from defects in materials and workmanship for ${plural(i.warrantyMonths, "month")} after delivery to the Reseller.`,
      "If a Product does not meet this warranty, the Supplier shall at its option replace it, repair it or give the Reseller a credit for it, within a reasonable time after the Reseller reports the problem. This is the Reseller's only remedy for breach of the warranty.",
    ]);
  } else if (type === "supply") {
    d.clause("Supply of Products", [
      `The Supplier shall sell and deliver, and the Buyer shall buy, the following products (the “Products”) in the quantities that the Buyer orders by written purchase order:\n${fill(i.products, "Products")}`,
      i.minOrder.trim() && `Minimum order: ${trimStop(i.minOrder)}.`,
      `An order is binding when the Supplier confirms it in writing. The Supplier shall deliver each confirmed order within ${spell(i.leadDays, "day")} after confirmation, or by the date the Parties agree in the order.`,
      "The Buyer may give the Supplier non-binding forecasts of the Products it expects to need, and the Supplier shall use reasonable efforts to plan for them.",
    ]);
    d.clause("Prices and Payment", [
      `The prices of the Products are:\n${fill(i.pricing, "Product prices")}`,
      `The Supplier may change its prices by giving the Buyer at least ${spell(60, "day")}' written notice. Orders that the Supplier confirmed before the notice date keep the old price.`,
      `The Buyer shall pay each invoice within ${spell(i.paymentDays, "day")} of the invoice date.`,
      taxItem(jur.region, "the Buyer"),
      lateInterestItem(i.lateInterest, "the Buyer"),
    ]);
    d.clause("Delivery, Risk and Title", [
      i.deliveryTerms === "buyer"
        ? "The Buyer shall collect the Products from the Supplier's premises, or arrange collection, on the delivery date. The Supplier shall have each order ready and packed for collection."
        : "The Supplier shall deliver the Products to the Buyer's premises or to another address in the order, and shall pay the cost of delivery.",
      "Risk of loss or damage to the Products passes to the Buyer on delivery. Title passes to the Buyer when the Supplier has received payment in full for them.",
    ]);
    d.clause("Quality and Inspection", [
      "The Supplier warrants that the Products will match their agreed specifications, be of satisfactory quality, be free from defects, and comply with the laws that apply to them.",
      `The Buyer shall inspect each delivery within ${spell(i.inspectionDays, "day")} after receiving it and tell the Supplier in writing about any shortage, damage or non-conformity. Products that are not rejected within that period are treated as accepted, but this does not affect the warranty below.`,
      `For ${plural(i.warrantyMonths, "month")} after delivery, the Supplier shall replace or repair any Product that does not meet this clause, or refund the price paid for it, within a reasonable time after the Buyer reports the problem.`,
    ]);
  } else {
    d.clause("Intended Cooperation", [
      "The Parties intend to explore and, if they agree terms, to carry out the cooperation described in this MoU. They shall act in good faith, share the information that each reasonably needs, and meet as often as they find useful.",
    ]);
    d.clause("Definitive Agreement", [
      `The Parties intend to negotiate in good faith a definitive written agreement for the cooperation within ${spell(i.definitiveDays, "day")} after the Effective Date. If they have not signed one by then, this MoU ends unless they extend it in writing.`,
    ]);
    d.clause("Non-Binding Nature", [
      "Except for the clauses on Confidentiality, Costs, Term, Governing Law and Disputes, and General, this MoU is not legally binding. It does not oblige either Party to enter into any transaction, and either Party may stop the discussions at any time by written notice.",
    ]);
    d.clause("Costs", ["Each Party shall bear its own costs of negotiating and carrying out this MoU."]);
  }

  // Term
  d.clause("Term", [
    mou
      ? `This MoU takes effect on the Effective Date and lasts for ${plural(i.termMonths, "month")}, unless it ends earlier under the Definitive Agreement clause or is extended in writing by both Parties.`
      : `This Agreement starts on the Effective Date and continues for ${plural(i.termMonths, "month")} (the “Initial Term”), unless it is ended earlier under this Agreement.`,
    !mou &&
      (i.autoRenew
        ? `After the Initial Term, this Agreement renews automatically for successive periods of ${plural(i.renewalMonths, "month")}, unless either Party gives the other at least ${spell(i.noticeDays, "day")}' written notice of non-renewal before the end of the current period.`
        : "After the Initial Term, this Agreement ends unless the Parties agree in writing to renew it."),
  ]);

  // Exclusivity
  if (type === "collaboration" || type === "referral" || type === "reseller") {
    const text: Record<string, string> = {
      "collaboration-on": "During the term, neither Party shall enter into a similar collaboration with a third party for the same purpose without the other Party's written consent.",
      "collaboration-off": "This Agreement is not exclusive. Each Party remains free to do business with others, as long as it does not breach this Agreement.",
      "referral-on": "During the term, the Referrer shall not refer potential customers for the Company's products or services to a competitor of the Company.",
      "referral-off": "This Agreement is not exclusive. The Referrer may refer customers to others, and the Company may work with other referrers and sell directly.",
      "reseller-on": "During the term, the Supplier shall not appoint another reseller of the Products in the Territory, or sell the Products there itself, and the Reseller shall not sell competing products.",
      "reseller-off": "The Supplier may appoint other resellers and sell the Products itself in the Territory, and the Reseller may sell other products.",
    };
    d.clause("Exclusivity", [text[`${type}-${i.exclusive ? "on" : "off"}`]]);
  }

  if (!mou) {
    d.clause("Intellectual Property and Marks", [
      "Each Party keeps ownership of its own intellectual property. This Agreement gives neither Party any right in the other's intellectual property, except as stated in this clause.",
      "Each Party gives the other a limited, non-exclusive, non-transferable, royalty-free license to use its names, logos and trademarks only as needed for this Agreement and in line with the owner's brand guidelines. Neither Party may register a name or mark that is confusingly similar to the other's.",
      type === "collaboration" && "Intellectual property created jointly under this Agreement will be owned as the Parties agree in writing. Until they agree, neither Party may license or sell it to a third party without the other Party's consent.",
    ]);
  }

  if (i.confidentiality || mou) d.clause("Confidentiality", confidentialityItems({ mutual: true, discloser: "", recipient: "", years: 3 }));

  if (i.dataProtection && !mou) {
    d.clause("Data Protection", [
      "If the Parties share personal data under this Agreement, each Party acts as an independent controller of the data for its own use, unless they agree otherwise in a separate data sharing or processing agreement.",
      "Each Party shall follow the data protection laws that apply to it, share only the personal data that is necessary, keep it secure, and tell the other Party promptly about a personal data breach that affects it.",
    ]);
  }

  if (i.compliance && !mou) {
    d.clause("Compliance with Laws", [
      "Each Party shall follow the laws that apply to it, including anti-bribery and anti-corruption laws and economic sanctions and export control laws. Neither Party shall offer, give, ask for or accept a bribe or other improper payment in connection with this Agreement.",
      "Each Party shall tell the other promptly if it becomes aware of a breach of this clause.",
    ]);
  }

  if (i.nonSolicit && !mou) {
    d.clause("Non-Solicitation", [
      `During the term and for ${plural(i.nonSolicitMonths, "month")} after it ends, neither Party shall directly solicit for employment any employee of the other Party who was involved in this Agreement, without the other Party's written consent, to the extent the law allows such a restriction. A general advertisement that is not aimed at those people is not a breach.`,
    ]);
  }

  if (!mou) {
    d.clause("Warranties", [
      "Each Party warrants that it has the power and authority to enter into and carry out this Agreement, and that doing so does not breach any agreement it has with someone else.",
      "Except as stated in this Agreement, neither Party gives any other warranty, express or implied, to the extent the law allows.",
    ]);
  }

  if (i.indemnity && !mou) {
    d.clause("Indemnification", [
      "Each Party shall defend and indemnify the other against claims by a third party arising from its breach of the law, its gross negligence or willful misconduct, or a claim that its materials infringe that third party's intellectual property rights, and against the damages and reasonable costs finally awarded or agreed in settlement.",
      "The Party seeking indemnity shall tell the other promptly about the claim, let it control the defense and settlement, and give reasonable help at the indemnifying Party's cost.",
    ]);
  }

  if (!mou) {
    const feesPhrase =
      type === "referral"
        ? "the commission paid or payable under this Agreement in the twelve (12) months before the event that gave rise to the claim"
        : type === "reseller" || type === "supply"
          ? "the amounts paid or payable for Products under this Agreement in the twelve (12) months before the event that gave rise to the claim"
          : "the amounts paid or payable between the Parties under this Agreement in the twelve (12) months before the event that gave rise to the claim";
    const capOn = i.liabilityCap && type !== "collaboration";
    d.clause("Limitation of Liability", liabilityItems({ cap: capOn ? "fees" : "none", feesPhrase, payer: b }));
  }

  // Termination
  const effects: Record<AgreementType, string> = {
    collaboration: "When this Agreement ends, the Parties shall settle revenue shares and costs up to the end date, and jointly created intellectual property stays subject to the Intellectual Property and Marks clause.",
    referral: "Ending this Agreement does not affect commission already earned on Referred Customers, which stays payable for the commission period in the Commission clause, unless the Company ended this Agreement because the Referrer materially breached it.",
    reseller: "When this Agreement ends, the Reseller shall stop using the Supplier's marks. The Supplier shall deliver orders it confirmed before the end date, and the Reseller may sell its remaining stock for ninety (90) days afterwards, unless the Supplier ended this Agreement for the Reseller's breach.",
    supply: "When this Agreement ends, the Supplier shall deliver orders it confirmed before the end date and the Buyer shall pay for them, unless this Agreement was ended for the breach of the Party that ordered or supplied them.",
    mou: "",
  };
  if (mou) {
    d.clause("Ending this MoU", ["Either Party may end this MoU at any time by written notice to the other Party. Ending it does not affect the clauses on Confidentiality, Costs, Governing Law and Disputes, and General, which continue."]);
  } else {
    d.clause("Termination", [
      ...terminationItems({ convenience: true, noticeDays: i.noticeDays, cureDays: i.cureDays }),
      effects[type],
      "Ending this Agreement does not affect rights that arose before it ended. Clauses that by their nature should continue, including those on payment, intellectual property, confidentiality, liability and governing law, continue.",
    ]);
    d.clause("Force Majeure", forceMajeureItems());
  }

  d.clause("Notices", noticesItems({ name: nameA, email: i.partyA.email }, { name: nameB, email: i.partyB.email }));
  d.clause("Governing Law and Disputes", disputeItems({ method: i.disputes, jur, venue: i.venue }));
  d.clause("General", generalItems({ relationship: "independent" }));

  d.signatures(
    [
      { heading: `For ${a}: ${nameA}`, name: i.partyA.signer, title: i.partyA.signerTitle },
      { heading: `For ${b}: ${nameB}`, name: i.partyB.signer, title: i.partyB.signerTitle },
    ],
    { intro: `IN WITNESS WHEREOF, the Parties have signed this ${doc} as of the Effective Date.`, witnesses: i.witnesses },
  );
  return { title, blocks: d.blocks };
}

