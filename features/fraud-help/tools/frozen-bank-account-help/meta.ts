import { defineTool } from "@/types/tool";

export default defineTool({
  id: "FRD-002",
  slug: "frozen-bank-account-help",
  studio: "fraud-help",
  name: "Frozen Bank Account Helper",
  title: "Bank Account Frozen by Cyber Cell? 90-Day Rule and Letters",
  description:
    "Bank account frozen over a cyber-fraud complaint? See your 90-day date, what to ask the bank and police, the proof you need, and ready letters for both.",
  category: "Cyber Fraud",
  priority: "P0",
  icon: "LockKeyhole",
  keywords: [
    "bank account frozen by cyber cell",
    "how to unfreeze bank account cyber crime",
    "lien on bank account cyber fraud",
    "90 days bank freeze rule",
    "account frozen due to upi fraud complaint",
    "p2p crypto bank account frozen",
    "letter to bank for unfreezing account",
  ],
  intro:
    "Thousands of people in India find their bank account suddenly frozen because money from someone else's cyber-fraud complaint reached them — often through a sale, a P2P crypto trade or a transfer they thought was normal. This helper works out how long your account has been frozen and the date 90 days are complete (after which the Ministry of Home Affairs procedure, reported in January 2026, says the bank should lift the hold if no court order has come). It explains whether the hold should cover only the disputed amount, lists the steps and the proof to collect for your situation, and writes two letters: one asking your bank for the freeze details (and release after 90 days), and one to the investigating officer. Nothing you type leaves your browser.",
  howTo: [
    "Enter the date your account was frozen, and whether the whole account or only an amount is on hold.",
    "Add the disputed amount and your balance if you know them, and pick where the suspected credit came from.",
    "Optionally fill in your name, bank, complaint number and police station for the letters.",
    "Read where you stand and the steps, then download the plan with both letters as PDF or Word.",
  ],
  faq: [
    {
      q: "Why was my bank account frozen without notice?",
      a: "When someone reports a cyber fraud, the police use the national CFCFRMS system to ask every bank the money passed through to hold it. If part of that money reached your account — even as payment for something you sold — your bank may freeze the amount or the whole account, usually without telling you who asked.",
    },
    {
      q: "What is the 90-day rule?",
      a: "Under the Ministry of Home Affairs standard operating procedure reported in January 2026, if a bank does not receive a court or restoration order within 90 days of the hold, it should lift it. If a court has already passed an order, the court decides instead.",
    },
    {
      q: "Can the bank freeze my whole account for a small disputed amount?",
      a: "The procedure, as reported, says the hold should be limited to the disputed amount, and courts have criticised blanket freezes. Ask the bank in writing to restrict the hold to that amount so you can use the rest of your money.",
    },
    {
      q: "How do I get the money released through court?",
      a: "A lawyer can apply to the Magistrate for release of the property under section 503 of the Bharatiya Nagarik Suraksha Sanhita, 2023 (earlier section 457 of the CrPC), with proof that the money was received legitimately, such as invoices, chats and trade records.",
    },
    {
      q: "Is my information stored?",
      a: "Only in your browser, so you can come back to it. Nothing is uploaded. Use Reset to clear it.",
    },
  ],
  examples: [
    {
      title: "Whole account frozen for a small lien",
      body: "Frozen on 1 Aug 2026 for a ₹12,000 disputed credit, with ₹80,000 in the account: 90 days were complete on 30 Oct 2026, and about ₹68,000 should be usable if only the disputed amount is held.",
    },
  ],
  privacy: "local",
});
