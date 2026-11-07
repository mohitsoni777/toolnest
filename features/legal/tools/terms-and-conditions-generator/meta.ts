import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-008",
  slug: "terms-and-conditions-generator",
  studio: "legal",
  name: "Terms & Conditions Generator",
  title: "Terms & Conditions Generator – Free Website T&C Template",
  description:
    "Generate website terms and conditions tailored to your business type and features: accounts, payments, subscriptions, user content and liability limits. Free, no signup.",
  category: "Website Legal",
  priority: "P0",
  icon: "ScrollText",
  keywords: [
    "terms and conditions generator",
    "terms of service template",
    "website terms and conditions",
    "free terms and conditions generator",
    "ecommerce terms and conditions",
    "saas terms of service",
    "terms of use generator",
    "terms and conditions template india",
  ],
  intro:
    "Terms and conditions set the rules for using your website, app or online store: who may use it, what is not allowed, what you own, what you promise and what you are not responsible for. This generator builds a complete numbered set of terms that fits your business. Pick a type such as an online store, SaaS platform, app, marketplace, digital product or blog, switch on the features you offer, and it adds the matching sections for accounts, user content, orders, subscriptions, shipping, refunds, copyright complaints, disclaimers and limits on liability.",
  howTo: [
    "Enter your business name, the website or app address, a contact email and the effective date.",
    "Choose the kind of business, then switch on the features you offer, such as accounts, user content, payments, subscriptions, free trials, shipping or digital downloads.",
    "Set the minimum age, how refunds work, and how your liability is limited.",
    "Pick the governing law and how disputes are resolved. Indian sites can add a Grievance Officer.",
    "Review the live preview, then download the terms as Word, PDF, HTML or Markdown, or copy them to paste into your site.",
  ],
  faq: [
    {
      q: "Do I need terms and conditions on my website?",
      a: "Many places do not require them for every site, but they are strongly advisable. Terms set the rules of use, protect your content, limit your liability and explain payments and refunds. Online stores and platforms often must also publish specific information, so check the rules where you operate.",
    },
    {
      q: "How does the generator tailor the terms to my business?",
      a: "The business type adds sections that fit it, such as shipping for stores, seller and buyer roles for marketplaces, service availability and data ownership for SaaS, and app license and app-store terms for apps. The feature toggles add accounts, user content, payments, subscriptions, free trials, digital products, affiliate links and copyright complaints.",
    },
    {
      q: "What is the difference between terms and conditions and a privacy policy?",
      a: "Terms and conditions are the rules for using the service. A privacy policy explains what personal data you collect and how you use it, and many laws require it separately. These terms refer to your Privacy Policy, so create one too with the Privacy Policy Generator.",
    },
    {
      q: "Can I limit my liability to users?",
      a: "Only as far as the law allows. You can exclude indirect loss and cap your liability, for example at the amount the user paid in the last 12 months. You cannot exclude liability for fraud or for death or personal injury caused by negligence, or remove statutory consumer rights, and the generated clause says so.",
    },
    {
      q: "Should I choose binding arbitration?",
      a: "It is optional. Binding arbitration with consumers is restricted or treated as an unfair term in some places, including the European Union, so courts or mediation first is the safer choice for consumer-facing sites. Arbitration is more common between businesses.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The terms are built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  privacy: "local",
});
