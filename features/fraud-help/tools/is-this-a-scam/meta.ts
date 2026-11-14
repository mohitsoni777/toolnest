import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FRD-003",
  slug: "is-this-a-scam",
  studio: "fraud-help",
  name: "Is This a Scam? Checker",
  title: "Is This a Scam? Check Investment, Job, Loan App and Call Frauds",
  description:
    "Tick the warning signs of a trading group, task job, loan app, KYC message or digital arrest call, see the risk, and verify on official SEBI, RBI and govt sites.",
  category: "Cyber Fraud",
  priority: "P0",
  icon: "SearchCheck",
  keywords: [
    "is this a scam",
    "stock market whatsapp group scam",
    "part time job task scam",
    "fake loan app check",
    "digital arrest scam",
    "how to check sebi registered adviser",
    "kyc update sms fraud",
    "olx qr code scam",
  ],
  intro:
    "Scams in India follow a handful of patterns: stock-tip and trading groups with fake apps, part-time task jobs, instant loan apps, KYC and electricity-bill messages, \"digital arrest\" video calls, courier fees, online buyer QR codes and fake prizes. Pick the kind of offer or call you received and tick the signs that match. The checker tells you how risky it looks, explains what genuine organisations never do, and points you to the official place to verify — SEBI's intermediary search and SEBI Check for @valid UPI IDs, NSE, RBI's Alert List and lender lists, MCA, Sanchar Saathi Chakshu and the cyber-crime portal. It is a checklist, not a database lookup, and nothing you tick leaves your browser.",
  howTo: [
    "Choose what kind of offer, call or message you received.",
    "Tick every warning sign that matches what happened.",
    "Read the risk level and the note on what genuine organisations do.",
    "Verify the person, app or company with the official links, and report it if it is a scam.",
  ],
  faq: [
    {
      q: "How do I check if a stock adviser or trading app is genuine?",
      a: "Search the name or registration number in SEBI's list of registered intermediaries, and check the broker on NSE or BSE. Since October 2025, registered intermediaries collect money through UPI IDs ending in @valid, which you can confirm with SEBI Check. Never pay into a personal account.",
    },
    {
      q: "Is a \"digital arrest\" real?",
      a: "No. Indian law has no digital arrest. Police, CBI, ED, customs and courts do not question or arrest people over a video call, and they never ask you to transfer money to prove your innocence. Disconnect and report the number on Sanchar Saathi Chakshu.",
    },
    {
      q: "How can I tell if a loan app is legal?",
      a: "A legal app names the bank or RBI-registered NBFC that gives the loan, shows the full cost before you accept, and does not take your contacts or photos. Check the lender in RBI's lists on rbi.org.in. Threats and morphed photos are a crime — report them at cybercrime.gov.in.",
    },
    {
      q: "Does this tool check a specific number, UPI ID or website?",
      a: "No. It does not look anything up; it helps you recognise the pattern and sends you to the official site that can verify it. Report suspicious numbers on Sanchar Saathi Chakshu and frauds at cybercrime.gov.in or 1930.",
    },
    {
      q: "What should I do if I have already paid?",
      a: "Call 1930 immediately or report at cybercrime.gov.in so the money can be held, tell your bank, and use the Cyber Fraud Money-Back Plan on this site for the next steps and a letter to your bank.",
    },
  ],
  privacy: "local",
});
