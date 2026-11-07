import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-009",
  slug: "privacy-policy-generator",
  studio: "legal",
  name: "Privacy Policy Generator",
  title: "Privacy Policy Generator – GDPR, CCPA & India DPDP",
  description:
    "Generate a privacy policy for your website or app covering data collection, use, security and user rights, with optional GDPR, CCPA/CPRA and India DPDP sections. Free.",
  category: "Website Legal",
  priority: "P0",
  icon: "ShieldCheck",
  keywords: [
    "privacy policy generator",
    "free privacy policy generator",
    "gdpr privacy policy template",
    "ccpa privacy policy",
    "dpdp act privacy policy",
    "website privacy policy",
    "app privacy policy generator",
    "privacy policy template india",
  ],
  intro:
    "A privacy policy tells people what personal data your website or app collects, why, who sees it, how long you keep it, how you protect it and what rights they have. This generator builds a plain-language policy from your answers: pick your business type, the data you collect, your use of cookies, analytics, advertising and payment providers, how you treat children's data and which security measures you really use. Optional sections cover the GDPR and UK GDPR, the California CCPA/CPRA and India's Digital Personal Data Protection Act.",
  howTo: [
    "Enter your business name, website, privacy contact email and effective date, and choose your type of business.",
    "Switch on the personal data you collect, such as contact details, accounts, payments, location, user content and marketing preferences.",
    "Set your use of cookies, analytics, advertising and payment providers, say who the service is for, and switch on only the security measures you really use.",
    "Turn on the privacy laws that apply to your users: GDPR and UK GDPR, CCPA and CPRA, and India's DPDP Act, and add the contact details they require.",
    "Review the live preview, then download the policy as Word, PDF, HTML or Markdown, or copy it into your site.",
  ],
  faq: [
    {
      q: "Do I need a privacy policy?",
      a: "Almost certainly yes if you collect any personal information, including through a contact form, analytics or cookies. Many laws require one, including the GDPR, California's online privacy law and India's data protection rules, and app stores, payment providers and advertising platforms usually ask for it too.",
    },
    {
      q: "Does the policy have to match what I actually do?",
      a: "Yes. A privacy policy is a statement to your users and regulators, so it must describe your real practices. That is why the generator only lists data you switch on and only the security measures you select. Review every section and change it if your practice differs.",
    },
    {
      q: "What do the GDPR, CCPA and DPDP options add?",
      a: "The GDPR option adds legal bases, rights for people in the EEA and UK, transfer safeguards and the right to complain to a regulator. The CCPA option adds the California categories of data, the rights to know, delete, correct and opt out, and response times. The DPDP option adds consent withdrawal, Data Principal rights and a Grievance Officer for India.",
    },
    {
      q: "Is the DPDP Act already in force?",
      a: "India's Digital Personal Data Protection Act, 2023 is being brought into force in phases through its rules, so some obligations apply later than others. The generated section says you process data in line with the Act as it applies from time to time. Check the current commencement status with your adviser.",
    },
    {
      q: "Can I use this if my service is aimed at children?",
      a: "You can choose a children's option, which describes verifiable parental consent and no behavioral advertising, and the generator will not allow advertising together with it. Services for children carry strict rules, such as COPPA in the United States and parental consent for under-18s in India, so get legal advice first.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The policy is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  privacy: "local",
});
