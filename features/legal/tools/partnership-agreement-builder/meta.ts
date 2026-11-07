import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-007",
  slug: "partnership-agreement-builder",
  studio: "legal",
  name: "Partnership Agreement Builder",
  title: "Partnership Agreement Builder – Free Partnership Deed Maker",
  description:
    "Create a partnership agreement for 2 to 5 partners with capital, profit sharing, roles, decision rules, exit and dissolution terms. Free, private, Word and PDF export.",
  category: "Business Legal",
  priority: "P0",
  icon: "Users",
  keywords: [
    "partnership agreement builder",
    "partnership deed format",
    "partnership agreement template",
    "partnership deed india",
    "profit sharing agreement",
    "general partnership agreement",
    "business partner agreement",
    "partnership agreement generator",
  ],
  intro:
    "A written partnership agreement decides who owns what and who decides what before money and opinions get in the way. This builder produces a complete numbered agreement for two to five partners: capital contributions, how profits and losses are shared (equally, by capital or by custom percentages), who manages the firm and who is a silent partner, banking, new partners, retirement and valuation on exit, death or insolvency, and winding up. For India it is written as a partnership deed under the Indian Partnership Act, 1932.",
  howTo: [
    "Enter the firm name, the nature of the business, the place of business and the agreement date.",
    "Choose the number of partners, then enter each partner's name, address, capital, role and responsibilities, and mark silent partners.",
    "Pick how profits and losses are shared: equally, in proportion to capital, or custom percentages that total 100%.",
    "Set decision rules, bank signing, interest or remuneration, notice to retire and how an outgoing partner is paid.",
    "Choose the governing law and dispute method, review the live preview, then download the agreement as Word or PDF.",
  ],
  faq: [
    {
      q: "How are profits and losses shared if I choose \"by capital\"?",
      a: "Each partner's share is their capital divided by the total capital, rounded to two decimals. For example, capital of 3,00,000, 2,00,000 and 1,00,000 gives 50%, 33.33% and 16.67%. Losses are shared in the same ratio as profits.",
    },
    {
      q: "What is the difference between an active and a silent partner?",
      a: "An active partner takes part in running the firm. A silent partner invests capital and shares in profits and losses but does not manage the firm. In a general partnership every partner, including a silent one, can still be personally liable for the firm's debts.",
    },
    {
      q: "Is this a partnership or an LLP agreement?",
      a: "It is a general partnership agreement. A limited liability partnership (LLP) is a separate legal form with its own statute and agreement, so use a different document for an LLP, a company or a limited partnership.",
    },
    {
      q: "Do I need to register the partnership?",
      a: "In India, registering a firm with the Registrar of Firms is optional, but an unregistered firm has limits on suing to enforce contract rights. Other countries have their own rules. The agreement says the partners may register the firm, and you should check local requirements and stamp duty.",
    },
    {
      q: "What happens when a partner leaves or dies?",
      a: "The agreement sets a notice period and pays the outgoing partner their capital plus their share of undistributed profits (book value), a valuer's figure, or an agreed amount, in installments you choose. You can choose whether the firm continues after a death or insolvency or is wound up.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The agreement is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  examples: [
    {
      title: "Profit share by capital",
      body: "Three partners contribute INR 3,00,000, INR 2,00,000 and INR 1,00,000 (total INR 6,00,000). Profits and losses are shared 50%, 33.33% and 16.67%.",
    },
  ],
  privacy: "local",
});
