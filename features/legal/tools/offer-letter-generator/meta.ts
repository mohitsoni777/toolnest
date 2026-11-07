import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-005",
  slug: "offer-letter-generator",
  studio: "legal",
  name: "Offer Letter Generator",
  title: "Offer Letter Generator – Free Job Offer Letter Template",
  description:
    "Write a professional job offer letter with role, salary, joining date, benefits, conditions and an acceptance slip. Download as Word or PDF. Free, no signup.",
  category: "HR Documents",
  priority: "P0",
  icon: "MailOpen",
  keywords: [
    "offer letter generator",
    "job offer letter template",
    "offer letter format india",
    "employment offer letter",
    "free offer letter",
    "offer letter sample",
    "appointment offer letter",
  ],
  intro:
    "An offer letter is the first written confirmation of a job: the role, the pay, the joining date and the conditions attached. This generator builds a clean, professional letter with a position summary, compensation, benefits and leave, the conditions of the offer, probation and notice, and an acceptance slip for the candidate to sign. Wording adapts to the governing law you pick, for example at-will employment and work-eligibility checks for the United States, or provident fund references for India.",
  howTo: [
    "Enter your company details and who signs the letter, then the candidate's name and the letter date.",
    "Fill in the role: job title, reporting line, employment type, joining date, work location, probation and notice period, and the date until which the offer is valid.",
    "Set the pay and any extras such as variable pay, a joining bonus, equity or relocation support, and list the benefits one per line.",
    "Choose the conditions of the offer, such as document verification, background and reference checks.",
    "Review the live preview, then download the letter as Word or PDF, copy it, or print it.",
  ],
  faq: [
    {
      q: "Is an offer letter legally binding?",
      a: "An accepted offer can create obligations for both sides, so state clearly what is promised and what the offer depends on. This template lists conditions, a validity date and, for US law, at-will wording. For important hires, have a lawyer review the template once.",
    },
    {
      q: "What should an offer letter include?",
      a: "At a minimum: the job title, the start date, pay and how it is paid, the place of work, any probation, the main conditions, how to accept, and who to contact. This generator also adds benefits, leave, notice, optional bonus or equity details and an acceptance block.",
    },
    {
      q: "What is the difference between an offer letter and an employment agreement?",
      a: "The offer letter states the headline terms and invites the candidate to join. The employment agreement is the detailed contract. Turn on “A detailed employment agreement will follow” to say that the agreement will govern if the two differ.",
    },
    {
      q: "Can I withdraw an offer after it is accepted?",
      a: "The letter makes the offer depend on conditions such as document verification and background checks, and says it may be withdrawn if they are not met. Withdrawing an offer for other reasons can carry legal risk, so get advice first.",
    },
    {
      q: "How is the salary shown?",
      a: "Annual and monthly pay are written in figures and in words, for example INR 12,00,000 (twelve lakh Indian rupees) per year, with Indian digit grouping for rupees. Hourly pay is shown in figures only.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The letter is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  privacy: "local",
});
