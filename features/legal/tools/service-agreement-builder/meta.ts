import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-015",
  slug: "service-agreement-builder",
  studio: "legal",
  name: "Service Agreement Builder",
  title: "Service Agreement Builder – Free Service Contract Generator",
  description:
    "Build a service agreement with scope, fees, term and renewal, service levels, responsibilities, IP, liability and termination. Fixed, monthly or hourly fees. Free.",
  category: "Business Contracts",
  priority: "P0",
  icon: "ClipboardSignature",
  keywords: [
    "service agreement builder",
    "service agreement template",
    "service level agreement template",
    "business service contract",
    "professional services agreement",
    "monthly retainer agreement",
    "service contract generator",
    "service agreement india",
  ],
  intro:
    "A service agreement sets out what a provider will deliver for a client, how and when it will be paid, and what each side must do. This builder produces a complete numbered business agreement from your answers: a defined scope with deliverables and exclusions, optional service levels, a term with automatic renewal, fixed, monthly or hourly fees with taxes and late interest, mutual responsibilities, acceptance and change control, ownership of the work, confidentiality, data protection, warranties, indemnities, a liability cap, insurance and termination.",
  howTo: [
    "Enter the provider and the client, with their addresses and emails for notices, and the agreement date.",
    "Describe the services, list deliverables and exclusions, and add service levels if you promise support hours and a response time.",
    "Set the term and renewal, then the fee model: monthly, fixed project fee or hourly, with payment days, late interest and price increases.",
    "Add each side's responsibilities, choose who owns the deliverables, and switch protections on or off: confidentiality, data protection, indemnity, liability cap, insurance.",
    "Choose the governing law, check the live preview, then download the agreement as Word or PDF.",
  ],
  faq: [
    {
      q: "What is the difference between a service agreement and a freelance agreement?",
      a: "A freelance agreement is built around a single freelancer and a project. A service agreement is the fuller business-to-business form: it covers ongoing services, service levels, renewal, change control, data protection, insurance and mutual indemnities. Use whichever fits the size and length of the relationship.",
    },
    {
      q: "What are service levels and do I need them?",
      a: "Service levels set measurable promises, such as support hours and how fast you respond to a request. They suit ongoing support, maintenance or managed services. The generated clause defines the response as acknowledging and starting work, not fixing the issue, so you can promise only what you can deliver.",
    },
    {
      q: "How does automatic renewal work?",
      a: "After the initial term, the agreement renews for the period you set unless either side gives notice of non-renewal before the end of the current period. You can add a capped price increase on renewal, notified at least 60 days ahead. Switch renewal off if you prefer the agreement to end unless renewed in writing.",
    },
    {
      q: "Who owns the work that the provider creates?",
      a: "You choose. With the client option, ownership of the deliverables passes to the client once the related fees are paid, while the provider keeps its tools and know-how and licenses them for use in the deliverables. With the provider option, the provider keeps ownership and licenses the deliverables to the client.",
    },
    {
      q: "Does the agreement cover personal data?",
      a: "If the provider handles personal data for the client, switch on the data protection clause. It requires processing on the client's instructions, security measures, help with individuals' requests, breach notice and deletion or return at the end. Where the law requires a separate data processing agreement, you still need to sign one.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The agreement is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  examples: [
    {
      title: "Fixed fee with advance",
      body: "A fixed fee of INR 2,00,000 with a 30% advance: INR 60,000 is due on signing and the INR 1,40,000 balance is due within 15 days after the Provider invoices it on completion.",
    },
  ],
  privacy: "local",
});
