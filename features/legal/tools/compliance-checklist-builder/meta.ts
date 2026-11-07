import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-018",
  slug: "compliance-checklist-builder",
  studio: "legal",
  name: "Compliance Checklist Builder",
  title: "Compliance Checklist Builder – Business, HR, Data & Security",
  description:
    "Build a compliance checklist for your business covering registration, tax, HR, data protection and security, tailored to India, the US, UK or EU. Tick off tasks. Free.",
  category: "Compliance Tools",
  priority: "P0",
  icon: "ListChecks",
  keywords: [
    "compliance checklist",
    "business compliance checklist",
    "startup compliance checklist india",
    "hr compliance checklist",
    "data protection checklist",
    "security compliance checklist",
    "gdpr checklist",
    "small business legal checklist",
  ],
  intro:
    "Compliance is easier when it is a list you can work through. This builder creates a checklist for your own business from four categories: Business (registration, tax, contracts, insurance, online selling), HR (hiring, pay, leave, workplace conduct, contractors, remote teams), Data (privacy foundations, individual rights, breaches, cookies and marketing, children and vendors) and Security (accounts, devices, backups, payments and software). Choose your country, business structure and what applies to you, and tick tasks off as you finish them.",
  howTo: [
    "Choose your country or region and your business structure.",
    "Switch on the categories you want: Business, HR, Data and Security.",
    "Switch on what applies to you, such as employees, contractors, a remote team, a website, personal data, online sales, card payments, children or software development.",
    "Work through the checklist, ticking off each task, and add your own items under any group.",
    "Copy or print the checklist to share it with your team, lawyer or accountant. Your ticks are saved on this device.",
  ],
  faq: [
    {
      q: "Is this checklist a complete list of everything I must do?",
      a: "No. It is a practical starting list of common obligations for the country and business traits you choose. Requirements depend on your sector, size, state or province and change over time, so confirm each task with the official source or a qualified adviser and add items of your own.",
    },
    {
      q: "Why does the checklist change when I switch a setting?",
      a: "Each task is tied to the situation it applies to. For example, the HR groups appear only if you have employees or contractors, the card-payment group only if you accept cards, and the children's data group only if children may use your service. Items keep their ticks when the list changes.",
    },
    {
      q: "Which countries does it cover?",
      a: "India, the United States, the United Kingdom and the European Union have specific tasks, such as GST and POSH in India, EIN and Form I-9 in the US, HMRC and ICO duties in the UK, and GDPR tasks in the EU. Other countries get a general checklist that you can extend.",
    },
    {
      q: "Does it include the rules for personal data?",
      a: "Yes, in the Data category: mapping personal data, a privacy policy, consent, handling requests from individuals, a breach response plan, cookies and marketing rules, children's data and vendor agreements. The tasks follow laws such as the GDPR, India's DPDP Act and California's CPRA.",
    },
    {
      q: "Is my progress saved or shared?",
      a: "Your settings, ticks and custom items are stored only in your browser on this device. Nothing is uploaded. Clearing your browser data removes them, so copy or print the list if you need a record.",
    },
  ],
  privacy: "local",
});
