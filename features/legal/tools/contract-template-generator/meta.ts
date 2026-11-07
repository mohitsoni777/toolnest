import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-001",
  slug: "contract-template-generator",
  studio: "legal",
  name: "Contract Template Generator",
  title: "Contract Template Generator – Free Basic Contract Templates",
  description:
    "Generate a basic service contract, business agreement, partnership agreement or sale of goods contract from your details. Download as Word or PDF. Free and private.",
  category: "Legal Documents",
  priority: "P0",
  icon: "FileSignature",
  keywords: [
    "contract template generator",
    "free contract template",
    "service contract template",
    "business agreement template",
    "partnership agreement template",
    "sale of goods contract",
    "simple contract format",
    "basic contract generator",
  ],
  intro:
    "A written contract turns a handshake into clear, enforceable terms. This generator builds a plain-English basic contract in four forms: a service contract, a business agreement, a two-partner partnership agreement and a sale of goods contract. Enter the parties, the money and the key terms, switch optional clauses on or off, and the numbered contract updates as you type. Anything you leave blank is shown in [square brackets] so you can finish it by hand.",
  howTo: [
    "Choose the contract template: service, business agreement, partnership or sale of goods.",
    "Enter both parties' names and addresses, then the details for that template, such as the services and fee, the business purpose, the capital and profit split, or the goods and price.",
    "Switch the optional clauses on or off and pick the governing law and how disputes are resolved.",
    "Check the live preview. Any detail left empty appears in [square brackets] for you to complete.",
    "Download the contract as Word or PDF, copy it, or print it, and have both parties sign.",
  ],
  faq: [
    {
      q: "Which contract template should I choose?",
      a: "Use the Service Contract when one party does work for another for a fee, the Business Agreement when two businesses cooperate on a shared project, the Partnership Agreement when two people run a business together and share its profits, and the Sale of Goods Contract when one party sells physical products to another.",
    },
    {
      q: "Is a contract made with this template legally binding?",
      a: "A contract is generally binding when both parties agree to its terms, intend to be bound, exchange something of value and have the capacity to sign. Some places also require stamp duty, notarization or registration for certain contracts. This is a template, not legal advice, so have a lawyer review any important deal.",
    },
    {
      q: "What do the square brackets in the document mean?",
      a: "Any detail you leave empty is shown in [square brackets], for example [Client name] or [Delivery date]. Fill it in on the form, or complete it by hand in the Word file or printout before signing.",
    },
    {
      q: "Can I sign the contract electronically?",
      a: "In many countries electronic signatures are valid for ordinary commercial contracts, for example under the US ESIGN Act and India's Information Technology Act, 2000. A few document types, such as wills and some property transfers, still need handwritten signatures or registration, so check the rules for your contract.",
    },
    {
      q: "How is the total price calculated in the sale of goods contract?",
      a: "The price is the quantity multiplied by the price per unit, rounded to two decimals. The advance is the percentage you choose of that total, and the balance is the rest, due within the number of days you set after delivery.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The contract is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  examples: [
    {
      title: "Sale of goods",
      body: "100 T-shirts at INR 500 each, 30% advance: total price INR 50,000 (fifty thousand Indian rupees), advance INR 15,000 on signing and the balance of INR 35,000 within 15 days after delivery.",
    },
  ],
  privacy: "local",
});
