import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-019",
  slug: "legal-document-organizer",
  studio: "legal",
  name: "Legal Document Organizer",
  title: "Legal Document Organizer – Contract & Document Register",
  description:
    "Keep a register of your contracts, policies and legal papers with categories, tags, status, renewal dates and notes. Get renewal reminders and export to CSV. Free.",
  category: "Document Management",
  priority: "P0",
  icon: "FolderArchive",
  keywords: [
    "legal document organizer",
    "contract register template",
    "contract management spreadsheet",
    "legal document tracker",
    "contract renewal tracker",
    "legal file organizer",
    "document register",
  ],
  intro:
    "Legal documents matter most when you cannot find them or miss a renewal. This organizer is a register for the contracts, agreements, policies, registrations and insurance papers of your business. For each document you record its category, the party it is with, tags, status, the date it was signed, its renewal or expiry date, where the original is kept and notes. It counts documents by category, status and tag, flags renewals that are overdue or due within 60 days, and exports the register to CSV.",
  howTo: [
    "Review the starter rows, which list common documents to collect, then edit or delete them and add your own with Add document.",
    "For each document choose a category and status, add the party, comma-separated tags and where the original is kept.",
    "Enter the signed date and the renewal or expiry date so the Days left column and the Needs attention list can warn you.",
    "Check the totals, the category and status charts and the tag list to see what is missing or open.",
    "Download the register as CSV, import a CSV, or print it. Everything is saved automatically in this browser.",
  ],
  faq: [
    {
      q: "Does the organizer store my documents?",
      a: "No. It stores only the details you type in the register, such as names, dates, tags and notes, in your browser. The documents themselves stay wherever you keep them, so the Where kept column should say which folder, drawer or link holds each original.",
    },
    {
      q: "How are renewal reminders worked out?",
      a: "Each row's renewal or expiry date is compared with today's date in your browser. A document is flagged when the date has passed or falls within the next 60 days, and the Days left column shows how many days remain or how many it is overdue. Archived documents are ignored.",
    },
    {
      q: "How do tags differ from categories?",
      a: "A category is one fixed group, such as Contract, Policy or Insurance. Tags are free labels you can combine, such as renewal, hr or website, so one document can belong to several groups. The Tags panel counts how many documents carry each tag.",
    },
    {
      q: "Can I move my register to another device or back it up?",
      a: "Yes. Use the CSV button to download the register and the Import CSV button to load it again, including on another device. The import matches columns by their header names, so keep the headers when you edit the file in a spreadsheet.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The register is saved only in your browser on this device and is never uploaded. Clearing your browser data removes it, so export a CSV backup from time to time.",
    },
  ],
  privacy: "local",
});
