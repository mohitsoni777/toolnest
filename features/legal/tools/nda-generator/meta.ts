import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-002",
  slug: "nda-generator",
  studio: "legal",
  name: "NDA Generator",
  title: "NDA Generator – Free Mutual & One-Way Non-Disclosure Agreement",
  description:
    "Create a mutual or one-way non-disclosure agreement in minutes. Fill in the parties and terms, then download it as Word or PDF. Free, private, no signup.",
  category: "Legal Documents",
  priority: "P0",
  icon: "FileLock2",
  keywords: ["nda generator", "non disclosure agreement template", "mutual nda", "confidentiality agreement", "free nda template", "nda format india"],
  intro:
    "A non-disclosure agreement (NDA) protects confidential information you share with a partner, contractor, investor or employee. This generator builds a clear, professionally structured NDA with the standard clauses — definition of confidential information, exclusions, obligations, term, return of materials, remedies and governing law — from the details you enter.",
  howTo: [
    "Choose a mutual NDA (both sides share information) or a one-way NDA.",
    "Enter both parties' names and addresses and the purpose of sharing.",
    "Set the agreement term, how long confidentiality lasts, and the governing law.",
    "Review the live preview, then download it as a Word document or PDF, or print it.",
  ],
  faq: [
    {
      q: "Should I use a mutual or a one-way NDA?",
      a: "Use a mutual NDA when both parties will share confidential information, such as in partnership talks. Use a one-way NDA when only you are disclosing, for example to a freelancer or contractor.",
    },
    {
      q: "Is this NDA legally binding?",
      a: "An NDA signed by both parties is generally enforceable, but requirements differ by country and state. This template is a starting point, not legal advice; have a lawyer review it for important deals.",
    },
    {
      q: "How long should confidentiality last?",
      a: "Two to five years after the agreement ends is common for business information. Trade secrets are protected for as long as they stay secret, which this template already covers.",
    },
    {
      q: "Is my information stored anywhere?",
      a: "No. The document is built in your browser. Your answers are saved only on this device so you can return and edit them.",
    },
  ],
  privacy: "local",
});
