import type { ClauseItem } from "./builder";
import { fill, pct, spell } from "./format";
import type { Region } from "./jurisdiction";
import type { PartyInput } from "./types";

/**
 * Reusable clause bodies. Strings may contain "{n}", which DocBuilder.clause() replaces with the
 * clause's own number so sub-clauses can refer to each other ("Subject to clause {n}.1").
 */

export function generalItems(opts: { relationship?: "independent" | "none" } = {}): ClauseItem[] {
  return [
    "This Agreement is the entire agreement between the Parties about its subject matter and replaces all earlier discussions, proposals and agreements, whether written or oral.",
    "This Agreement may be changed only in writing signed by both Parties.",
    "Neither Party may assign or transfer this Agreement, or any of its rights or duties under it, without the other Party's prior written consent, which shall not be unreasonably withheld.",
    "If any provision of this Agreement is found to be invalid or unenforceable, it shall be enforced to the maximum extent permitted and the remaining provisions shall stay in full effect.",
    "A delay or failure to exercise a right under this Agreement is not a waiver of that right.",
    "This Agreement does not give any rights to a person who is not a Party to it.",
    opts.relationship === "independent" &&
      "The Parties are independent contractors. Nothing in this Agreement creates a partnership, joint venture, agency or employment relationship between them, and neither Party may bind the other.",
    "This Agreement may be signed in counterparts and by electronic signature. Each signed counterpart is an original, and all of them together form one agreement.",
  ];
}

export function forceMajeureItems(days = 30): ClauseItem[] {
  return [
    `Neither Party is liable for a delay or failure to perform its obligations (other than an obligation to pay money) caused by events beyond its reasonable control, such as natural disasters, epidemics, war, terrorism, riots, government action, power or internet outages, or strikes by people who are not its own staff.`,
    `The affected Party shall tell the other Party promptly, use reasonable efforts to limit the effect of the event, and resume performance as soon as it can. If the event continues for more than ${spell(days, "day")}, either Party may end this Agreement by written notice.`,
  ];
}

export function noticesItems(a: { name: string; email: string }, b: { name: string; email: string }): ClauseItem[] {
  const emails = [a, b].filter((p) => p.email.trim()).map((p) => `${p.name}: ${p.email.trim()}`);
  return [
    "Notices under this Agreement must be in writing and delivered by hand, by courier, or by email to the address or email address given for the receiving Party in this Agreement, or to any other address it has notified in writing.",
    "A notice is treated as received when it is delivered, if sent by hand or courier. A notice sent by email is treated as received when sent, if sent on a business day before 5:00 p.m. in the recipient's location, and otherwise on the next business day, unless the sender receives an automated message that delivery failed.",
    emails.length > 0 && { bullets: emails },
  ];
}

export function confidentialityItems(o: { mutual: boolean; discloser: string; recipient: string; years: number }): ClauseItem[] {
  const who = o.mutual
    ? "one Party (the “Discloser”) gives the other Party (the “Recipient”)"
    : `${o.discloser} (the “Discloser”) gives ${o.recipient} (the “Recipient”)`;
  return [
    `“Confidential Information” means non-public information that ${who} in connection with this Agreement, in any form, that is marked confidential or that a reasonable person would understand to be confidential. It includes business plans, pricing, customer and supplier information, technical data, source code, designs, and know-how.`,
    "The Recipient shall (a) use Confidential Information only to perform or receive the benefit of this Agreement; (b) not disclose it to anyone except employees, advisers and subcontractors who need to know it and are bound by duties of confidentiality at least as protective as this clause; and (c) protect it with at least reasonable care.",
    "These duties do not apply to information that the Recipient can show is or becomes public through no fault of its own, was already lawfully known to it, was developed independently without using the Confidential Information, or was lawfully received from a third party without restriction. The Recipient may disclose Confidential Information to the extent the law or a court order requires, after giving the Discloser prompt notice where the law allows.",
    `When this Agreement ends, or earlier on written request, the Recipient shall return or securely delete the Discloser's Confidential Information, except for copies it must keep by law or in routine backups, which stay protected. The duties in this clause continue for ${spell(o.years, "year")} after this Agreement ends and, for trade secrets, for as long as they remain trade secrets.`,
  ];
}

/** Liability exclusions plus an optional cap. Uses "{n}" to refer back to sub-clause 1. */
export function liabilityItems(o: { cap: "fees" | "none"; feesPhrase?: string; payer?: string }): ClauseItem[] {
  const phrase = o.feesPhrase ?? "the total fees paid or payable under this Agreement in the twelve (12) months before the event that gave rise to the claim";
  return [
    "Nothing in this Agreement excludes or limits liability for fraud, for death or personal injury caused by negligence, for willful misconduct, or for anything else that cannot be excluded or limited by law.",
    "Subject to clause {n}.1, neither Party is liable to the other for any indirect, incidental, special, consequential or punitive loss, or for loss of profits, revenue, goodwill or data, arising out of or in connection with this Agreement, even if it was told such loss was possible.",
    o.cap === "fees" &&
      `Subject to clause {n}.1, each Party's total liability to the other under or in connection with this Agreement is limited to ${phrase}.${o.payer ? ` This limit does not reduce ${o.payer}'s obligation to pay fees that are properly due.` : ""}`,
  ];
}

/** Common termination triggers; add tool-specific "effect of termination" items after these. */
export function terminationItems(o: { convenience: boolean; noticeDays: number; cureDays: number }): ClauseItem[] {
  return [
    o.convenience && `Either Party may end this Agreement for any reason by giving ${spell(o.noticeDays, "day")}' written notice to the other Party.`,
    `Either Party may end this Agreement immediately by written notice if the other Party (a) commits a material breach and, where the breach can be remedied, fails to remedy it within ${spell(o.cureDays, "day")} after receiving written notice of it; or (b) becomes insolvent, enters bankruptcy, liquidation or a similar process, or stops carrying on business.`,
  ];
}

/** Which Party bears taxes on top of the stated fees, worded for the governing region. */
export function taxItem(region: Region, payer: string): string {
  const p = payer;
  switch (region) {
    case "india":
      return `All fees in this Agreement are exclusive of Goods and Services Tax (GST) and any other applicable indirect tax, which ${p} shall pay in addition against a valid tax invoice. If ${p} is required by law to deduct tax at source (TDS), it shall deduct only the amount required, deposit it with the tax authority on time, and give the other Party the matching certificate.`;
    case "us":
      return `All fees in this Agreement are exclusive of sales, use and similar transaction taxes, which ${p} is responsible for where they apply. Each Party is responsible for taxes on its own income.`;
    case "uk":
      return `All fees in this Agreement are exclusive of value added tax (VAT), which ${p} shall pay in addition at the applicable rate against a valid VAT invoice.`;
    default:
      return `All fees in this Agreement are exclusive of applicable taxes such as VAT, GST or sales tax, which ${p} shall pay in addition where they apply. Each Party is responsible for taxes on its own income.`;
  }
}

/** Late-payment interest sentence (percent per month), or null when no interest is charged. */
export function lateInterestItem(ratePerMonth: number | null, payer: string): string | null {
  if (!ratePerMonth || ratePerMonth <= 0) return null;
  return `If ${payer} does not pay an undisputed amount by its due date, interest accrues on the overdue amount at ${pct(ratePerMonth)} per month (or the highest rate the law allows, if lower) from the due date until it is paid.`;
}

/** "Acme Pvt Ltd, of Pune, India (the “Client”)" with bracketed blanks for missing details. */
export function partyLine(p: PartyInput, blankLabel: string, term: string): string {
  return `${fill(p.name, `${blankLabel} name`)}, of ${fill(p.address, `${blankLabel} address`)} (the “${term}”)`;
}
