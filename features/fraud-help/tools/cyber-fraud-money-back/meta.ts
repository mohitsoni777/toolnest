import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FRD-001",
  slug: "cyber-fraud-money-back",
  studio: "fraud-help",
  name: "Cyber Fraud Money-Back Plan",
  title: "Lost Money to Online Fraud? Step-by-Step Money-Back Plan (India)",
  description:
    "Get a personal action plan after a UPI, card or online fraud in India: 1930 steps, RBI zero-liability deadlines, refund route and a ready letter to your bank.",
  category: "Cyber Fraud",
  priority: "P0",
  icon: "ShieldAlert",
  keywords: [
    "cyber fraud money back",
    "upi fraud refund process",
    "how to get money back after online fraud",
    "1930 cyber fraud complaint",
    "rbi zero liability unauthorised transaction",
    "bank fraud complaint letter",
    "cyber fraud refund below 50000",
    "digital arrest scam what to do",
  ],
  intro:
    "If you lost money to a UPI, card, net banking or online scam in India, what you do in the first hours and days decides how much comes back. This tool asks what happened, when, how much and when you told the bank, then builds a personal plan: what to do right now (1930, cybercrime.gov.in, blocking), your rights under the RBI rules on unauthorised electronic transactions with the actual deadline dates, how frozen money is refunded under the Ministry of Home Affairs procedure (amounts under ₹50,000 without a court order), what evidence to keep, and a ready-to-send letter to your bank. Download it as PDF or Word. Nothing you type leaves your browser.",
  howTo: [
    "If the fraud just happened, call 1930 first, then open this tool.",
    "Choose what happened and say whether you approved the payment yourself after being tricked.",
    "Enter the amount, the date of the fraud and, if you have, the date you told the bank.",
    "Optionally add your name, bank and transaction details to fill in the bank letter.",
    "Read your plan, then download it as PDF or Word, or copy the bank letter and send it.",
  ],
  faq: [
    {
      q: "Will I get my money back after a UPI fraud?",
      a: "It depends on speed and on how the money left. If you did not authorise the transaction and tell the bank within 3 working days, RBI rules say your liability is zero and the bank must refund it. If you were tricked into paying, recovery depends on the police freezing the money in the fraudster's account, which is why calling 1930 within the first hours matters.",
    },
    {
      q: "What is the RBI 3-day rule?",
      a: "Under RBI's 6 July 2017 circular on limiting customer liability, a customer who reports an unauthorised electronic transaction caused by a third-party breach within 3 working days has zero liability. Reporting on working day 4 to 7 limits your loss to ₹5,000 (basic savings), ₹10,000 (other savings, most credit cards) or ₹25,000 (current accounts, cards with a limit above ₹5 lakh). The bank must give a shadow credit within 10 working days.",
    },
    {
      q: "Is a court order needed to get frozen money back?",
      a: "Under the Ministry of Home Affairs standard operating procedure reported in January 2026, disputed amounts below ₹50,000 can be refunded without a court order once the police verify the money trail. Larger amounts usually need an order from the Magistrate for release of the held money.",
    },
    {
      q: "What if my bank does not help?",
      a: "Complain in writing and keep the reference number. If the bank rejects it or does not reply within 30 days, file a free complaint with the RBI Ombudsman at cms.rbi.org.in, within one year of the bank's reply.",
    },
    {
      q: "Someone called offering to recover my money for a fee. Is it genuine?",
      a: "Almost certainly not. Police, banks and the RBI never charge a fee to return defrauded money. Fake recovery agents target people who have already been scammed.",
    },
    {
      q: "Is my information safe here?",
      a: "Yes. The plan and letter are generated in your browser and nothing is uploaded. Your inputs are saved only in this browser so you can come back to them; use Reset to clear them.",
    },
  ],
  examples: [
    {
      title: "UPI fraud reported the next working day",
      body: "₹20,000 taken by a UPI transaction you did not make on Friday 13 Nov 2026, reported to the bank on Monday 16 Nov: zero liability, shadow credit due by about 30 Nov, and Ombudsman complaint possible from 16 Dec if the bank does not reply.",
    },
  ],
  privacy: "local",
});
