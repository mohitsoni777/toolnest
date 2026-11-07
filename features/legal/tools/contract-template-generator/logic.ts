import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder } from "../../_shared/legal-p0-1/builder";
import {
  confidentialityItems,
  forceMajeureItems,
  generalItems,
  lateInterestItem,
  liabilityItems,
  partyLine,
  taxItem,
  terminationItems,
} from "../../_shared/legal-p0-1/clauses";
import { fill, linesOrBlank, longDate, money, moneyWithWords, pct, plural, spell, trimStop } from "../../_shared/legal-p0-1/format";
import { disputeItems, resolveJurisdiction } from "../../_shared/legal-p0-1/jurisdiction";
import { EMPTY_PARTY, type LawInput, type PartyInput } from "../../_shared/legal-p0-1/types";

export type ContractTemplate = "service" | "business" | "partnership" | "sale";

export const TEMPLATE_TITLES: Record<ContractTemplate, string> = {
  service: "Service Contract",
  business: "Business Agreement",
  partnership: "Partnership Agreement",
  sale: "Sale of Goods Contract",
};

export interface ContractInput extends LawInput {
  template: ContractTemplate;
  partyA: PartyInput;
  partyB: PartyInput;
  effectiveDate: string;
  currency: string;
  noticeDays: number;
  confidentiality: boolean;
  liabilityCap: boolean;
  lateInterest: boolean;
  // Service contract
  services: string;
  feeType: "fixed" | "hourly" | "monthly";
  fee: number | null;
  paymentDays: number;
  termType: "completion" | "fixed" | "ongoing";
  endDate: string;
  ipToClient: boolean;
  // Business agreement
  purpose: string;
  dutiesA: string;
  dutiesB: string;
  shareProfits: boolean;
  shareA: number;
  exclusive: boolean;
  businessMonths: number;
  // Partnership agreement
  firmName: string;
  businessNature: string;
  place: string;
  capitalA: number | null;
  capitalB: number | null;
  profitA: number;
  // Sale of goods
  goods: string;
  quantity: number | null;
  unitPrice: number | null;
  deliveryDate: string;
  deliveryPlace: string;
  deliveryPaidBy: "seller" | "buyer";
  advancePct: number;
  inspectionDays: number;
  warrantyDays: number;
}

export const DEFAULT_CONTRACT_INPUT: ContractInput = {
  template: "service",
  partyA: EMPTY_PARTY,
  partyB: EMPTY_PARTY,
  effectiveDate: "",
  currency: "INR",
  noticeDays: 30,
  confidentiality: true,
  liabilityCap: true,
  lateInterest: false,
  services: "",
  feeType: "fixed",
  fee: null,
  paymentDays: 15,
  termType: "completion",
  endDate: "",
  ipToClient: true,
  purpose: "",
  dutiesA: "",
  dutiesB: "",
  shareProfits: false,
  shareA: 50,
  exclusive: false,
  businessMonths: 12,
  firmName: "",
  businessNature: "",
  place: "",
  capitalA: null,
  capitalB: null,
  profitA: 50,
  goods: "",
  quantity: null,
  unitPrice: null,
  deliveryDate: "",
  deliveryPlace: "",
  deliveryPaidBy: "seller",
  advancePct: 30,
  inspectionDays: 7,
  warrantyDays: 90,
  jurisdiction: "india",
  customLaw: "",
  venue: "",
  disputes: "courts",
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Price, advance and balance for a sale of goods. Any missing input gives nulls. */
export function saleTotals(quantity: number | null, unitPrice: number | null, advancePct: number): { total: number | null; advance: number | null; balance: number | null } {
  if (quantity === null || unitPrice === null || !Number.isFinite(quantity) || !Number.isFinite(unitPrice)) return { total: null, advance: null, balance: null };
  const total = round2(quantity * unitPrice);
  const advance = round2((total * advancePct) / 100);
  return { total, advance, balance: round2(total - advance) };
}

function checkPercent(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error(`${label} must be between 0% and 100%.`);
}

function dateLine(i: ContractInput, term: string): string {
  return `This ${term} (the “Agreement”) is made on ${longDate(i.effectiveDate, "Effective date")} (the “Effective Date”) between:`;
}

function finish(d: DocBuilder, title: string): { title: string; blocks: DocBlock[] } {
  return { title, blocks: d.blocks };
}

function buildService(i: ContractInput): { title: string; blocks: DocBlock[] } {
  const title = TEMPLATE_TITLES.service;
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  const d = new DocBuilder();
  d.title(title);
  d.p(dateLine(i, title));
  d.partyList([partyLine(i.partyA, "Provider", "Provider"), partyLine(i.partyB, "Client", "Client")]);
  d.p("The Provider and the Client are each a “Party” and together the “Parties”.");

  d.clause("Services", [
    `The Provider shall provide the following services to the Client (the “Services”):\n${fill(i.services, "Description of the services")}`,
    "The Provider shall perform the Services with reasonable skill and care, in line with generally accepted industry standards.",
    "Any change to the Services, including to the fees or the timing, must be agreed in writing by both Parties.",
  ]);

  const term =
    i.termType === "fixed"
      ? `This Agreement starts on the Effective Date and continues until ${longDate(i.endDate, "End date")}, unless it is ended earlier under this Agreement or extended in writing by both Parties.`
      : i.termType === "ongoing"
        ? "This Agreement starts on the Effective Date and continues until either Party ends it under the Termination clause."
        : "This Agreement starts on the Effective Date and continues until the Services have been completed and the Provider has been paid in full, unless it is ended earlier under this Agreement.";
  d.clause("Term", [term]);

  const feeItem =
    i.feeType === "hourly"
      ? `The Client shall pay the Provider ${money(i.fee, i.currency, "Hourly rate")} per hour for time spent on the Services, as recorded in the Provider's time records.`
      : i.feeType === "monthly"
        ? `The Client shall pay the Provider ${money(i.fee, i.currency, "Monthly fee")} per month for the Services, invoiced monthly.`
        : `The Client shall pay the Provider a fixed fee of ${moneyWithWords(i.fee, i.currency, "Fee")} for the Services.`;
  d.clause("Fees and Payment", [
    feeItem,
    `The Provider shall invoice the Client, and the Client shall pay each undisputed invoice within ${spell(i.paymentDays, "day")} of receiving it, by bank transfer or another method agreed in writing.`,
    "The Client shall reimburse reasonable expenses that it approved in writing before they were incurred.",
    taxItem(jur.region, "the Client"),
    i.lateInterest && lateInterestItem(1.5, "the Client"),
  ]);

  d.clause("Client Responsibilities", [
    "The Client shall give the Provider the information, access, materials and decisions that the Provider reasonably needs, on time and free of charge.",
    "If the Client delays or does not provide what is needed, the time for performance is extended by the length of the delay, and the Provider is not responsible for delays that result.",
  ]);

  if (i.confidentiality) d.clause("Confidentiality", confidentialityItems({ mutual: true, discloser: "", recipient: "", years: 3 }));

  d.clause(
    "Intellectual Property",
    i.ipToClient
      ? [
          "When the Client has paid all fees due, the Provider assigns to the Client all rights in the deliverables created specifically for the Client under this Agreement.",
          "The Provider keeps ownership of its pre-existing materials, tools, templates and know-how, and grants the Client a non-exclusive, perpetual, worldwide license to use them as part of the deliverables.",
        ]
      : [
          "Each Party keeps ownership of the intellectual property it owned before this Agreement and of anything it creates independently.",
          "The Provider keeps ownership of the deliverables and grants the Client a non-exclusive, perpetual, worldwide license to use them for its own business purposes once all fees due have been paid.",
        ],
  );

  d.clause("Warranties", [
    "The Provider warrants that it has the right to provide the Services and that, to its knowledge, the deliverables will not infringe a third party's intellectual property rights.",
    "The Client warrants that it has the right to give the Provider any materials it supplies for use in the Services.",
    "Except as stated in this Agreement, the Services are provided without other warranties, to the extent the law allows.",
  ]);

  d.clause(
    "Limitation of Liability",
    liabilityItems({
      cap: i.liabilityCap ? "fees" : "none",
      feesPhrase: "the fees paid or payable for the Services in the twelve (12) months before the event that gave rise to the claim",
      payer: "the Client",
    }),
  );

  d.clause("Termination", [
    ...terminationItems({ convenience: true, noticeDays: i.noticeDays, cureDays: 15 }),
    `On termination, the Client shall pay the Provider for Services performed and approved expenses incurred up to the termination date, and each Party shall return the other's property${i.confidentiality ? " and Confidential Information" : ""}.`,
    "Termination does not affect rights that arose before it. Clauses that by their nature should continue, including those on fees, confidentiality, intellectual property, liability and governing law, continue after termination.",
  ]);

  d.clause("Force Majeure", forceMajeureItems());
  d.clause("Governing Law and Disputes", disputeItems({ method: i.disputes, jur, venue: i.venue }));
  d.clause("General", generalItems({ relationship: "independent" }));

  d.signatures([
    { heading: `For the Provider: ${fill(i.partyA.name, "Provider name")}`, name: i.partyA.signer, title: i.partyA.signerTitle },
    { heading: `For the Client: ${fill(i.partyB.name, "Client name")}`, name: i.partyB.signer, title: i.partyB.signerTitle },
  ]);
  return finish(d, title);
}

function buildBusiness(i: ContractInput): { title: string; blocks: DocBlock[] } {
  const title = TEMPLATE_TITLES.business;
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  if (i.shareProfits) checkPercent(i.shareA, "Party A's share");
  const d = new DocBuilder();
  d.title(title);
  d.p(dateLine(i, title));
  d.partyList([partyLine(i.partyA, "Party A", "Party A"), partyLine(i.partyB, "Party B", "Party B")]);
  d.p("Party A and Party B are each a “Party” and together the “Parties”.");

  d.clause("Purpose", [`The Parties agree to cooperate on the following business purpose (the “Purpose”):\n${fill(i.purpose, "Business purpose")}`]);

  d.clause("Responsibilities", [
    "Party A shall be responsible for:",
    { bullets: linesOrBlank(i.dutiesA, "Party A responsibilities") },
    "Party B shall be responsible for:",
    { bullets: linesOrBlank(i.dutiesB, "Party B responsibilities") },
    "Each Party shall perform its responsibilities with reasonable skill and care, cooperate in good faith, and give the other Party the information it reasonably needs.",
  ]);

  d.clause("Term", [
    `This Agreement starts on the Effective Date and continues for ${plural(i.businessMonths, "month")}, unless it is ended earlier under this Agreement or extended in writing by both Parties.`,
  ]);

  d.clause(
    "Financial Terms",
    i.shareProfits
      ? [
          `The Parties shall share the net revenue from the Purpose, after deducting the costs they have agreed, as follows: Party A ${pct(i.shareA)} and Party B ${pct(100 - i.shareA)}.`,
          "Each Party shall bear its own costs unless the Parties agree otherwise in writing.",
          "Each Party shall keep accurate records, give the other Party reasonable access to them, and account for amounts due promptly after they are received, with a statement showing how they were calculated.",
        ]
      : ["Each Party shall bear its own costs and keep its own revenue from the Purpose, unless the Parties agree otherwise in writing."],
  );

  d.clause(
    "Exclusivity",
    i.exclusive
      ? ["During the term of this Agreement, neither Party shall enter into a similar arrangement with a third party for the Purpose without the other Party's written consent."]
      : ["This Agreement is not exclusive. Each Party remains free to do business with others, as long as it does not breach this Agreement."],
  );

  if (i.confidentiality) d.clause("Confidentiality", confidentialityItems({ mutual: true, discloser: "", recipient: "", years: 3 }));

  d.clause("Intellectual Property", [
    "Each Party keeps ownership of its own intellectual property, including its names, logos and trademarks, and neither Party may use the other's without written consent.",
    "Intellectual property created jointly under this Agreement will be owned as the Parties agree in writing. Until they agree, neither Party may license or sell it to a third party without the other Party's consent.",
  ]);

  d.clause("Limitation of Liability", liabilityItems({ cap: "none" }));

  d.clause("Termination", [
    ...terminationItems({ convenience: true, noticeDays: i.noticeDays, cureDays: 30 }),
    "Termination does not affect rights that arose before it. Clauses that by their nature should continue, including those on confidentiality, intellectual property, liability and governing law, continue after termination.",
  ]);

  d.clause("Force Majeure", forceMajeureItems());
  d.clause("Governing Law and Disputes", disputeItems({ method: i.disputes, jur, venue: i.venue }));
  d.clause("General", generalItems({ relationship: "independent" }));

  d.signatures([
    { heading: `For Party A: ${fill(i.partyA.name, "Party A name")}`, name: i.partyA.signer, title: i.partyA.signerTitle },
    { heading: `For Party B: ${fill(i.partyB.name, "Party B name")}`, name: i.partyB.signer, title: i.partyB.signerTitle },
  ]);
  return finish(d, title);
}

function buildPartnership(i: ContractInput): { title: string; blocks: DocBlock[] } {
  const title = TEMPLATE_TITLES.partnership;
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  checkPercent(i.profitA, "Partner A's profit share");
  const d = new DocBuilder();
  d.title(title);
  d.p(`This ${title} (the “Agreement”) is made on ${longDate(i.effectiveDate, "Effective date")} (the “Effective Date”) between:`);
  d.partyList([partyLine(i.partyA, "Partner A", "Partner A"), partyLine(i.partyB, "Partner B", "Partner B")]);
  d.p("Partner A and Partner B are together the “Partners”.");

  const firm = fill(i.firmName, "Firm name");
  d.clause("Name and Business", [
    `The Partners agree to carry on business in partnership under the name “${firm}” (the “Firm”).`,
    `The business of the Firm is: ${trimStop(fill(i.businessNature, "Nature of business"))}. The Firm may carry on any other lawful business that the Partners agree on in writing.`,
    `The Firm's principal place of business is ${fill(i.place, "Place of business")}, or any other place the Partners agree in writing.`,
    "The partnership starts on the Effective Date and continues until it is ended under this Agreement.",
    jur.region === "india" && "The Firm is a partnership firm under the Indian Partnership Act, 1932. The Partners may register the Firm with the Registrar of Firms.",
  ]);

  d.clause("Capital", [
    `Partner A contributes ${money(i.capitalA, i.currency, "Partner A capital")} and Partner B contributes ${money(i.capitalB, i.currency, "Partner B capital")} to the capital of the Firm on or before the Effective Date.`,
    "Capital contributions do not earn interest unless the Partners agree otherwise in writing.",
    "Additional capital may be contributed only if both Partners agree in writing. Neither Partner may withdraw capital without the other's written consent.",
  ]);

  d.clause("Profits and Losses", [
    `The net profits and losses of the Firm shall be shared as follows: Partner A ${pct(i.profitA)} and Partner B ${pct(100 - i.profitA)}.`,
    "Profits shall be calculated at the end of each financial year and paid out as the Partners agree. Taxes on the Firm and on the Partners shall be paid as required by the tax laws that apply to each of them.",
  ]);

  d.clause("Management and Duties", [
    "Both Partners have an equal say in the management of the Firm, and decisions shall be made by agreement of both Partners.",
    "Partner A shall be responsible for:",
    { bullets: linesOrBlank(i.dutiesA, "Partner A responsibilities") },
    "Partner B shall be responsible for:",
    { bullets: linesOrBlank(i.dutiesB, "Partner B responsibilities") },
    "Each Partner shall give the Firm the time and attention it needs, act in good faith, and not make a personal profit from the Firm's business or run a competing business while a Partner without the other Partner's consent.",
    "Neither Partner may, without the other's written consent, take on debt in the Firm's name, give guarantees, sell Firm assets outside the ordinary course of business, or admit a new partner.",
  ]);

  d.clause("Accounts and Banking", [
    "The Firm shall keep proper books of account at its principal place of business, and each Partner may inspect them at any reasonable time.",
    `The financial year of the Firm ends on ${jur.region === "india" ? "March 31" : "December 31"}.`,
    "The Firm shall hold a bank account in its name, and withdrawals require the signature of both Partners.",
  ]);

  if (i.confidentiality) d.clause("Confidentiality", confidentialityItems({ mutual: true, discloser: "", recipient: "", years: 3 }));

  d.clause("Leaving and Ending the Partnership", [
    `A Partner may leave the partnership by giving the other Partner ${spell(i.noticeDays, "day")}' written notice.`,
    "Because the Firm has two Partners, the partnership ends when either Partner leaves, dies, or becomes insolvent, unless the remaining Partner and the departing Partner or their legal representatives agree otherwise in writing.",
    "When the partnership ends, the Firm's assets shall be used first to pay its debts to outsiders, then to repay any loans made by a Partner, then to repay the Partners' capital in proportion to what each contributed, and any balance shall be shared in the same ratio as profits.",
  ]);

  d.clause("Governing Law and Disputes", disputeItems({ method: i.disputes, jur, venue: i.venue }));
  d.clause("General", generalItems());

  d.signatures([{ heading: `Partner A: ${fill(i.partyA.name, "Partner A name")}` }, { heading: `Partner B: ${fill(i.partyB.name, "Partner B name")}` }], {
    intro: "IN WITNESS WHEREOF, the Partners have signed this Agreement as of the Effective Date.",
  });
  return finish(d, title);
}

function buildSale(i: ContractInput): { title: string; blocks: DocBlock[] } {
  const title = TEMPLATE_TITLES.sale;
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  checkPercent(i.advancePct, "The advance payment");
  const { total, advance, balance } = saleTotals(i.quantity, i.unitPrice, i.advancePct);
  const d = new DocBuilder();
  d.title(title);
  d.p(dateLine(i, title));
  d.partyList([partyLine(i.partyA, "Seller", "Seller"), partyLine(i.partyB, "Buyer", "Buyer")]);
  d.p("The Seller and the Buyer are each a “Party” and together the “Parties”.");

  const qty = i.quantity === null ? "[Quantity]" : String(i.quantity);
  d.clause("Goods and Price", [
    `The Seller agrees to sell and the Buyer agrees to buy the following goods (the “Goods”):\n${fill(i.goods, "Description of the goods")}`,
    `The Buyer shall buy ${qty} unit(s) of the Goods at ${money(i.unitPrice, i.currency, "Unit price")} per unit, for a total price of ${moneyWithWords(total, i.currency, "Total price")} (the “Price”).`,
    "The Goods must be new, match the description and any agreed sample, be of satisfactory quality, and be fit for the purposes for which goods of that kind are normally used.",
  ]);

  let paymentItem: string;
  if (i.advancePct <= 0) {
    paymentItem = `The Buyer shall pay the Price within ${spell(i.paymentDays, "day")} after delivery of the Goods.`;
  } else if (i.advancePct >= 100) {
    paymentItem = "The Buyer shall pay the full Price in advance, on signing this Agreement.";
  } else {
    paymentItem = `The Buyer shall pay ${pct(i.advancePct)} of the Price (${money(advance, i.currency, "Advance amount")}) as an advance on signing this Agreement, and the balance of ${money(balance, i.currency, "Balance")} within ${spell(i.paymentDays, "day")} after delivery of the Goods.`;
  }
  d.clause("Payment", [
    paymentItem,
    "The Buyer shall pay by bank transfer or another method agreed in writing.",
    taxItem(jur.region, "the Buyer"),
    i.lateInterest && lateInterestItem(1.5, "the Buyer"),
  ]);

  d.clause("Delivery, Risk and Title", [
    `The Seller shall deliver the Goods to ${fill(i.deliveryPlace, "Delivery address")} on or before ${longDate(i.deliveryDate, "Delivery date")}, and ${i.deliveryPaidBy === "buyer" ? "the Buyer shall pay" : "the Seller shall pay"} the cost of delivery.`,
    "The Seller shall give the Buyer reasonable notice of the delivery. If the Buyer fails to accept delivery without good reason, the Seller may store the Goods at the Buyer's risk and cost.",
    "Risk of loss or damage to the Goods passes to the Buyer on delivery. Title to the Goods passes to the Buyer when the Seller has received the full Price.",
  ]);

  d.clause("Inspection and Acceptance", [
    `The Buyer shall inspect the Goods within ${spell(i.inspectionDays, "day")} after delivery and tell the Seller in writing about any shortage, damage or non-conformity.`,
    "Goods that are not rejected within that period are treated as accepted, without affecting the Buyer's rights under the warranty below.",
  ]);

  d.clause("Warranty", [
    `The Seller warrants that, for ${spell(i.warrantyDays, "day")} after delivery, the Goods will be free from defects in materials and workmanship, and that the Seller has good title to them, free of any lien or other claim.`,
    "If the Goods do not meet this warranty, the Seller shall, at its option, repair or replace them or refund the Price paid for them, within a reasonable time after receiving notice.",
    "The warranty does not cover damage caused by misuse, accident, poor storage, unauthorized repair or normal wear and tear.",
    "These warranties are in addition to any rights the Buyer has by law that cannot be excluded.",
  ]);

  d.clause("Limitation of Liability", liabilityItems({ cap: i.liabilityCap ? "fees" : "none", feesPhrase: "the Price", payer: "the Buyer" }));
  d.clause("Termination", [
    ...terminationItems({ convenience: false, noticeDays: i.noticeDays, cureDays: 15 }),
    "Termination does not affect rights that arose before it, including the Buyer's obligation to pay for Goods already delivered.",
  ]);
  d.clause("Force Majeure", forceMajeureItems());
  d.clause("Governing Law and Disputes", disputeItems({ method: i.disputes, jur, venue: i.venue }));
  d.clause("General", generalItems());

  d.signatures([
    { heading: `For the Seller: ${fill(i.partyA.name, "Seller name")}`, name: i.partyA.signer, title: i.partyA.signerTitle },
    { heading: `For the Buyer: ${fill(i.partyB.name, "Buyer name")}`, name: i.partyB.signer, title: i.partyB.signerTitle },
  ]);
  return finish(d, title);
}

export function buildContract(i: ContractInput): { title: string; blocks: DocBlock[] } {
  switch (i.template) {
    case "business":
      return buildBusiness(i);
    case "partnership":
      return buildPartnership(i);
    case "sale":
      return buildSale(i);
    default:
      return buildService(i);
  }
}

