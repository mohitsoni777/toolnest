import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-021",
  slug: "business-agreement-generator",
  studio: "legal",
  name: "Business Agreement Generator",
  title: "Business Agreement Generator – Collaboration, Referral & More",
  description:
    "Generate a business agreement with parties, objectives, responsibilities and terms: collaboration, referral, reseller, supply or MoU. Free and private, Word and PDF.",
  category: "Business Contracts",
  priority: "P0",
  icon: "HeartHandshake",
  keywords: [
    "business agreement generator",
    "business agreement template",
    "collaboration agreement template",
    "referral agreement template",
    "reseller agreement template",
    "supply agreement template",
    "mou format",
    "business partnership agreement",
  ],
  intro:
    "A business agreement sets out how two companies will work together: who the parties are, what they want to achieve, what each must do, how money flows, how long it lasts and how it can end. This generator builds a complete numbered agreement for five common arrangements: a business collaboration, a referral and commission agreement, a reseller or distribution agreement, a supply agreement and a non-binding memorandum of understanding. You choose the commercial terms and the protections, and the document is written around them.",
  howTo: [
    "Choose the type of agreement, then enter both parties with their addresses and emails for notices.",
    "List the objectives and each party's responsibilities, one per line, and set the term and renewal.",
    "Fill in the commercial terms for your type: revenue share, commission rate and period, reseller discount and territory, or product prices, delivery and warranty.",
    "Switch the protections on or off: confidentiality, data protection, compliance, non-solicitation, indemnity and a liability cap.",
    "Pick the governing law and how disputes are resolved, check the live preview, then download the agreement as Word or PDF.",
  ],
  faq: [
    {
      q: "Which type of agreement should I choose?",
      a: "Use a collaboration agreement when two businesses pursue a shared project, a referral agreement when one party introduces customers for a commission, a reseller agreement when one party buys products to resell, a supply agreement for regular purchases of goods, and an MoU to record intentions before a binding deal. For one-off services, a service agreement fits better.",
    },
    {
      q: "Is a memorandum of understanding legally binding?",
      a: "Mostly not. The generated MoU states that it is not legally binding, except for confidentiality, costs, term, governing law and dispute resolution, and general clauses, and that either side can stop at any time. It is meant to lead to a definitive agreement within the number of days you set.",
    },
    {
      q: "How is the referral commission calculated?",
      a: "The commission is the percentage you choose of the net revenue the company actually receives from each referred customer's purchases during the commission period after the customer's first purchase. Net revenue excludes taxes, refunds and chargebacks. The company reports and pays within the days you set.",
    },
    {
      q: "Can I make a reseller or referral arrangement exclusive?",
      a: "Yes, with a toggle. Exclusive arrangements can raise competition-law questions in some places, for example limits on where a reseller may sell or on setting resale prices. The generated reseller agreement lets the reseller set its own resale prices and focuses it on the territory without banning other sales.",
    },
    {
      q: "Can this agreement have more than two parties?",
      a: "No. It is written for two parties. For three or more, use this agreement as a base and have a lawyer adapt the parties, signatures and payment flows, or sign separate agreements between each pair of parties.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The agreement is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  examples: [
    {
      title: "Referral commission",
      body: "A 15% commission on net revenue from each referred customer's purchases for 18 months after their first purchase, paid within 30 days after the end of each month in which the company receives the revenue.",
    },
  ],
  privacy: "local",
});
