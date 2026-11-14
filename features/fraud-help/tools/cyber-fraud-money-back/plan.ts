import type { DocBlock } from "@/lib/doc-blocks";
import { analyse, fmtDate, SOP_NO_COURT_LIMIT, type CaseInput, type FraudType } from "./logic";

export const TYPE_LABEL: Record<FraudType, string> = {
  upi: "UPI payment I did not make",
  card: "Debit/credit card transaction I did not make",
  netbanking: "Net banking transfer I did not make",
  "sim-swap": "SIM swap / my number stopped working, then money went",
  investment: "Fake investment, trading or crypto app",
  job: "Part-time job / task scam (likes, reviews)",
  "loan-app": "Loan app harassment or extortion",
  "digital-arrest": "\"Digital arrest\" or fake police/CBI/customs call",
  other: "Other online fraud",
};

export interface PlanDetails extends CaseInput {
  name: string;
  bank: string;
  accountLast4: string;
  txnRef: string;
  city: string;
  ackNo: string;
}

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export function buildPlan(d: PlanDetails): { blocks: DocBlock[]; error?: string } {
  const r = analyse(d);
  if (r.error) return { blocks: [], error: r.error };
  const b: DocBlock[] = [];
  const p = (text: string) => b.push({ type: "p", text });
  const li = (text: string) => b.push({ type: "li", text });

  b.push({ type: "h1", text: "Your cyber fraud action plan" });
  b.push({ type: "kv", label: "What happened", value: TYPE_LABEL[d.type] });
  b.push({ type: "kv", label: "Amount lost", value: inr(d.amount) });
  b.push({ type: "kv", label: "Date of fraud", value: `${fmtDate(new Date(Date.parse(d.fraudDate)))} (${r.daysSince === 0 ? "today" : r.daysSince === 1 ? "yesterday" : `${r.daysSince} days ago`})` });

  b.push({ type: "h2", text: "1. Do this right now" });
  if (r.urgent) p("The first hours matter most: police can ask banks to hold the money in the fraudster's account only while it is still there.");
  li("Call 1930 (National Cyber Crime Helpline, 24×7) and give the transaction details. Write down the acknowledgement number they give you.");
  li("Or file the complaint yourself at cybercrime.gov.in → \"Report Cyber Crime\" → Financial Fraud. Upload screenshots and the bank SMS.");
  li(`Call your bank's official helpline (number on the back of your card or on the bank's website — never one found through a search ad) and block your ${d.type === "card" ? "card" : d.type === "netbanking" ? "net banking" : "UPI, cards and net banking"}. Ask for a complaint reference number.`);
  if (d.type === "sim-swap") li("Visit your mobile operator's store with ID to block the SIM and get a replacement. Report the number on sancharsaathi.gov.in.");
  if (d.type === "digital-arrest") li("Cut the call. No police, CBI, ED, customs or court in India arrests anyone or collects money over a video call. Do not send any more money.");
  if (d.type === "loan-app") li("Do not pay more to stop the harassment. Uninstall the app, take screenshots of threats, and report the app on cybercrime.gov.in and to the app store.");
  li("Change your UPI PIN, net banking password and email password from a safe device. Remove screen-sharing apps (AnyDesk, TeamViewer, QuickSupport) if the scammer asked you to install one.");

  b.push({ type: "h2", text: "2. Your rights with the bank" });
  const L = r.liability;
  switch (L.kind) {
    case "pending":
      p(`For an unauthorised electronic transaction, RBI rules say you pay nothing if you tell the bank within 3 working days. Tell the bank before about ${fmtDate(L.reportBy)} (weekends excluded, bank holidays not counted — go earlier to be safe).`);
      break;
    case "zero":
      p("You told the bank within 3 working days, so under RBI rules your liability for this unauthorised transaction is zero.");
      break;
    case "limited":
      p(`You told the bank on working day 4–7, so under RBI rules your liability is limited to ${inr(L.cap)} for this type of account. The most you should bear here is ${inr(L.payable)}; the bank should refund the rest.`);
      break;
    case "bank-policy":
      p("The bank was told after 7 working days, so your liability depends on the bank's board-approved policy. Still complain in writing — many banks refund part or all of it.");
      break;
    case "not-covered":
      p("Because you made or approved the payment yourself after being tricked (or it was not a bank transaction), RBI's zero-liability rule usually does not apply. Your main route is the police complaint: money that is still in the fraudster's account can be frozen and returned to you.");
      break;
  }
  if (r.shadowCreditBy) li(`The bank should credit the disputed amount to your account (shadow credit) within 10 working days of your report — about ${fmtDate(r.shadowCreditBy)}.`);
  if (r.bankResolveBy) li(`The bank must settle the complaint within 90 days — by about ${fmtDate(r.bankResolveBy)}.`);
  if (r.ombudsmanFrom) li(`If the bank rejects your complaint or does not reply by ${fmtDate(r.ombudsmanFrom)}, complain free of cost to the RBI Ombudsman at cms.rbi.org.in (within one year of the bank's reply).`);
  else li("If the bank rejects your complaint or does not reply within 30 days, complain free of cost to the RBI Ombudsman at cms.rbi.org.in.");

  b.push({ type: "h2", text: "3. Getting frozen money back" });
  p("When you report quickly, the police use the national system (CFCFRMS) to put a hold on the money in the accounts it reached. To get it back:");
  if (d.amount < SOP_NO_COURT_LIMIT) {
    li(`Your amount is below ${inr(SOP_NO_COURT_LIMIT)}. Under the Ministry of Home Affairs procedure reported in January 2026, such amounts can be refunded without a court order once the police verify the money trail. Follow up with the cyber police station handling your complaint and ask for the refund.`);
  } else {
    li(`Your amount is ${inr(SOP_NO_COURT_LIMIT)} or more, so a court order is usually needed. Ask the police to register an FIR, then apply (through the police or a lawyer) to the Magistrate for release of the held money to you.`);
  }
  li("Keep checking the complaint status on cybercrime.gov.in with your acknowledgement number, and reply quickly if the police ask for documents.");
  li("Refunds usually cover only the money that was caught and held. Money already withdrawn by the fraudster may take much longer or may not be recovered.");

  b.push({ type: "h2", text: "4. Keep these ready" });
  for (const x of [
    "Bank statement showing the transaction(s), with UTR / reference numbers",
    "Screenshots of chats, calls list, payment screens, app or website names and links",
    "The fraudster's phone numbers, UPI IDs, bank account numbers if shown",
    "Your 1930 / NCRP acknowledgement number and bank complaint reference",
    "Copy of your ID (Aadhaar/PAN) — share it only with the police or your bank's official channels",
  ]) li(x);

  b.push({ type: "h2", text: "5. Beware of a second scam" });
  p("Victims are often called by fake \"recovery agents\", lawyers or officers who promise to get the money back for a fee. Police and banks never charge for refunds. Do not pay anyone to recover your money.");

  b.push({ type: "hr" });
  b.push({ type: "h2", text: "Letter to your bank" });
  const today = fmtDate(new Date(Date.parse(d.today)));
  p(`Date: ${today}\n\nTo,\nThe Branch Manager / Grievance Officer\n${d.bank || "[Bank name]"}${d.city ? `, ${d.city}` : ""}`);
  p(`Subject: Fraudulent transaction of ${inr(d.amount)} on ${fmtDate(new Date(Date.parse(d.fraudDate)))} — request to block, investigate and reverse`);
  p(`Dear Sir/Madam,\n\nI, ${d.name || "[Your name]"}, hold account number ending ${d.accountLast4 || "XXXX"} with your bank. On ${fmtDate(new Date(Date.parse(d.fraudDate)))}, ${inr(d.amount)} was debited from my account through a fraudulent transaction${d.txnRef ? ` (reference / UTR: ${d.txnRef})` : ""}. ${d.youApproved ? "I was deceived into making this payment by fraudsters." : "I did not make or authorise this transaction and did not share my PIN, OTP or password with anyone."}\n\nI have reported the matter on the National Cyber Crime Reporting Portal / helpline 1930${d.ackNo ? ` (acknowledgement no. ${d.ackNo})` : ""}.\n\nI request you to:\n1. Block my debit card, UPI and net banking access to prevent further loss.\n2. Raise a dispute and investigate the transaction, and share the beneficiary details with the police.\n3. ${d.youApproved ? "Help the police place a hold on the amount in the receiving account and return it to me." : "Reverse the amount to my account as per the RBI circular on limiting the liability of customers in unauthorised electronic banking transactions (6 July 2017), including a shadow credit within 10 working days."}\n4. Give me a written acknowledgement with a complaint reference number.\n\nCopies of the transaction details and my complaint are attached.\n\nYours faithfully,\n${d.name || "[Your name]"}\n[Phone] · [Email]`);

  b.push({ type: "small", text: "This plan is general information based on RBI rules and the MHA procedure as reported in January 2026, not legal advice. Rules and timelines can change; confirm with your bank, the police or a lawyer. Nothing you typed here was sent anywhere." });
  return { blocks: b };
}
