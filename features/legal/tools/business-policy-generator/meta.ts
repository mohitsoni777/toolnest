import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-017",
  slug: "business-policy-generator",
  studio: "legal",
  name: "Business Policy Generator",
  title: "Business Policy Generator – Remote Work, Security & More",
  description:
    "Generate company policies in minutes: remote work, information security, attendance and leave, and code of conduct. Customizable, with sign-off block. Free and private.",
  category: "Business Documents",
  priority: "P0",
  icon: "Library",
  keywords: [
    "business policy generator",
    "remote work policy template",
    "information security policy template",
    "attendance and leave policy",
    "code of conduct template",
    "company policy generator",
    "employee policy template",
    "hr policy templates india",
  ],
  intro:
    "Written policies tell staff what is expected, give managers something fair to apply, and show regulators and customers that the company is run with care. This generator produces four common company policies from your answers: a remote work policy, an information security policy, an attendance and leave policy, and a code of conduct. Each has a purpose, scope, the rules you choose, consequences, a review date and an optional acknowledgment signature block, with legal references that follow India, the United States, the United Kingdom or a general setting.",
  howTo: [
    "Choose the policy: remote work, security, attendance or conduct.",
    "Enter the company name, the policy owner, a contact email, the effective date and how often the policy is reviewed.",
    "Set the rules for that policy, such as core hours and equipment, password length and device controls, working hours and leave days, or the conduct sections you want.",
    "Choose whether it applies to employees only or also to contractors, and whether to add an acknowledgment block.",
    "Review the live preview, then download the policy as Word, PDF, HTML or Markdown, or print it for sign-off.",
  ],
  faq: [
    {
      q: "Which policies should a small company have first?",
      a: "Start with a code of conduct, an attendance and leave policy, and an information security policy, then add a remote work policy if people work away from the office. Together they cover behavior, working time, protecting data and distributed work, which are the areas where disputes and incidents most often arise.",
    },
    {
      q: "Are these policies part of the employment contract?",
      a: "Usually a policy sets expectations without becoming a contractual term, but that depends on how it is worded and where you are. The generated employment agreement template says that policies are not contractual unless stated. Keep the wording consistent across your agreements and policies, and get local advice if it matters.",
    },
    {
      q: "What does the India option add to the code of conduct?",
      a: "It adds a reference to the Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013 and its Internal Complaints Committee, which employers with ten or more employees must constitute, and to the Prevention of Corruption Act, 1988. The United States and United Kingdom options reference equal opportunity laws and the relevant anti-bribery acts.",
    },
    {
      q: "How strong should a password rule be?",
      a: "The generator lets you set the minimum length, 12 characters by default, and recommends a password manager, a unique password per account and multi-factor authentication. Longer passphrases are easier to remember and harder to guess than short complex ones. Choose a length you can enforce.",
    },
    {
      q: "How often should I review a policy?",
      a: "At least once a year, and whenever the law, your tools or your working model change. The generator prints the next review date from the effective date and the review period you choose, so the date is not forgotten.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The policy is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  privacy: "local",
});
