import type { DocBlock } from "@/lib/doc-blocks";

export interface NdaInput {
  kind: "mutual" | "one-way";
  partyA: string;
  partyAAddress: string;
  partyB: string;
  partyBAddress: string;
  effectiveDate: string; // yyyy-mm-dd
  purpose: string;
  termYears: number;
  survivalYears: number;
  governingLaw: string;
  venue: string;
  nonSolicit: boolean;
  signerA: string;
  signerATitle: string;
  signerB: string;
  signerBTitle: string;
}

function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

export function buildNda(i: NdaInput): { title: string; blocks: DocBlock[] } {
  const mutual = i.kind === "mutual";
  const title = mutual ? "Mutual Non-Disclosure Agreement" : "Non-Disclosure Agreement";
  const discloser = mutual ? "each party" : `${i.partyA} (the “Disclosing Party”)`;
  const recipient = mutual ? "the party receiving Confidential Information (the “Receiving Party”)" : `${i.partyB} (the “Receiving Party”)`;

  const blocks: DocBlock[] = [
    { type: "h1", text: title },
    {
      type: "p",
      text: `This ${title} (the “Agreement”) is entered into on ${longDate(i.effectiveDate)} (the “Effective Date”) between ${i.partyA}, located at ${i.partyAAddress} and ${i.partyB}, located at ${i.partyBAddress} (each a “Party” and together the “Parties”).`,
    },
    { type: "h2", text: "1. Purpose" },
    {
      type: "p",
      text: `${mutual ? "The Parties wish" : `${i.partyA} wishes`} to disclose certain confidential information for the following purpose: ${i.purpose} (the “Purpose”). This Agreement sets out how that information must be protected.`,
    },
    { type: "h2", text: "2. Confidential Information" },
    {
      type: "p",
      text: `“Confidential Information” means any non-public information disclosed by ${discloser} to ${recipient}, in writing, orally, electronically or by inspection, including business plans, financial information, customer and supplier data, technical data, software, designs, know-how and trade secrets, whether or not marked as confidential, that a reasonable person would understand to be confidential.`,
    },
    { type: "h2", text: "3. Exclusions" },
    { type: "p", text: "Confidential Information does not include information that the Receiving Party can show:" },
    { type: "li", text: "is or becomes publicly available through no fault of the Receiving Party;" },
    { type: "li", text: "was lawfully known to the Receiving Party before disclosure, without a duty of confidentiality;" },
    { type: "li", text: "is lawfully received from a third party without restriction; or" },
    { type: "li", text: "is independently developed without use of the Confidential Information." },
    { type: "h2", text: "4. Obligations of the Receiving Party" },
    {
      type: "p",
      text: "The Receiving Party shall (a) use the Confidential Information only for the Purpose; (b) not disclose it to anyone except its employees, advisers or contractors who need to know it for the Purpose and are bound by confidentiality duties at least as protective as this Agreement; and (c) protect it with at least the same care it uses for its own confidential information, and no less than reasonable care.",
    },
    { type: "h2", text: "5. Required Disclosure" },
    {
      type: "p",
      text: "If the Receiving Party is required by law, regulation or court order to disclose Confidential Information, it may do so only to the extent required, and shall, where legally permitted, give prompt written notice so the disclosing Party can seek protection.",
    },
    { type: "h2", text: "6. Term" },
    {
      type: "p",
      text: `This Agreement covers disclosures made during ${plural(i.termYears, "year")} from the Effective Date. The duty to protect Confidential Information continues for ${plural(i.survivalYears, "year")} after this Agreement ends, and for trade secrets for as long as they remain trade secrets under applicable law.`,
    },
    { type: "h2", text: "7. Return or Destruction" },
    {
      type: "p",
      text: "On written request, or when the Purpose ends, the Receiving Party shall promptly return or destroy all Confidential Information and copies, and confirm this in writing, except for copies it must keep by law, which remain subject to this Agreement.",
    },
    { type: "h2", text: "8. No License or Warranty" },
    {
      type: "p",
      text: "All Confidential Information remains the property of the disclosing Party. Nothing in this Agreement grants any license or right to it except as stated. Confidential Information is provided “as is” without warranty of any kind.",
    },
  ];

  let n = 9;
  if (i.nonSolicit) {
    blocks.push(
      { type: "h2", text: `${n++}. Non-Solicitation` },
      {
        type: "p",
        text: `During the term of this Agreement and for 12 months afterwards, neither Party shall directly solicit for employment any employee of the other Party with whom it had contact in connection with the Purpose, except through general advertisements not targeted at those employees.`,
      },
    );
  }
  blocks.push(
    { type: "h2", text: `${n++}. Remedies` },
    {
      type: "p",
      text: "Unauthorized use or disclosure may cause irreparable harm. The disclosing Party is entitled to seek injunctive relief in addition to any other remedies available at law.",
    },
    { type: "h2", text: `${n++}. Governing Law and Jurisdiction` },
    {
      type: "p",
      text: `This Agreement is governed by the laws of ${i.governingLaw}. The courts of ${i.venue} shall have exclusive jurisdiction over any dispute arising from it.`,
    },
    { type: "h2", text: `${n++}. General` },
    {
      type: "p",
      text: "This Agreement is the entire agreement between the Parties about its subject and replaces all prior discussions. It may be changed only in writing signed by both Parties. If any provision is unenforceable, the rest remains in effect. Neither Party may assign this Agreement without the other's written consent. It may be signed in counterparts, including electronically.",
    },
    { type: "spacer", size: 16 },
    { type: "p", text: "IN WITNESS WHEREOF, the Parties have signed this Agreement as of the Effective Date." },
    { type: "spacer", size: 12 },
    { type: "h3", text: i.partyA },
    { type: "kv", label: "Signature", value: "______________________________" },
    { type: "kv", label: "Name", value: i.signerA || "______________________" },
    { type: "kv", label: "Title", value: i.signerATitle || "______________________" },
    { type: "kv", label: "Date", value: "______________________" },
    { type: "spacer", size: 12 },
    { type: "h3", text: i.partyB },
    { type: "kv", label: "Signature", value: "______________________________" },
    { type: "kv", label: "Name", value: i.signerB || "______________________" },
    { type: "kv", label: "Title", value: i.signerBTitle || "______________________" },
    { type: "kv", label: "Date", value: "______________________" },
  );
  return { title, blocks };
}
