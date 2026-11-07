import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-003",
  slug: "freelance-agreement-builder",
  studio: "legal",
  name: "Freelance Agreement Builder",
  title: "Freelance Agreement Builder – Free Freelancer Contract Template",
  description:
    "Build a freelance agreement with scope, deliverables, timeline, payment terms, IP ownership and termination. Choose fixed, hourly, milestone or retainer pay. Free.",
  category: "Business Contracts",
  priority: "P0",
  icon: "Handshake",
  keywords: [
    "freelance agreement",
    "freelance contract template",
    "freelancer agreement builder",
    "independent contractor agreement",
    "freelance contract india",
    "freelance project agreement",
    "freelance payment terms",
  ],
  intro:
    "A freelance agreement protects both the client and the freelancer by putting the scope, deliverables, schedule, payment terms and ownership of the finished work in writing before the project starts. This builder produces a complete numbered agreement from your answers: fixed-fee, hourly, milestone or monthly-retainer payment, revision rounds, deposit, late-payment interest, intellectual property assignment or license, confidentiality, termination and governing law.",
  howTo: [
    "Enter the client and the freelancer, and the date of the agreement.",
    "Describe the scope of work, list the deliverables one per line, and set the start and delivery dates. Add milestones if you want a staged schedule.",
    "Pick how the freelancer is paid: fixed fee with a deposit, hourly, milestones or a monthly retainer, then set the payment terms.",
    "Choose who owns the finished work and switch the protections (confidentiality, indemnity, liability cap, cancellation fee) on or off.",
    "Check the live preview, then download the agreement as Word or PDF, copy it, or print it for signing.",
  ],
  faq: [
    {
      q: "Who owns the work the freelancer creates?",
      a: "That is set by the agreement, not by who paid. This builder offers three options: ownership passes to the client once it has paid in full, the freelancer keeps ownership and grants the client an exclusive license, or the freelancer keeps ownership and grants a non-exclusive license. In every case the freelancer keeps its own pre-existing tools and templates.",
    },
    {
      q: "How do milestone payments work?",
      a: "Add one milestone per line as Description | Due date | Amount. The agreement lists each milestone with its due date and fee, adds the amounts to give the total fee, and has the freelancer invoice each milestone when it delivers that part of the work.",
    },
    {
      q: "What is the cancellation fee for?",
      a: "If the client cancels a fixed-fee or milestone project for convenience, the freelancer has already reserved time for it. The cancellation fee is a percentage of the unpaid fee, in addition to payment for the work done so far. You can switch it off or change the percentage.",
    },
    {
      q: "Does the agreement cover taxes such as GST or TDS?",
      a: "Yes. The fees are stated exclusive of indirect tax, and the wording follows your governing law: GST and tax deducted at source for India, sales and use tax for the United States, VAT for the United Kingdom, and general wording elsewhere. Check your own tax obligations with an accountant.",
    },
    {
      q: "Is the freelancer an employee under this agreement?",
      a: "No. The agreement states that the freelancer is an independent contractor who controls how and when the work is done and handles their own taxes and insurance. Courts and tax authorities look at how the relationship works in practice, so it should also be run that way.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The agreement is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  examples: [
    {
      title: "Fixed fee with deposit",
      body: "A INR 80,000 brand-identity project with a 50% deposit: INR 40,000 is due on signing and the INR 40,000 balance is due within 14 days after final delivery, with two rounds of revisions included.",
    },
  ],
  privacy: "local",
});
