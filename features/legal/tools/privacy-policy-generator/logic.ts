import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder, type ClauseItem } from "../../_shared/legal-p0-1/builder";
import { fill, joinList, longDate, trimStop } from "../../_shared/legal-p0-1/format";

export type PrivacyBusinessType = "informational" | "ecommerce" | "saas" | "app" | "digital" | "marketplace" | "services";
export type DataKey = "contact" | "account" | "payment" | "location" | "device" | "usage" | "userContent" | "support" | "marketing" | "social";
export type ChildrenPolicy = "under18" | "under16" | "under13" | "directed";

export const PRIVACY_BUSINESS_TYPES: { value: PrivacyBusinessType; label: string; describes: string }[] = [
  { value: "informational", label: "Blog or information website", describes: "our website, content and related services" },
  { value: "ecommerce", label: "Online store", describes: "our online store and related services" },
  { value: "saas", label: "Software or SaaS platform", describes: "our software platform, applications and related services" },
  { value: "app", label: "Mobile or web app", describes: "our mobile and web application and related services" },
  { value: "digital", label: "Digital products or courses", describes: "our website, digital products, courses and related services" },
  { value: "marketplace", label: "Marketplace", describes: "our online marketplace and related services" },
  { value: "services", label: "Service business or agency", describes: "our website and the services we offer through it" },
];

/** Data a business type always collects, so the form does not ask about it. */
export function impliedData(type: PrivacyBusinessType): DataKey[] {
  switch (type) {
    case "ecommerce":
      return ["contact", "payment", "device"];
    case "saas":
      return ["contact", "account", "device", "usage"];
    case "app":
      return ["device", "usage"];
    case "digital":
      return ["contact", "account", "payment", "device"];
    case "marketplace":
      return ["contact", "account", "payment", "device", "userContent"];
    case "services":
      return ["contact", "device"];
    default:
      return ["device"];
  }
}

export interface PrivacyInput {
  businessName: string;
  legalName: string;
  website: string;
  contactEmail: string;
  address: string;
  effectiveDate: string;
  businessType: PrivacyBusinessType;
  /** Data categories switched on in the form (the type's implied categories are added automatically). */
  data: DataKey[];
  cookies: boolean;
  analytics: boolean;
  analyticsProvider: string;
  advertising: boolean;
  paymentProviders: string;
  international: boolean;
  children: ChildrenPolicy;
  retention: string;
  secTls: boolean;
  secEncrypt: boolean;
  secAccess: boolean;
  secBackups: boolean;
  gdpr: boolean;
  ccpa: boolean;
  dpdp: boolean;
  dpoEmail: string;
  grievanceOfficer: string;
}

export const DEFAULT_PRIVACY_INPUT: PrivacyInput = {
  businessName: "",
  legalName: "",
  website: "",
  contactEmail: "",
  address: "",
  effectiveDate: "",
  businessType: "informational",
  data: [],
  cookies: true,
  analytics: true,
  analyticsProvider: "",
  advertising: false,
  paymentProviders: "",
  international: false,
  children: "under18",
  retention: "",
  secTls: true,
  secEncrypt: false,
  secAccess: true,
  secBackups: false,
  gdpr: true,
  ccpa: false,
  dpdp: true,
  dpoEmail: "",
  grievanceOfficer: "",
};

export function effectiveData(i: Pick<PrivacyInput, "businessType" | "data">): Set<DataKey> {
  return new Set<DataKey>([...impliedData(i.businessType), ...i.data]);
}

function childrenAge(c: ChildrenPolicy): number {
  return c === "under13" ? 13 : c === "under16" ? 16 : 18;
}

export function buildPrivacyPolicy(i: PrivacyInput): { title: string; blocks: DocBlock[] } {
  const title = "Privacy Policy";
  if (i.children === "directed" && i.advertising) {
    throw new Error("Targeted advertising cannot be combined with a service directed at children. Turn advertising off or choose a different audience.");
  }
  const has = effectiveData(i);
  // Analytics and advertising tools collect usage information, so describe it even if its toggle is off.
  if (i.analytics || i.advertising) has.add("usage");
  const type = i.businessType;
  const brand = fill(i.businessName || i.legalName, "Business name");
  const legal = fill(i.legalName || i.businessName, "Legal business name");
  const site = fill(i.website, "Website address");
  const email = fill(i.contactEmail, "Contact email");
  const describes = PRIVACY_BUSINESS_TYPES.find((t) => t.value === type)?.describes ?? "our website and related services";
  const providers = i.paymentProviders.trim();
  const analyticsName = i.analyticsProvider.trim() || "third-party analytics tools";
  const usesCookies = i.cookies || i.analytics || i.advertising;
  const d = new DocBuilder();
  const opts = { subNumbers: false };

  d.title(title);
  d.small(`Last updated: ${longDate(i.effectiveDate, "Effective date")}`);
  d.p(`This Privacy Policy explains how ${legal} (“we”, “us” or “our”) collects, uses, shares and protects personal information when you use ${site} and ${describes} (together, the “Service”), and the choices and rights you have. Please read it carefully.`);

  // 1. Who we are
  const roles: string[] = [];
  if (i.gdpr) roles.push("the “controller” under laws such as the GDPR");
  if (i.dpdp) roles.push("the “data fiduciary” under India's Digital Personal Data Protection Act, 2023");
  const roleText = roles.length > 0 ? `, which makes us ${roles.join(" and ")}` : "";
  const operatorSentence = legal === brand ? "" : `${brand} is operated by ${legal}. `;
  d.clause(
    "Who We Are",
    [
      `${operatorSentence}We are responsible for the personal information described in this policy${roleText}. Our contact details are in the “Contact Us” section.`,
      type === "saas" &&
        "If you use the Service on behalf of an organization, we process the data you or your organization put into the Service on that organization's instructions, as its service provider. The organization is responsible for that data and for telling its users how it is used.",
    ],
    opts,
  );

  // 2. Information we collect
  const given: string[] = [];
  if (has.has("contact")) given.push("Contact details, such as your name, email address, phone number and postal address");
  if (has.has("account")) given.push("Account details, such as your username, password and profile information");
  if (has.has("payment")) {
    given.push(
      `Billing details, such as your billing address and payment method. Payments are handled by our payment providers${providers ? ` (${providers})` : ""}, and their privacy policies apply to the payment details you give them`,
    );
  }
  if (has.has("userContent")) given.push("Content you submit, such as comments, reviews, messages, files and other material you upload");
  if (has.has("support")) given.push("Messages and feedback you send us, such as support requests, survey answers and emails");
  if (has.has("marketing")) given.push("Your marketing preferences, such as whether you want our newsletter or offers");
  const auto: string[] = [];
  if (has.has("device")) auto.push("Device and log information, such as your IP address, browser type and version, operating system, device identifiers, the pages you visit, the date and time of your visit, and the website you came from");
  if (has.has("usage")) auto.push("Usage information, such as the features you use, the links you click and how long you spend on pages");
  if (has.has("location")) auto.push("Location information, such as your approximate location from your IP address, and your precise location only if you allow your device to share it");
  if (usesCookies) auto.push("Information collected through cookies and similar technologies, described in the cookies section below");
  const other: string[] = [];
  if (has.has("social")) other.push("If you sign in with a social media account, the profile information you allow it to share, such as your name, email address and profile picture");
  if (has.has("payment")) other.push("Confirmation from our payment providers that a payment succeeded or failed");
  if (i.advertising) other.push("Information from advertising and analytics partners about how you interacted with our ads and website");
  if (type === "marketplace") other.push("Information from other users, such as messages or reviews about you");
  d.clause(
    "Information We Collect",
    [
      "We collect the following types of personal information, depending on how you use the Service.",
      given.length > 0 && { subheading: "Information you give us" },
      given.length > 0 && { bullets: given },
      auto.length > 0 && { subheading: "Information we collect automatically" },
      auto.length > 0 && { bullets: auto },
      other.length > 0 && { subheading: "Information from other sources" },
      other.length > 0 && { bullets: other },
    ],
    opts,
  );

  // 3. How we use it
  const uses: string[] = ["Provide, operate, maintain and fix problems with the Service"];
  if (has.has("account")) uses.push("Create and manage your account");
  if (has.has("payment")) uses.push("Process orders, payments, deliveries and refunds, and send receipts");
  if (has.has("contact") || has.has("support")) uses.push("Respond to your questions and give you support");
  if (has.has("contact") || has.has("account")) uses.push("Send you service messages, such as confirmations, updates and security alerts");
  if (has.has("marketing")) uses.push("Send you news, offers and other marketing, where you agreed or the law allows it. You can unsubscribe at any time");
  if (has.has("usage") || i.analytics) uses.push("Understand how the Service is used, so we can improve it and build new features");
  if (i.advertising) uses.push("Show you relevant ads and measure how well they work");
  uses.push("Detect, prevent and investigate fraud, abuse, security incidents and other harmful activity");
  uses.push("Meet our legal duties, resolve disputes and enforce our terms");
  d.clause("How We Use Your Information", ["We use personal information to:", { bullets: uses }], opts);

  // 4. Cookies
  if (usesCookies) {
    const types: string[] = ["Essential cookies, which keep the Service secure and working and remember your choices"];
    if (i.cookies) types.push("Preference cookies, which remember settings such as your language");
    if (i.analytics) types.push("Analytics cookies, which help us understand how visitors use the Service");
    if (i.advertising) types.push("Advertising cookies, which are used to show and measure ads");
    const named = i.analyticsProvider.trim() !== "";
    const analytics: string | false = i.analytics
      ? `We use ${analyticsName} to understand how visitors use the Service. ${named ? "It may use cookies and collect information such as your IP address, device and activity on the Service, and it processes that information for us under its own privacy policy." : "They may use cookies and collect information such as your IP address, device and activity on the Service, and they process that information for us under their own privacy policies."}${/google analytics/i.test(i.analyticsProvider) ? " Google offers a browser add-on to opt out of Google Analytics at tools.google.com/dlpage/gaoptout." : ""}`
      : false;
    const purposes = ["keep the Service working", "remember your settings", "understand how it is used", i.advertising && "show and measure ads"].filter((x): x is string => Boolean(x));
    d.clause(
      "Cookies and Similar Technologies",
      [
        `We and our service providers use cookies, pixels, local storage and similar technologies to ${joinList(purposes)}.`,
        "The types we use are:",
        { bullets: types },
        analytics,
        i.gdpr
          ? "Where the law requires it, such as in the European Economic Area (EEA) and the United Kingdom, we ask for your consent before using non-essential cookies, and you can change your choice at any time through our cookie settings. You can also control cookies through your browser settings. Blocking some cookies may stop parts of the Service from working properly."
          : "You can control cookies through your browser settings. Blocking some cookies may stop parts of the Service from working properly.",
        i.ccpa && "Some browsers offer a “Do Not Track” setting. There is no common standard for it, so the Service does not currently respond to Do Not Track signals.",
      ],
      opts,
    );
  }

  // 5. Sharing
  const shares: string[] = ["Service providers that help us run the Service, such as hosting, email delivery, customer support, analytics and security providers, who may use the information only to provide services to us"];
  if (has.has("payment")) shares.push(`Payment providers${providers ? ` (${providers})` : ""}, to process your payments and prevent fraud`);
  if (i.advertising) shares.push("Advertising and analytics partners, who may use cookies and similar technologies to show and measure ads");
  if (type === "marketplace") shares.push("Other users, such as buyers and sellers, to the extent needed to complete a transaction");
  if (has.has("userContent")) shares.push("Other users and the public, where you choose to post content publicly");
  shares.push("Authorities, courts and other parties, where we believe in good faith that disclosure is required by law or is needed to protect rights, safety or security");
  shares.push("A buyer or successor, if we are involved in a merger, acquisition, financing or sale of assets, in which case your information may be transferred as part of that deal");
  shares.push("Anyone else, with your consent or at your direction");
  d.clause(
    "How We Share Your Information",
    [
      i.advertising
        ? "We do not sell your personal information for money. We do share limited information with advertising partners as described below, which some laws treat as a “sale” or as “sharing” for advertising."
        : "We do not sell your personal information, and we do not share it with third parties for their own advertising.",
      "We share personal information with:",
      { bullets: shares },
      "We may also share aggregated or de-identified information that cannot reasonably be used to identify you.",
    ],
    opts,
  );

  // 6. Retention
  d.clause(
    "How Long We Keep Information",
    [
      "We keep personal information for as long as we need it to provide the Service and for the other purposes in this policy, including to meet legal, tax and accounting duties, resolve disputes and enforce our agreements.",
      i.retention.trim() || "Account information is kept while your account is active and for a limited time afterwards. Order and invoice records are kept for as long as tax and accounting laws require.",
      "When we no longer need personal information, we delete it or make it anonymous.",
    ],
    opts,
  );

  // 7. Security
  const measures: string[] = [];
  if (i.secTls) measures.push("Encryption of data in transit, using HTTPS");
  if (i.secEncrypt) measures.push("Encryption of stored data");
  if (i.secAccess) measures.push("Access controls that limit who can see personal information to people who need it for their work");
  if (i.secBackups) measures.push("Regular backups and monitoring");
  d.clause(
    "How We Protect Information",
    [
      "We use reasonable administrative, technical and physical safeguards to protect personal information against loss, misuse, unauthorized access, disclosure, alteration and destruction.",
      measures.length > 0 && "These include:",
      measures.length > 0 && { bullets: measures },
      "No method of transmission or storage is completely secure, so we cannot guarantee absolute security. If a breach affects your personal information, we will tell you and the authorities where the law requires it.",
    ],
    opts,
  );

  // 8. Transfers
  if (i.international || i.gdpr) {
    d.clause(
      "International Transfers",
      [
        "We and our service providers may store and process personal information in countries other than the one where you live, including countries that may not have the same level of data protection. When we transfer personal information across borders, we take steps to protect it as the law requires.",
        i.gdpr && "For transfers from the EEA or the United Kingdom, we rely on safeguards such as an adequacy decision, the European Commission's standard contractual clauses and, for the United Kingdom, the UK's international data transfer agreement or addendum.",
        i.dpdp && "Transfers of personal data outside India are made in line with the Digital Personal Data Protection Act, 2023 and any restrictions that the Government of India notifies under it.",
      ],
      opts,
    );
  }

  // 9. Children
  const age = childrenAge(i.children);
  const childText =
    i.children === "directed"
      ? `The Service includes features for children. We collect personal information from a child only with verifiable consent from a parent or guardian where the law requires it, and we collect no more than we need. A parent or guardian can review, correct or delete their child's personal information, and withdraw consent, by contacting us at ${email}. We do not track children's behavior or show them targeted advertising.`
      : `The Service is not directed to anyone under ${age}${i.children === "under13" ? ", the age set by laws such as the US Children's Online Privacy Protection Act" : ""}, and we do not knowingly collect personal information from anyone under ${age}. If we learn that we have collected personal information from a person under ${age} without the consent of a parent or guardian, we will delete it. If you believe a child has given us personal information, please contact us at ${email}.`;
  d.clause("Children's Privacy", [childText], opts);

  // 10. Your rights
  const choices: string[] = [];
  if (has.has("account")) choices.push("You can update much of your information in your account settings.");
  if (has.has("marketing")) choices.push("You can unsubscribe from marketing emails using the link in any email we send.");
  if (usesCookies) choices.push("You can control cookies through your browser or our cookie settings, where available.");
  d.clause(
    "Your Rights and Choices",
    [
      "Depending on where you live, you may have the right to:",
      { bullets: ["Ask for access to the personal information we hold about you", "Ask us to correct inaccurate or incomplete information", "Ask us to delete your personal information", "Object to or ask us to restrict some uses of your information", "Receive a copy of your information in a portable format", "Withdraw consent you gave us, at any time"] },
      choices.length > 0 && choices.join(" "),
      `To use any of these rights, contact us at ${email}. We may need to confirm your identity first, and we will respond within the time the law requires. We will not treat you unfairly for using your rights.`,
    ],
    opts,
  );

  // 11. GDPR
  if (i.gdpr) {
    d.clause(
      "Additional Information for the EEA and the United Kingdom",
      [
        "If you are in the European Economic Area (EEA) or the United Kingdom, the following applies in addition to the rest of this policy.",
        { subheading: "Our legal bases" },
        "We process your personal information only when the law allows it, which is when:",
        {
          bullets: [
            "It is needed to perform a contract with you, such as providing the Service or processing an order",
            "It is in our legitimate interests, such as keeping the Service secure, preventing fraud, understanding how it is used and improving it, and your rights do not override those interests",
            "You have given consent, such as for non-essential cookies and marketing emails, which you can withdraw at any time",
            "It is needed to meet a legal obligation, such as tax and accounting rules",
          ],
        },
        { subheading: "Your rights" },
        "You have the right to access your personal data, have it corrected or erased, restrict our processing, receive it in a portable format, object to processing based on our legitimate interests or for direct marketing, and withdraw consent at any time without affecting earlier processing.",
        "You can also complain to your local data protection authority. In the United Kingdom, this is the Information Commissioner's Office (ICO).",
        i.dpoEmail.trim() && `You can contact our data protection officer or representative at ${i.dpoEmail.trim()}.`,
      ],
      opts,
    );
  }

  // 12. CCPA
  if (i.ccpa) {
    const cats: string[] = [];
    if (has.has("contact") || has.has("account") || has.has("device")) cats.push("Identifiers, such as your name, email address, postal address, account name and IP address");
    if (has.has("contact") || has.has("payment")) cats.push("Customer records, such as your billing address and phone number");
    if (has.has("payment")) cats.push("Commercial information, such as your purchases and order history");
    if (has.has("device") || has.has("usage") || usesCookies) cats.push("Internet or other electronic network activity, such as how you browse and interact with the Service");
    if (has.has("location")) cats.push("Geolocation data, such as your approximate location");
    if (i.analytics || i.advertising) cats.push("Inferences drawn from the above, such as your likely preferences");
    if (has.has("account")) cats.push("Sensitive personal information, limited to your account log-in details");
    const sensitive = has.has("account");
    d.clause(
      "Additional Information for California Residents",
      [
        "This section applies to California residents. It describes the personal information we collected in the past 12 months, using the categories in the California Consumer Privacy Act as amended by the California Privacy Rights Act (the “CCPA”).",
        { subheading: "What we collect, where it comes from and why" },
        cats.length > 0 ? "In the past 12 months we collected these categories of personal information:" : "In the past 12 months we collected very little personal information.",
        cats.length > 0 && { bullets: cats },
        "We collected it directly from you, automatically from your device, and from the other sources described above. We used it for the purposes listed in “How We Use Your Information”.",
        sensitive && "We use sensitive personal information only to provide the Service and for other purposes the CCPA permits, and not to infer characteristics about you, so the right to limit its use does not apply.",
        { subheading: "Who we disclose it to" },
        i.advertising
          ? "We disclosed these categories to service providers, payment providers and authorities as described in “How We Share Your Information”. We also shared identifiers and internet activity with advertising partners for cross-context behavioral advertising, which the CCPA treats as “sharing” and may treat as a “sale”."
          : "We disclosed these categories to service providers, payment providers and authorities as described in “How We Share Your Information”. We do not sell or share personal information, and we do not knowingly sell or share the personal information of consumers under 16.",
        { subheading: "Your rights" },
        "You have the right to know what personal information we collect, use and disclose; to ask for a copy of it; to delete it; to correct it; and to be free from discrimination for using your rights.",
        i.advertising && `You also have the right to opt out of the sale or sharing of your personal information. Use the opt-out link or cookie settings on the Service, or contact us at ${email}. If your browser sends an opt-out preference signal, such as Global Privacy Control, we treat it as a valid request to opt out for that browser or device.`,
        `To make a request, email ${email}. We will verify your request by matching the information you give us with the information we hold. You can use an authorized agent if you give them written permission. We will respond within 45 days, and we may extend that by another 45 days where reasonably necessary, and we will tell you if we do.`,
      ],
      opts,
    );
  }

  // 13. DPDP
  if (i.dpdp) {
    d.clause(
      "Additional Information for India",
      [
        "This section applies to individuals in India. We process personal data in line with the Digital Personal Data Protection Act, 2023 (the “DPDP Act”) and the rules made under it, as they apply from time to time. We are the “Data Fiduciary” and you are the “Data Principal”.",
        { subheading: "Consent" },
        "We process your personal data with your consent, which you give by a clear affirmative action, or for other legitimate uses that the DPDP Act allows. You can withdraw your consent at any time, and withdrawing it is as easy as giving it. Withdrawal does not affect processing done before it, and we may stop offering features that depend on that data.",
        { subheading: "Your rights as a Data Principal" },
        {
          bullets: [
            "Ask for a summary of the personal data we process and our processing activities, and the identities of other data fiduciaries and processors we share it with",
            "Ask us to correct, complete or update your personal data",
            "Ask us to erase your personal data, unless we need to keep it for a stated purpose or by law",
            "Nominate another person to exercise these rights for you if you die or cannot act for yourself",
            "Have your grievance addressed",
          ],
        },
        { subheading: "Grievances" },
        `Please contact our Grievance Officer, ${fill(i.grievanceOfficer, "Grievance Officer name")}, at ${email}. We will respond within the time the law prescribes. If you are not satisfied with our response, you may complain to the Data Protection Board of India.`,
        i.children !== "under18" && "Under the DPDP Act, a child is a person under 18. We do not knowingly process the personal data of a child in India without verifiable consent from a parent or lawful guardian, and if we learn that we have done so we will delete it.",
      ],
      opts,
    );
  }

  d.clause("Links to Other Websites", ["The Service may link to websites and services run by others. This policy does not apply to them, and we are not responsible for their privacy practices. We encourage you to read their privacy policies."], opts);
  d.clause("Changes to This Policy", ["We may update this policy from time to time. We will post the updated version with a new “Last updated” date and, if the changes are material, tell you by email or by a notice on the Service where the law requires it."], opts);
  d.clause(
    "Contact Us",
    [
      `If you have questions about this policy or want to use your rights, contact us at ${email}${i.address.trim() ? `, or write to ${legal}, ${trimStop(i.address)}` : ""}.`,
    ] as ClauseItem[],
    opts,
  );
  return { title, blocks: d.blocks };
}
