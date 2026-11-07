import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder, type ClauseItem } from "../../_shared/legal-p0-1/builder";
import { confidentialityItems, generalItems } from "../../_shared/legal-p0-1/clauses";
import { fill, linesOrBlank, longDate, money, pct, plural, spell, trimStop } from "../../_shared/legal-p0-1/format";
import { disputeItems, resolveJurisdiction } from "../../_shared/legal-p0-1/jurisdiction";
import type { LawInput } from "../../_shared/legal-p0-1/types";

export type ProfitMethod = "equal" | "capital" | "custom";
export type DecisionRule = "majority" | "unanimous";
export type BankSigning = "any-one" | "any-two" | "all";
export type ExitValuation = "book" | "market" | "agreed";
export type FiscalYearEnd = "auto" | "mar-31" | "jun-30" | "sep-30" | "dec-31";

export interface Partner {
  name: string;
  address: string;
  capital: number | null;
  /** Used only when the profit method is "custom". */
  share: number | null;
  active: boolean;
  duties: string;
}

export interface PartnershipInput extends LawInput {
  firmName: string;
  businessNature: string;
  principalPlace: string;
  effectiveDate: string;
  fixedTermYears: number | null;
  partners: Partner[];
  currency: string;
  profitMethod: ProfitMethod;
  interestOnCapital: number;
  remunerationMonthly: number | null;
  decisionRule: DecisionRule;
  spendingLimit: number | null;
  bankSigning: BankSigning;
  fiscalYearEnd: FiscalYearEnd;
  noticeDays: number;
  exitValuation: ExitValuation;
  payoutMonths: number;
  continueOnDeath: boolean;
  confidentiality: boolean;
  postExitRestriction: boolean;
  postExitMonths: number;
  witnesses: boolean;
}

export const EMPTY_PARTNER: Partner = { name: "", address: "", capital: null, share: null, active: true, duties: "" };

export const DEFAULT_PARTNERSHIP_INPUT: PartnershipInput = {
  firmName: "",
  businessNature: "",
  principalPlace: "",
  effectiveDate: "",
  fixedTermYears: null,
  partners: [EMPTY_PARTNER, EMPTY_PARTNER],
  currency: "INR",
  profitMethod: "equal",
  interestOnCapital: 0,
  remunerationMonthly: null,
  decisionRule: "majority",
  spendingLimit: null,
  bankSigning: "any-two",
  fiscalYearEnd: "auto",
  noticeDays: 90,
  exitValuation: "book",
  payoutMonths: 6,
  continueOnDeath: true,
  confidentiality: true,
  postExitRestriction: false,
  postExitMonths: 12,
  witnesses: true,
  jurisdiction: "india",
  customLaw: "",
  venue: "",
  disputes: "arbitration",
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Each partner's percentage of profits and losses. Throws a readable error when the inputs
 * cannot produce a valid split (custom shares not adding up to 100, or missing capital).
 */
export function profitShares(partners: Partner[], method: ProfitMethod): number[] {
  const n = partners.length;
  if (n < 2) throw new Error("A partnership needs at least two partners.");
  if (method === "equal") return partners.map(() => round2(100 / n));
  if (method === "capital") {
    if (partners.some((p) => p.capital === null || p.capital < 0)) throw new Error("Enter every partner's capital to share profits in proportion to capital.");
    const total = partners.reduce((s, p) => s + (p.capital ?? 0), 0);
    if (total <= 0) throw new Error("Total capital must be above zero to share profits in proportion to capital.");
    return partners.map((p) => round2(((p.capital ?? 0) / total) * 100));
  }
  if (partners.some((p) => p.share === null || p.share < 0)) throw new Error("Enter a profit share for every partner.");
  const total = round2(partners.reduce((s, p) => s + (p.share ?? 0), 0));
  if (Math.abs(total - 100) > 0.01) throw new Error(`The profit shares add up to ${pct(total)}. They must total 100%.`);
  return partners.map((p) => p.share ?? 0);
}

function fiscalYearText(end: FiscalYearEnd, region: string): string {
  const resolved = end === "auto" ? (region === "india" ? "mar-31" : "dec-31") : end;
  return { "mar-31": "March 31", "jun-30": "June 30", "sep-30": "September 30", "dec-31": "December 31" }[resolved];
}

const BANK_TEXT: Record<BankSigning, string> = {
  "any-one": "any one active Partner",
  "any-two": "any two Partners",
  all: "all Partners",
};

export function buildPartnershipAgreement(i: PartnershipInput): { title: string; blocks: DocBlock[] } {
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  const india = jur.region === "india";
  const title = india ? "Partnership Deed" : "Partnership Agreement";
  const partners = i.partners;
  const shares = profitShares(partners, i.profitMethod);
  if (!Number.isFinite(i.noticeDays) || i.noticeDays < 0) throw new Error("Notice period must be zero or more days.");
  if (i.interestOnCapital < 0 || i.interestOnCapital > 50) throw new Error("Interest on capital must be between 0% and 50%.");
  const label = (idx: number) => `Partner ${idx + 1}`;
  const firm = fill(i.firmName, "Firm name");
  const d = new DocBuilder();

  d.title(title);
  d.p(`This ${title} (the “Agreement”) is made on ${longDate(i.effectiveDate, "Effective date")} (the “Effective Date”) between:`);
  d.partyList(partners.map((p, idx) => `${fill(p.name, `${label(idx)} name`)}, of ${fill(p.address, `${label(idx)} address`)} (“${label(idx)}”)`));
  d.p("The persons above are each a “Partner” and together the “Partners” or the “Parties”.");

  // 1. Name and business
  d.clause("Name, Business and Place", [
    `The Partners agree to carry on business in partnership under the name “${firm}” (the “Firm”).`,
    `The business of the Firm is: ${trimStop(fill(i.businessNature, "Nature of business"))}. The Firm may also carry on any other lawful business that the Partners agree in writing.`,
    `The Firm's principal place of business is ${fill(i.principalPlace, "Place of business")}, and the Firm may open other places of business that the Partners agree.`,
    i.fixedTermYears && i.fixedTermYears > 0
      ? `The partnership starts on the Effective Date and continues for ${plural(i.fixedTermYears, "year")}, unless it is ended earlier or extended by the Partners in writing.`
      : "The partnership starts on the Effective Date and continues until it is ended under this Agreement.",
    india
      ? "The Firm is a partnership firm governed by the Indian Partnership Act, 1932 and this Agreement. The Partners may register the Firm with the Registrar of Firms, and agree to sign the documents needed to do so."
      : `The Firm is a general partnership governed by this Agreement and, where this Agreement is silent, by the partnership law that applies under ${jur.law}.`,
  ]);

  // 2. Partners and capital
  const capitalLines = partners.map((p, idx) => `${label(idx)}: ${fill(p.name, `${label(idx)} name`)}. Capital: ${money(p.capital, i.currency, `${label(idx)} capital`)}. ${p.active ? "Active partner" : "Silent partner"}.`);
  const totalKnown = partners.every((p) => p.capital !== null) ? partners.reduce((s, p) => s + (p.capital ?? 0), 0) : null;
  d.clause("Partners and Capital", [
    "The Partners contribute the following capital to the Firm, in cash unless they agree otherwise in writing, on or before the Effective Date:",
    { bullets: capitalLines },
    totalKnown !== null && `The total initial capital of the Firm is ${money(totalKnown, i.currency)}.`,
    i.interestOnCapital > 0
      ? `Each Partner is entitled to simple interest on their capital at ${pct(i.interestOnCapital)} per year, payable only out of the profits of the Firm.`
      : "Capital contributions do not earn interest.",
    "More capital may be contributed only if all Partners agree in writing, in the proportions they agree. No Partner may withdraw capital without the written consent of all Partners.",
  ]);

  // 3. Profits and losses
  const shareLines = partners.map((p, idx) => `${label(idx)} (${fill(p.name, `${label(idx)} name`)}): ${pct(shares[idx])}`);
  const methodText = i.profitMethod === "equal" ? "equally" : i.profitMethod === "capital" ? "in proportion to the capital each Partner contributed" : "in the percentages agreed by the Partners";
  d.clause("Profits and Losses", [
    `The net profits of the Firm are shared ${methodText}, and the Partners bear its losses in the same ratio, as follows:`,
    { bullets: shareLines },
    "Net profit is calculated at the end of each financial year, after paying the Firm's expenses and any remuneration and interest due under this Agreement. It is paid out as the Partners agree.",
    (i.remunerationMonthly ?? 0) > 0 &&
      `Each active Partner is entitled to a monthly remuneration of ${money(i.remunerationMonthly, i.currency)}, treated as an expense of the Firm and payable whether or not the Firm makes a profit, unless the Partners agree to change it in writing.`,
    "Taxes on the Firm and on the Partners shall be paid as required by the tax laws that apply to each of them.",
  ]);

  // 4. Management and responsibilities
  const mgmt: ClauseItem[] = [
    i.decisionRule === "unanimous"
      ? "Decisions about the Firm's business require the agreement of all Partners who take part in management."
      : "Decisions about the Firm's business are made by a majority of the Partners who take part in management, counted by head.",
    "Silent Partners contribute capital and share in profits and losses but do not take part in the management of the Firm and cannot bind it.",
    "The following decisions always need the written consent of all Partners: admitting a new partner, changing the nature of the Firm's business, selling the whole or a main part of the business, taking a loan, giving a guarantee or creating a charge over the Firm's assets, and starting legal proceedings for the Firm other than to collect money owed.",
    (i.spendingLimit ?? 0) > 0 && `Any single purchase, contract or commitment above ${money(i.spendingLimit, i.currency)} also needs the written consent of all Partners.`,
    "The Partners shall be responsible for the following:",
  ];
  partners.forEach((p, idx) => {
    mgmt.push({ plain: `${label(idx)} (${p.active ? "active" : "silent"} partner):` });
    mgmt.push({
      bullets: p.active
        ? linesOrBlank(p.duties, `${label(idx)} responsibilities`)
        : p.duties.trim()
          ? linesOrBlank(p.duties, `${label(idx)} responsibilities`)
          : ["Contributes capital; takes no part in day-to-day management"],
    });
  });
  d.clause("Management and Responsibilities", mgmt);

  // 5. Duties
  d.clause("Duties of the Partners", [
    "Each Partner shall act honestly and in good faith for the benefit of the Firm, give the Firm the time and attention that their role needs, and keep the other Partners informed about the business.",
    "No Partner may use the Firm's property, name or business information for their own benefit, or take a secret profit from the Firm's business, and while a Partner none may carry on a business that competes with the Firm without the written consent of the other Partners.",
    "Each Partner shall act within the authority this Agreement gives them. A Partner who causes loss to the Firm by willful neglect, fraud or acting outside their authority shall make good the loss.",
  ]);

  // 6. Accounts and banking
  d.clause("Accounts and Banking", [
    "The Firm shall keep proper books of account at its principal place of business. Every Partner, and anyone they authorize in writing, may inspect and copy the books at any reasonable time.",
    `The financial year of the Firm ends on ${fiscalYearText(i.fiscalYearEnd, jur.region)}. The Firm shall prepare its accounts for each year within ninety (90) days after the year ends and give a copy to each Partner. The accounts shall be audited if the law requires it or if the Partners agree.`,
    `The Firm shall hold a bank account in its name. Withdrawals and checks must be signed by ${BANK_TEXT[i.bankSigning]}.`,
  ]);

  // 7. New partners and transfers
  d.clause("New Partners and Transfers", [
    "A new partner may be admitted only with the written consent of all Partners and after signing a deed that binds them to this Agreement.",
    "No Partner may sell, assign, pledge or otherwise transfer their interest in the Firm without the written consent of all other Partners.",
  ]);

  // 8. Retirement and exit
  const valuation =
    i.exitValuation === "market"
      ? "the fair market value of the outgoing Partner's interest in the Firm, as determined by an independent chartered accountant or valuer whom the Partners agree on or, if they cannot agree within fifteen (15) days, whom two valuers (one named by the outgoing Partner and one by the remaining Partners) choose jointly; the valuation is final and binding"
      : i.exitValuation === "agreed"
        ? "the amount the Partners agree in writing at the time of exit or, if they do not agree within thirty (30) days, the amount calculated by the book value method: the outgoing Partner's capital plus their share of undistributed profits, less their share of losses, as shown in accounts prepared as at the exit date"
        : "the outgoing Partner's capital plus their share of undistributed profits, less their share of losses and of drawings, as shown in the Firm's accounts prepared as at the exit date";
  d.clause("Retirement and Exit", [
    `A Partner may retire from the Firm by giving all other Partners ${spell(i.noticeDays, "day")}' written notice. A Partner may also be required to retire by the unanimous decision of the other Partners if they are guilty of fraud or willful misconduct, or seriously breach this Agreement.`,
    `The amount due to the outgoing Partner is ${valuation}.`,
    `The remaining Partners shall pay that amount in ${i.payoutMonths <= 1 ? "one payment" : spell(i.payoutMonths, "equal monthly installment")}, starting within thirty (30) days after the exit date, without interest unless the Partners agree otherwise.`,
    "The outgoing Partner remains liable for acts of the Firm before the exit date. The remaining Partners shall continue the business, may keep using the Firm's name unless it includes the outgoing Partner's own name, and shall tell third parties about the change.",
  ]);

  // 9. Death, incapacity, insolvency
  d.clause("Death, Incapacity and Insolvency", [
    i.continueOnDeath
      ? "If a Partner dies, becomes of unsound mind or is declared insolvent, the partnership does not end. The remaining Partners continue the business, and the Partner (or their legal representatives) is paid the amount calculated under the Retirement and Exit clause as at the date of the event."
      : "If a Partner dies, becomes of unsound mind or is declared insolvent, the partnership ends on that date and the Firm is wound up under the clause on Dissolution.",
    "A deceased Partner's legal representatives are not partners in the Firm unless all remaining Partners agree in writing.",
  ]);

  // 10. Dissolution
  d.clause("Dissolution and Winding Up", [
    "The partnership ends if all Partners agree in writing, if it has a fixed term and that term expires, if only one Partner remains, or if the law requires it.",
    "When the partnership ends, the Partners shall wind up the Firm's affairs promptly. The assets of the Firm, including money received from selling them, shall be applied in this order: first to pay the Firm's debts to outsiders; then to repay any loans made to the Firm by a Partner; then to repay each Partner's capital in proportion to what they contributed; and any balance shall be shared in the ratio in which profits are shared.",
    "If the assets are not enough to repay the Firm's debts, the Partners shall bear the shortfall in the ratio in which losses are shared.",
  ]);

  if (i.confidentiality) d.clause("Confidentiality", confidentialityItems({ mutual: true, discloser: "", recipient: "", years: 3 }));

  if (i.postExitRestriction) {
    d.clause("Restrictions After Exit", [
      `For ${plural(i.postExitMonths, "month")} after leaving the Firm, an outgoing Partner shall not carry on a business similar to the Firm's business within the area where the Firm operated, and shall not solicit the Firm's customers or employees, so far as the law allows such restrictions and as long as they are reasonable.`,
      "If a court finds a restriction too broad, it shall apply to the extent the court considers reasonable.",
    ]);
  }

  d.clause("Intellectual Property", ["The Firm's name, trademarks, domain names, accounts, customer records and work created for the Firm in the course of the business belong to the Firm, not to any individual Partner."]);
  d.clause("Governing Law and Disputes", disputeItems({ method: i.disputes, jur, venue: i.venue }));
  d.clause("General", generalItems());

  d.signatures(
    partners.map((p, idx) => ({ heading: `${label(idx)}: ${fill(p.name, `${label(idx)} name`)}` })),
    { intro: "IN WITNESS WHEREOF, the Partners have signed this Agreement as of the Effective Date.", witnesses: i.witnesses },
  );
  return { title, blocks: d.blocks };
}
