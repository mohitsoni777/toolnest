import type { DocBlock } from "@/lib/doc-blocks";
import { analyse, fmtDate, parseDate, type FreezeInput, type Source } from "./logic";

export interface FreezeDetails extends FreezeInput {
  source: Source;
  name: string;
  bank: string;
  accountLast4: string;
  city: string;
  complaintNo: string;
  policeStation: string;
}

export const SOURCE_LABEL: Record<Source, string> = {
  sale: "Payment for goods or services I sold",
  "p2p-crypto": "Selling USDT/crypto on a P2P platform",
  "salary-family": "Salary, refund, or money from family/friends",
  unknown: "I don't know which credit caused it",
};

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export function buildPlan(d: FreezeDetails): { blocks: DocBlock[]; error?: string } {
  const r = analyse(d);
  if (r.error) return { blocks: [], error: r.error };
  const b: DocBlock[] = [];
  const p = (text: string) => b.push({ type: "p", text });
  const li = (text: string) => b.push({ type: "li", text });
  const frozenOn = fmtDate(parseDate(d.frozenDate)!);
  const acc = d.accountLast4 || "XXXX";
  const nm = d.name || "[Your name]";

  b.push({ type: "h1", text: "Frozen bank account: your plan" });
  b.push({ type: "kv", label: "Frozen since", value: `${frozenOn} (${r.daysFrozen} days)` });
  if (!d.courtOrder) b.push({ type: "kv", label: "90 days complete on", value: `${fmtDate(r.ninetyOn)}${r.daysLeft > 0 ? ` (${r.daysLeft} days left)` : " (already passed)"}` });
  if (d.lien > 0) b.push({ type: "kv", label: "Disputed amount on hold", value: inr(d.lien) });

  b.push({ type: "h2", text: "Where you stand" });
  switch (r.stage) {
    case "early":
      p("Your account was frozen recently. This usually happens because money linked to someone's cyber-fraud complaint reached your account, often without you knowing. Act now: find out which complaint it is and give the police your proof early.");
      break;
    case "waiting":
      p(`Your account has been frozen for ${r.daysFrozen} days. Under the Ministry of Home Affairs procedure reported in January 2026, if no court or restoration order is received within 90 days, the bank should lift the hold. Keep following up with the police in the meantime.`);
      break;
    case "ninety-passed":
      p("More than 90 days have passed. Under the Ministry of Home Affairs procedure reported in January 2026, if the bank has not received a court or restoration order in this time, it should lift the hold. Send the bank the release request below and keep a copy.");
      break;
    case "court":
      p("A court has passed an order in this matter, so the 90-day rule no longer decides the timeline. Ask a lawyer to apply to that court for release of your money, with your proof that it was received legitimately.");
      break;
  }
  if (r.wholeAccountIssue) {
    p(`Your whole account is frozen, but the disputed amount is ${inr(d.lien)}. The procedure says the hold should cover only the disputed amount${r.shouldBeFree !== null ? `, which would free about ${inr(r.shouldBeFree)} for you to use` : ""}. Ask the bank in writing to limit the hold to that amount.`);
  } else if (d.scope === "unknown") {
    p("Ask the bank whether the whole account is frozen or only a specific amount (lien). The hold should cover only the disputed amount.");
  }

  b.push({ type: "h2", text: "Steps" });
  li("Visit or write to your branch and ask in writing for: who asked for the freeze (police station / state), the complaint or FIR number, the date, and the exact amount held. Banks often know only the NCRP acknowledgement number — that is enough to find the police station.");
  li("Contact the investigating officer at that cyber police station. Explain where the credit came from and give your proof (list below). Ask them to send a release / \"no objection\" letter to the bank for your money.");
  if (r.wholeAccountIssue || d.scope === "unknown") li("Ask the bank and the officer to restrict the hold to the disputed amount, so the rest of your money can be used.");
  if (r.stage === "ninety-passed") li("Send the bank the release request below, asking it to lift the hold because 90 days have passed with no court order. Ask for a written reply.");
  else if (!d.courtOrder) li(`If nothing happens, on ${fmtDate(r.ninetyOn)} ask the bank to lift the hold under the 90-day rule (letter below).`);
  li("If the police do not release it and the matter is in court, a lawyer can apply to the Magistrate for release of your money under section 503 of the Bharatiya Nagarik Suraksha Sanhita, 2023 (earlier section 457 CrPC), with your proof.");
  li("If the bank does not reply to your written request within 30 days, complain to the RBI Ombudsman at cms.rbi.org.in. Use cybercrime.gov.in or 1930 only to report fraud, not to unfreeze accounts.");

  b.push({ type: "h2", text: "Proof that helps" });
  const proof: Record<Source, string[]> = {
    sale: ["Invoice or bill for the sale", "Chat or order showing the buyer and the item", "Delivery proof, GST invoice or shop records"],
    "p2p-crypto": ["P2P platform order ID and trade history (screenshots and exported file)", "Buyer's profile/KYC name shown on the platform", "Chats on the platform; your own KYC on the platform", "Tax records (TDS on crypto) if you have them"],
    "salary-family": ["Salary slip or employer letter", "Message or note from the family member/friend who sent it", "Your ID proof and PAN"],
    unknown: ["Bank statement for the 30 days before the freeze, with the credits you don't recognise marked", "Your ID proof and PAN"],
  };
  for (const x of [...proof[d.source], "Bank statement showing the credit and the freeze", "Your ID (Aadhaar/PAN) and address proof"]) li(x);
  if (d.source === "p2p-crypto") p("P2P crypto sellers are often caught up because buyers pay with defrauded money. Stop trading on that account until the matter is settled, and do not accept payments from third parties.");

  b.push({ type: "hr" });
  b.push({ type: "h2", text: "Letter 1 — to your bank" });
  p(`Date: ${fmtDate(parseDate(d.today)!)}\n\nTo,\nThe Branch Manager\n${d.bank || "[Bank name]"}${d.city ? `, ${d.city}` : ""}`);
  p(`Subject: Freeze on account ending ${acc} — request for details${r.stage === "ninety-passed" ? " and release after 90 days" : ""}`);
  p(`Dear Sir/Madam,\n\nMy account ending ${acc} has been frozen since ${frozenOn}. I have not been given any notice explaining the reason.\n\nI request you to give me in writing:\n1. The authority (police station and state) that asked for the freeze, with the complaint/FIR or NCRP acknowledgement number.\n2. Whether the whole account or only a specific amount is on hold, and that amount.\n\n${r.wholeAccountIssue ? `As I understand it, only the disputed amount of ${inr(d.lien)} should be held. Please allow me to use the remaining balance.\n\n` : ""}${r.stage === "ninety-passed" ? `More than 90 days have passed since the hold was placed. As far as I know, no court or restoration order has been received. Under the standard operating procedure of the Ministry of Home Affairs for such holds, I request you to lift the hold and restore access to my funds, or tell me in writing the order under which it continues.\n\n` : ""}Yours faithfully,\n${nm}\n[Phone] · [Email]`);

  b.push({ type: "h2", text: "Letter 2 — to the investigating officer" });
  p(`To,\nThe Investigating Officer / SHO\n${d.policeStation || "[Cyber police station, city]"}`);
  p(`Subject: Release of hold on my account ending ${acc} — ${d.complaintNo ? `complaint no. ${d.complaintNo}` : "[complaint / NCRP no.]"}`);
  p(`Respected Sir/Madam,\n\nMy account ending ${acc} with ${d.bank || "[Bank name]"} has been on hold since ${frozenOn}${d.lien > 0 ? ` for ${inr(d.lien)}` : ""}, apparently in connection with the above complaint.\n\nThe credit in question was: ${SOURCE_LABEL[d.source].toLowerCase()}. I had no knowledge of any fraud and I am ready to cooperate fully. I attach the proof listed below.\n\nI request you to verify the documents and issue a release / no-objection letter to the bank so that my funds can be restored.\n\nYours faithfully,\n${nm}\n[Phone] · [Email]\n\nEnclosures: ${proof[d.source].join("; ")}; bank statement; ID proof.`);

  b.push({ type: "small", text: "General information based on the MHA procedure as reported in January 2026 and the BNSS, not legal advice. If your money is large or the police are not responding, consult a lawyer. Nothing you typed here was sent anywhere." });
  return { blocks: b };
}
