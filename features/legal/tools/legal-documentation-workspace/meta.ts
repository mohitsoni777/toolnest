import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-020",
  slug: "legal-documentation-workspace",
  studio: "legal",
  name: "Legal Documentation Workspace",
  title: "Legal Documentation Workspace – Contracts, Policies & Checklists",
  description:
    "One private workspace for contracts, policies, agreements and checklists: start from 20 templates, track review dates, export Word, PDF or ZIP, and work offline. Free.",
  category: "Workspace",
  priority: "P0",
  icon: "LayoutDashboard",
  keywords: [
    "legal documentation workspace",
    "contract management software free",
    "legal document management",
    "policy management tool",
    "contract and policy templates",
    "legal checklist tool",
    "document register",
    "small business legal workspace",
  ],
  intro:
    "This workspace brings a small business's legal paperwork into one place. Create contracts, policies and agreements from 20 ready-made templates that are filled in with your company profile, edit them in the browser, fill any remaining blanks, track their status and review or renewal dates, and export each one as Word, PDF, Markdown, text or print. Work through built-in checklists for contract review, signing, policy rollout, records and business compliance, and back up everything as a file. All of it is stored in your browser, with nothing uploaded.",
  howTo: [
    "Open the Overview tab and fill in your company profile: name, address, contact email, governing law, city and currency. Templates use it.",
    "Open Contracts, Policies or Agreements, choose a template and create a document, or start blank. Fill in the blanks shown in square brackets, and edit the text.",
    "Set each document's status, party, tags and its review, renewal or expiry date. The Overview shows what needs attention and your totals.",
    "Use the Checklists tab to work through contract review, signing and filing, policy rollout, records and business compliance tasks, and add your own.",
    "Export documents as Word, PDF, Markdown, text or print, and use Backup and export to save the workspace as JSON, a CSV register or a ZIP, or restore it later.",
  ],
  faq: [
    {
      q: "Where is my data stored? Is it private?",
      a: "Everything is stored in your browser on this device, using local storage. Nothing is uploaded, and there is no account. That also means your data is not shared between devices or browsers, and clearing site data removes it, so use the JSON backup to move or protect it.",
    },
    {
      q: "Does it work offline?",
      a: "Once the page has loaded, you can create, edit and export documents without a connection, because all of it runs in your browser. The PDF engine loads the first time you export a PDF, so click PDF once while you are online. Word, Markdown, text, print and backups need no connection.",
    },
    {
      q: "What are the templates based on?",
      a: "They are the same builders as the dedicated generators in this studio, filled with your company profile and sensible defaults: service, freelance, sale and employment contracts, an offer letter, remote work, security, attendance, conduct, privacy, terms, refund and disclaimer policies, and collaboration, referral, reseller, supply, MoU and partnership agreements. For every option on a document, use its dedicated generator.",
    },
    {
      q: "How do the blanks work?",
      a: "Details the template cannot know, such as the other party's name, appear in square brackets. The editor lists the blanks and lets you type a value for any of them. Every matching blank is replaced at once, and anything you leave empty stays as a blank to complete later.",
    },
    {
      q: "How much can I store?",
      a: "Browsers typically allow about 5 MB of local storage per site. A full contract is roughly 15 to 30 KB of text, so hundreds of documents fit. The Backup tab shows how much space your workspace uses, and you can export it as JSON, a CSV register or a ZIP of Markdown files at any time.",
    },
    {
      q: "Are the documents legal advice?",
      a: "No. The templates and checklists are general information. Laws differ by country and state, and your situation may need changes. Have a qualified lawyer review important documents before you sign or publish them.",
    },
  ],
  privacy: "local",
});
