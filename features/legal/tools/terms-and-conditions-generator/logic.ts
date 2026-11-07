import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder, type ClauseItem } from "../../_shared/legal-p0-1/builder";
import { fill, longDate, money, plural, spell, trimStop } from "../../_shared/legal-p0-1/format";
import { disputeItems, resolveJurisdiction } from "../../_shared/legal-p0-1/jurisdiction";
import type { LawInput } from "../../_shared/legal-p0-1/types";

export type BusinessType = "informational" | "ecommerce" | "saas" | "app" | "digital" | "marketplace" | "services";
export type RefundMode = "separate" | "none" | "window";
export type LiabilityCap = "paid12" | "fixed" | "none";
export type FeatureKey = "accounts" | "userContent" | "payments" | "subscriptions" | "freeTrial" | "physicalGoods" | "digitalProducts" | "affiliate";

export const BUSINESS_TYPES: { value: BusinessType; label: string; describes: string }[] = [
  { value: "informational", label: "Blog or information website", describes: "our website, content and related services" },
  { value: "ecommerce", label: "Online store (physical products)", describes: "our online store, the products we sell and related services" },
  { value: "saas", label: "Software or SaaS platform", describes: "our software platform, applications and related services" },
  { value: "app", label: "Mobile or web app", describes: "our mobile and web application and related services" },
  { value: "digital", label: "Digital products or courses", describes: "our website, digital products, courses and related services" },
  { value: "marketplace", label: "Marketplace connecting buyers and sellers", describes: "our online marketplace, which connects buyers and sellers, and related services" },
  { value: "services", label: "Service business or agency", describes: "our website and the services we offer through it" },
];

/** Features a business type always has, so the form does not ask about them. */
export function impliedFeatures(type: BusinessType): FeatureKey[] {
  switch (type) {
    case "ecommerce":
      return ["payments", "physicalGoods"];
    case "saas":
      return ["accounts", "payments"];
    case "digital":
      return ["payments", "digitalProducts"];
    case "marketplace":
      return ["accounts", "userContent", "payments"];
    default:
      return [];
  }
}

export interface TermsInput extends LawInput {
  businessName: string;
  legalName: string;
  website: string;
  contactEmail: string;
  address: string;
  effectiveDate: string;
  businessType: BusinessType;
  accounts: boolean;
  userContent: boolean;
  payments: boolean;
  subscriptions: boolean;
  freeTrial: boolean;
  physicalGoods: boolean;
  digitalProducts: boolean;
  affiliate: boolean;
  thirdPartyLinks: boolean;
  /** 0 means no minimum age is stated. */
  minAge: 0 | 13 | 16 | 18;
  refundMode: RefundMode;
  refundDays: number;
  currency: string;
  liabilityCap: LiabilityCap;
  /** The fixed cap, or a minimum for the "paid in the last 12 months" cap. */
  liabilityAmount: number | null;
  indemnity: boolean;
  dmca: boolean;
  dmcaEmail: string;
  changeNoticeDays: number;
  grievanceOfficer: string;
}

export const DEFAULT_TERMS_INPUT: TermsInput = {
  businessName: "",
  legalName: "",
  website: "",
  contactEmail: "",
  address: "",
  effectiveDate: "",
  businessType: "informational",
  accounts: false,
  userContent: false,
  payments: false,
  subscriptions: false,
  freeTrial: false,
  physicalGoods: false,
  digitalProducts: false,
  affiliate: false,
  thirdPartyLinks: true,
  minAge: 18,
  refundMode: "separate",
  refundDays: 30,
  currency: "INR",
  liabilityCap: "paid12",
  liabilityAmount: null,
  indemnity: true,
  dmca: false,
  dmcaEmail: "",
  changeNoticeDays: 30,
  grievanceOfficer: "",
  jurisdiction: "india",
  customLaw: "",
  venue: "",
  disputes: "courts",
};

/** The features that are really on: the toggles plus whatever the business type always includes. */
export function effectiveFeatures(i: TermsInput): Record<FeatureKey, boolean> {
  const implied = new Set(impliedFeatures(i.businessType));
  const on = (k: FeatureKey, v: boolean) => implied.has(k) || v;
  const payments = on("payments", i.payments);
  return {
    accounts: on("accounts", i.accounts),
    userContent: on("userContent", i.userContent),
    payments,
    subscriptions: payments && on("subscriptions", i.subscriptions),
    freeTrial: payments && on("freeTrial", i.freeTrial),
    physicalGoods: on("physicalGoods", i.physicalGoods),
    digitalProducts: on("digitalProducts", i.digitalProducts),
    affiliate: on("affiliate", i.affiliate),
  };
}

export function buildTerms(i: TermsInput): { title: string; blocks: DocBlock[] } {
  const title = "Terms and Conditions";
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  const f = effectiveFeatures(i);
  const type = i.businessType;
  const brand = fill(i.businessName || i.legalName, "Business name");
  const legal = fill(i.legalName || i.businessName, "Legal business name");
  const site = fill(i.website, "Website address");
  const email = fill(i.contactEmail, "Contact email");
  const describes = BUSINESS_TYPES.find((t) => t.value === type)?.describes ?? "our website and related services";
  const sellsOnline = f.payments;
  const d = new DocBuilder();

  d.title(title);
  d.small(`Last updated: ${longDate(i.effectiveDate, "Effective date")}`);
  d.p(
    `Welcome to ${brand}. These Terms and Conditions (the “Terms”) are a legal agreement between you and ${legal} (“we”, “us” or “our”, and each of you and us a “Party”). They govern your access to and use of ${site} and ${describes} (together, the “Service”). By accessing or using the Service, you agree to these Terms. If you do not agree, please do not use the Service.`,
  );

  d.clause("Eligibility and Use of the Service", [
    i.minAge > 0
      ? `You must be at least ${i.minAge} years old, or the age of majority or digital consent where you live if that is higher, to use the Service. If you use the Service for an organization, you confirm that you have authority to bind it to these Terms.`
      : "If you use the Service for an organization, you confirm that you have authority to bind it to these Terms.",
    type === "saas"
      ? "Subject to these Terms and your plan, we give you a limited, non-exclusive, non-transferable, revocable right to access and use the Service for your internal business purposes."
      : "We give you a limited, non-exclusive, non-transferable, revocable right to access and use the Service for your personal, non-commercial use, unless we agree otherwise in writing.",
    "You must use the Service in line with these Terms and all laws that apply to you.",
  ]);

  d.clause("Changes to These Terms", [
    `We may update these Terms from time to time. We will post the updated Terms on the Service with a new “Last updated” date. If a change is material, we will give you at least ${spell(i.changeNoticeDays, "day")}' notice by email or by a prominent notice on the Service before it takes effect, unless the law or an urgent need requires a faster change.`,
    "By continuing to use the Service after a change takes effect, you accept the updated Terms. If you do not agree to them, you must stop using the Service.",
  ]);

  if (f.accounts) {
    d.clause("Your Account", [
      "To use some features you must create an account. You must give accurate and complete information and keep it up to date.",
      `You are responsible for keeping your password confidential and for everything that happens under your account. Tell us promptly at ${email} if you think your account has been used without your permission.`,
      "We may suspend or close an account that breaches these Terms, is used for fraud or abuse, or has been inactive for a long time.",
    ]);
  }

  if (type === "marketplace") {
    d.clause("Our Role as a Marketplace", [
      "We provide a platform that lets sellers list, and buyers purchase, goods or services. We are not a party to the contract between a buyer and a seller. We do not own, inspect or guarantee the listings, or the quality, safety or legality of what is offered.",
      "Sellers are independent and are solely responsible for their listings, prices, delivery, taxes and legal compliance. Buyers are responsible for reading listings carefully before they buy.",
      "If a buyer and a seller have a dispute, they should first try to resolve it directly. We may, but do not have to, help them.",
    ]);
  }

  if (type === "services") {
    d.clause("Our Services", [
      "Information on the Service about the services we offer is not an offer that you can accept. The scope, fees and timelines of any services we provide to you are set out in a separate quote, proposal or written agreement.",
      "If that document conflicts with these Terms, it applies to the services it covers.",
    ]);
  }

  if (type === "app") {
    d.clause("App License and Updates", [
      "We give you a limited, personal, non-transferable, revocable license to download and use the app on devices you own or control, under these Terms.",
      "We may release updates, and some updates may be needed for the app to keep working. We may change, suspend or stop features of the app, with notice where practical.",
      "If you downloaded the app from an app store such as the Apple App Store or Google Play, these Terms are between you and us, not the store. The store has no duty to provide support or maintenance for the app, and may enforce these Terms against you as a third-party beneficiary where its rules say so.",
    ]);
  }

  if (type === "saas") {
    d.clause("Service Availability and Your Data", [
      "We aim to keep the Service available, but we do not promise that it will be uninterrupted or error-free. We may carry out maintenance and may change, suspend or discontinue features, with notice where practical.",
      "You own the data and content you put into the Service (“Customer Data”). You give us the right to host and process it only to provide, secure and support the Service, as our Privacy Policy describes. You are responsible for the accuracy and legality of Customer Data and for having the right to use it.",
      "You can export or delete your Customer Data as the Service allows. After your account ends, we will delete or anonymize it within a reasonable time, except where the law requires us to keep it.",
    ]);
  }

  // Prohibited conduct
  const banned: string[] = [
    "break any law or regulation, or infringe the rights of others;",
    "upload or send viruses, malware or other harmful code;",
    "try to access accounts, systems or areas of the Service that you are not allowed to use, or probe, scan or test the security of the Service;",
    "interfere with or disrupt the Service or its servers and networks, including by overloading them;",
    "use bots, scrapers or other automated means to access or copy the Service or its content without our written permission;",
    "copy, modify, distribute, sell, rent or create derivative works from the Service or its content, except as these Terms allow;",
    "use the Service to send spam, or to harass, threaten, defame or discriminate against anyone;",
  ];
  if (type === "saas" || type === "app" || f.digitalProducts) banned.push("reverse engineer, decompile or try to extract the source code of the Service, except where the law allows it;");
  if (type === "saas") banned.push("use the Service to build a competing product, or to benchmark it for a competitor;");
  if (f.accounts) banned.push("share your login, resell access to the Service, or impersonate any person or misstate your affiliation;");
  if (f.userContent) banned.push("post content that is unlawful, obscene, hateful, misleading or that infringes someone else's rights;");
  if (type === "marketplace") banned.push("list counterfeit, stolen or prohibited items, or manipulate reviews and ratings;");
  if (f.payments) banned.push("use a payment method you are not entitled to use, or abuse refunds, promotions or chargebacks;");
  banned[banned.length - 1] = banned[banned.length - 1].replace(/;$/, ".");
  d.clause("Prohibited Conduct", ["You agree not to:", { bullets: banned }, "We may investigate breaches of this clause and take action, including removing content, suspending access and reporting unlawful activity to the authorities."]);

  if (f.userContent) {
    d.clause("User Content", [
      "You keep ownership of the content you submit to the Service, such as text, images, listings, reviews and comments (“User Content”).",
      "You give us a worldwide, non-exclusive, royalty-free, sublicensable license to host, store, reproduce, adapt, display and distribute your User Content only as needed to operate, promote and improve the Service. This license ends when you delete the User Content or your account, except where the content was shared with others who have not deleted it, or we must keep copies by law or in routine backups.",
      "You confirm that you own or have the rights to submit your User Content and that it does not breach these Terms or anyone's rights. Reviews and ratings must reflect your honest, first-hand experience.",
      "We do not endorse User Content and are not responsible for it. We may remove or restrict User Content that breaches these Terms or the law.",
    ]);
  }

  if (sellsOnline) {
    d.clause("Orders, Pricing and Payment", [
      "Descriptions, prices and availability shown on the Service may change without notice. We try to be accurate, but errors can happen. If an item is mispriced or unavailable, we may cancel your order and refund any amount you paid.",
      "Placing an order is an offer to buy. We accept it when we confirm it or give you access to what you bought. We may refuse or cancel an order, for example because of suspected fraud, unavailability, a pricing error or a legal restriction.",
      "Prices and any applicable taxes, such as GST, VAT or sales tax, are shown at checkout before you pay.",
      "We use third-party payment providers to process payments, and their terms and privacy policies apply to that processing. We are not responsible for their errors. If a payment is declined or reversed, we may suspend your access or cancel the order.",
    ]);
  }

  if (f.subscriptions || f.freeTrial) {
    const items: ClauseItem[] = [];
    if (f.subscriptions) {
      items.push(
        "Some of our products are offered as a subscription. By subscribing, you authorize us to charge your payment method automatically at the start of each billing period, as shown when you sign up, until you cancel. The subscription renews for the same period unless you cancel before the renewal date.",
        "You can cancel at any time in your account settings or by emailing us. Cancellation takes effect at the end of the current billing period, and you keep access until then.",
        `We may change subscription prices with at least ${spell(i.changeNoticeDays, "day")}' notice, and the new price applies from your next renewal. Where the law requires it, we will remind you before a renewal.`,
      );
    }
    if (f.freeTrial) {
      items.push(
        f.subscriptions
          ? "If we offer a free trial, you may use the Service during the trial without charge. Unless you cancel before the trial ends, it converts to a paid subscription and we will charge your payment method at the then-current price."
          : "If we offer a free trial, you may use the Service during the trial without charge. When the trial ends, access stops unless you buy a plan.",
        "Free trials are limited to one per person or organization, and we may end a trial that we reasonably believe is being abused.",
      );
    }
    d.clause(f.subscriptions ? "Subscriptions and Free Trials" : "Free Trials", items);
  }

  if (f.physicalGoods) {
    d.clause("Shipping and Delivery", [
      "We ship to the places shown at checkout. Delivery dates are estimates and are not guaranteed. You must give a complete and correct delivery address.",
      "Risk of loss or damage passes to you when the goods are delivered to you or to your carrier. If your order arrives damaged or is lost, contact us promptly so we can help.",
    ]);
  }

  if (f.digitalProducts) {
    d.clause("Digital Products", [
      "When you buy a digital product, course or download, we give you a personal, non-exclusive, non-transferable, revocable license to access and use it for your own use.",
      "You may not copy, share, resell, publicly display or distribute it. Access may depend on your device, internet connection and software, and we may update, replace or remove content.",
    ]);
  }

  if (sellsOnline) {
    const refund: string =
      i.refundMode === "none"
        ? "All sales are final and we do not offer refunds or exchanges, except where the law requires them or where we say otherwise in writing. This does not affect your statutory rights as a consumer."
        : i.refundMode === "window"
          ? `You may ask for a refund within ${plural(i.refundDays, "day")} of purchase by contacting us at ${email}. We will refund eligible requests to your original payment method. Requests made later, or for items that have been used, accessed, downloaded or personalized, may be declined unless the law requires otherwise.`
          : "Refunds, returns and cancellations are governed by our Refund Policy, which forms part of these Terms.";
    d.clause("Refunds and Returns", [refund]);
  }

  if (i.thirdPartyLinks || f.affiliate) {
    d.clause("Third-Party Links and Services", [
      i.thirdPartyLinks && "The Service may link to websites, products or services run by others. We do not control them and are not responsible for their content, policies or practices. A link is not an endorsement, and you use third-party sites at your own risk and under their terms.",
      f.affiliate && "Some links on the Service may be affiliate links. If you click one and buy something, we may earn a commission at no extra cost to you.",
    ]);
  }

  d.clause("Intellectual Property", [
    `The Service, including its text, graphics, logos, images, software and design, is owned by us or our licensors and is protected by copyright, trademark and other laws. Except for the limited rights given in these Terms, we give you no rights in the Service. “${brand}” and our logos are our trademarks, and you may not use them without our written permission.`,
    "If you send us feedback or suggestions, you allow us to use them without restriction or payment.",
  ]);

  if (i.dmca) {
    d.clause("Copyright Complaints", [
      `If you believe content on the Service infringes your copyright, send a notice to our designated agent at ${fill(i.dmcaEmail || i.contactEmail, "Copyright agent email")} that includes:`,
      {
        bullets: [
          "your physical or electronic signature;",
          "identification of the copyrighted work you say has been infringed;",
          "identification of the material you say is infringing and where to find it on the Service;",
          "your name, address, telephone number and email address;",
          "a statement that you have a good-faith belief that the use is not authorized by the copyright owner, its agent or the law; and",
          "a statement, under penalty of perjury, that the information in your notice is accurate and that you are the copyright owner or authorized to act for the owner.",
        ],
      },
      "We may remove the material and will end the accounts of repeat infringers in appropriate circumstances.",
    ]);
  }

  d.clause("Privacy", ["Our Privacy Policy explains how we collect, use and share personal information when you use the Service. By using the Service, you confirm that you have read it."]);

  const disclaimers: ClauseItem[] = [
    "The Service is provided on an “as is” and “as available” basis. To the fullest extent the law allows, we disclaim all warranties, express or implied, including implied warranties of merchantability, fitness for a particular purpose, title and non-infringement.",
    "We do not promise that the Service will be uninterrupted, secure or free of errors or harmful components, or that its content is accurate, complete or current.",
    (type === "informational" || type === "digital") &&
      "Content on the Service is for general information only. It is not legal, medical, financial or other professional advice, and you should get advice from a qualified professional before you act on it.",
    "Some places do not allow certain warranties to be excluded. In those places, the exclusions apply only as far as the law permits.",
  ];
  d.clause("Disclaimers", disclaimers);

  const cap: ClauseItem =
    i.liabilityCap === "none"
      ? false
      : i.liabilityCap === "fixed"
        ? `To the fullest extent the law allows, our total liability to you for all claims arising out of or related to the Service or these Terms is limited to ${money(i.liabilityAmount, i.currency, "Liability amount")}.`
        : `To the fullest extent the law allows, our total liability to you for all claims arising out of or related to the Service or these Terms is limited to the amount you paid us for the Service in the twelve (12) months before the event that gave rise to the claim${i.liabilityAmount ? `, or ${money(i.liabilityAmount, i.currency)} if that is more` : ""}.`;
  d.clause("Limitation of Liability", [
    "To the fullest extent the law allows, we and our directors, employees, partners, suppliers and licensors will not be liable for any indirect, incidental, special, consequential, exemplary or punitive damages, or for any loss of profits, revenue, data, goodwill or business opportunity, arising out of or related to your use of, or inability to use, the Service, even if we were told such loss was possible.",
    cap,
    "Nothing in these Terms excludes or limits liability that cannot be excluded or limited by law, including liability for fraud, for death or personal injury caused by our negligence, or any statutory rights you have as a consumer.",
  ]);

  if (i.indemnity) {
    d.clause("Indemnification", [
      "You agree to defend, indemnify and hold us harmless from claims, losses, liabilities and expenses, including reasonable legal fees, that arise out of your breach of these Terms, your User Content, or your violation of any law or third party's rights.",
      "This clause does not apply to you to the extent the law does not allow it, including where you are a consumer.",
    ]);
  }

  d.clause("Suspension and Termination", [
    "We may suspend or end your access to the Service at any time if we reasonably believe you have breached these Terms or the law, or to protect the Service or other users. Where we can, we will tell you why.",
    f.accounts ? "You may stop using the Service at any time, and may close your account through your account settings or by contacting us." : "You may stop using the Service at any time.",
    "When your access ends, your right to use the Service ends immediately. Clauses that by their nature should continue, including those on intellectual property, disclaimers, liability, indemnification and governing law, continue after that.",
  ]);

  d.clause("Governing Law and Disputes", [
    ...disputeItems({ method: i.disputes, jur, venue: i.venue }),
    "If you are a consumer, you may also have rights under the mandatory consumer laws of the country where you live, which these Terms do not remove.",
  ]);

  d.clause("General", [
    "These Terms, together with our Privacy Policy and any policies they refer to, are the entire agreement between you and us about the Service and replace all earlier understandings about it.",
    "If any part of these Terms is found to be unenforceable, the rest stays in effect. Our failure to enforce a right is not a waiver of it.",
    "You may not assign these Terms without our written consent. We may assign them as part of a merger, acquisition or sale of assets.",
    "We may give you notices by email or through the Service. Nothing in these Terms makes you our partner, agent or employee.",
  ]);

  if (jur.region === "india" && (sellsOnline || f.userContent || type === "marketplace")) {
    d.clause("Grievance Officer", [
      `In line with the Information Technology Act, 2000 and the rules made under it, and the Consumer Protection (E-Commerce) Rules, 2020 where they apply, our Grievance Officer is ${fill(i.grievanceOfficer, "Grievance Officer name")}, who can be reached at ${email}. We will acknowledge and handle complaints within the time the law requires.`,
    ]);
  }

  d.clause("Contact Us", [`If you have questions about these Terms, contact us at ${email}${i.address.trim() ? `, or write to ${legal}, ${trimStop(i.address)}` : ""}.`]);
  return { title, blocks: d.blocks };
}
