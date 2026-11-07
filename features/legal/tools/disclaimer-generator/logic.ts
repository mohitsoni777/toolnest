import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder, type ClauseItem } from "../../_shared/legal-p0-1/builder";
import { fill, longDate } from "../../_shared/legal-p0-1/format";
import { resolveJurisdiction } from "../../_shared/legal-p0-1/jurisdiction";

export type Platform = "website" | "app" | "blog" | "service";
export type AdviceType = "general" | "legal" | "medical" | "fitness" | "financial" | "tax";

export const PLATFORMS: { value: Platform; label: string; term: string }[] = [
  { value: "website", label: "Website", term: "Website" },
  { value: "app", label: "Mobile or web app", term: "App" },
  { value: "blog", label: "Blog", term: "Blog" },
  { value: "service", label: "Service business", term: "Services" },
];

export const ADVICE_TYPES: AdviceType[] = ["general", "legal", "medical", "fitness", "financial", "tax"];

export interface DisclaimerInput {
  businessName: string;
  legalName: string;
  website: string;
  contactEmail: string;
  effectiveDate: string;
  platform: Platform;
  general: boolean;
  adviceTypes: AdviceType[];
  results: boolean;
  testimonials: boolean;
  affiliate: boolean;
  sponsored: boolean;
  externalLinks: boolean;
  userContent: boolean;
  copyright: boolean;
  emergency: boolean;
  liability: boolean;
  governingLaw: boolean;
  jurisdiction: string;
  customLaw: string;
}

export const DEFAULT_DISCLAIMER_INPUT: DisclaimerInput = {
  businessName: "",
  legalName: "",
  website: "",
  contactEmail: "",
  effectiveDate: "",
  platform: "website",
  general: true,
  adviceTypes: [],
  results: false,
  testimonials: false,
  affiliate: false,
  sponsored: false,
  externalLinks: true,
  userContent: false,
  copyright: true,
  emergency: false,
  liability: true,
  governingLaw: false,
  jurisdiction: "india",
  customLaw: "",
};

/** `the` is "the Website", `The` is "The Website", and `plural` is true for "the Services". */
interface Term {
  the: string;
  The: string;
  plural: boolean;
}

function adviceText(type: AdviceType, t: Term): string {
  switch (type) {
    case "legal":
      return `${t.The} ${t.plural ? "give" : "gives"} general legal information only, not legal advice. We are not a law firm, and using ${t.the} or contacting us does not create a lawyer-client relationship. Laws change and differ by place, so speak to a qualified lawyer about your situation.`;
    case "medical":
      return `The content on ${t.the} is for general information only and is not medical advice, diagnosis or treatment. Do not ignore professional medical advice, or delay seeking it, because of something you read on ${t.the}. Always talk to a qualified healthcare provider about a health condition or before you change your treatment. If you think you have a medical emergency, call your local emergency number straight away.`;
    case "fitness":
      return `The fitness, exercise and nutrition information on ${t.the} is general and does not replace advice from a doctor or another qualified professional. Talk to your doctor before you start a new exercise program or change your diet, especially if you have a health condition. You use the information at your own risk and should stop if you feel pain or discomfort.`;
    case "financial":
      return `The content on ${t.the} is for general information and education only. It is not financial, investment or trading advice, and nothing on ${t.the} is a recommendation to buy or sell any security or product. We are not a registered investment adviser, research analyst or financial planner, unless we say so expressly on ${t.the}. Investing carries risk, including the loss of the amount invested, and past performance does not guarantee future results. Do your own research or speak to a licensed adviser before you make financial decisions.`;
    case "tax":
      return `The content on ${t.the} is general information about tax and accounting and is not tax, accounting or legal advice. Tax rules differ by country and change often, and the right treatment depends on your circumstances. Speak to a qualified tax professional before you act.`;
    default:
      return `The content on ${t.the} is not professional advice. Do not rely on it as a substitute for advice from a qualified professional who knows your circumstances.`;
  }
}

export function buildDisclaimer(i: DisclaimerInput): { title: string; blocks: DocBlock[] } {
  const title = "Disclaimer";
  const platform = PLATFORMS.find((p) => p.value === i.platform) ?? PLATFORMS[0];
  const term: Term = { the: `the ${platform.term}`, The: `The ${platform.term}`, plural: i.platform === "service" };
  const be = term.plural ? "are" : "is";
  const brand = fill(i.businessName || i.legalName, "Business name");
  const legal = fill(i.legalName || i.businessName, "Legal business name");
  const site = fill(i.website, "Website address");
  const email = fill(i.contactEmail, "Contact email");
  const jur = resolveJurisdiction(i.jurisdiction, i.customLaw);
  const d = new DocBuilder();
  const opts = { subNumbers: false };

  const scope =
    i.platform === "app"
      ? `the ${brand} mobile and web app (the “App”)`
      : i.platform === "blog"
        ? `the blog at ${site} (the “Blog”)`
        : i.platform === "service"
          ? `the website at ${site} and the services we provide through it (together, the “Services”)`
          : `the website at ${site} (the “Website”)`;

  d.title(title);
  d.small(`Last updated: ${longDate(i.effectiveDate, "Effective date")}`);
  d.p(`This Disclaimer applies to ${scope}, which ${i.platform === "service" ? "are" : "is"} operated by ${legal} (“we”, “us” or “our”). Please read it carefully. By using ${term.the}, you accept it.`);

  if (i.general) {
    d.clause(
      "General Information",
      [
        `The information provided on ${term.the} is for general informational purposes only. We try to keep it accurate and up to date, but we make no promise or warranty of any kind, express or implied, about the completeness, accuracy, reliability, suitability or availability of ${term.the} or of the information, products, services or related graphics on ${term.plural ? "them" : "it"}. Any reliance you place on that information is strictly at your own risk.`,
        `${term.The} ${be} provided on an “as is” and “as available” basis. Information may be out of date or contain errors or omissions, and we may change it at any time without notice.`,
      ],
      opts,
    );
  }

  if (i.adviceTypes.length > 0) {
    d.clause("No Professional Advice", i.adviceTypes.map((a) => adviceText(a, term)), opts);
  }

  if (i.results) {
    d.clause(
      "No Guarantee of Results",
      [
        `Any examples of results, income or earnings on ${term.the} are illustrations only. We make no promise or guarantee that you will get similar results. Your results depend on many factors, including your effort, experience, skills, market conditions and circumstances, which we cannot control.`,
        "Running a business or following any program carries risk, and you are responsible for your own decisions and outcomes.",
      ],
      opts,
    );
  }

  if (i.testimonials) {
    d.clause(
      "Testimonials and Case Studies",
      [`Testimonials, reviews and case studies on ${term.the} reflect the experiences of the people who gave them. They are not typical or guaranteed, and your results may differ. Where a person was paid, or received a free product or another benefit, for their testimonial, we aim to say so.`],
      opts,
    );
  }

  if (i.affiliate) {
    d.clause(
      "Affiliate Disclosure",
      [
        `Some links on ${term.the} are affiliate links. If you click one and buy something, we may earn a commission at no extra cost to you. A commission does not change the price you pay.`,
        "Our opinions are our own. We disclose affiliate relationships in line with the advertising and consumer protection rules that apply to us.",
      ],
      opts,
    );
  }

  if (i.sponsored) {
    d.clause(
      "Sponsored Content and Advertising",
      [`Some content on ${term.the} may be sponsored, or may include paid promotion or free products. We label sponsored content where the law or good practice requires it, and our views remain our own. Advertisers are responsible for their own claims.`],
      opts,
    );
  }

  if (i.externalLinks) {
    d.clause(
      "External Links",
      [`${term.The} may link to websites or content owned or provided by third parties. We do not control them and are not responsible for their accuracy, content, privacy practices or availability. A link does not mean that we endorse the third party or its products or services.`],
      opts,
    );
  }

  if (i.platform === "blog") {
    d.clause(
      "Views and Opinions",
      ["The views, thoughts and opinions expressed on the Blog belong to the individual authors and do not necessarily reflect the position of any employer, organization, client or other person."],
      opts,
    );
  }

  if (i.userContent) {
    d.clause(
      "User Content",
      [`${term.The} may let users post comments, reviews or other content. That content shows only the views of its authors. We do not endorse or verify it and are not liable for it, and we may remove content that breaks our rules or the law.`],
      opts,
    );
  }

  if (i.copyright) {
    d.clause(
      "Copyright and Trademarks",
      [
        `Unless stated otherwise, the content on ${term.the} is owned by us or used with permission. Other company, product and service names and logos mentioned on ${term.the} are trademarks of their owners, and we use them only to identify them, not to suggest endorsement.`,
        `If you believe something on ${term.the} is used without permission, contact us at ${email} and we will review it promptly.`,
      ],
      opts,
    );
  }

  if (i.platform === "app") {
    const appItems: ClauseItem[] = [
      "Features that rely on your device, location, sensors or third-party services may not always be accurate or available. Your mobile carrier may charge data or messaging fees for using the App.",
      "We may update, change or stop features of the App at any time.",
      i.emergency && "The App is not designed for emergencies or for situations where a failure could cause harm, such as medical, safety-critical or navigation use. Do not rely on it for those purposes.",
    ];
    d.clause("App Notices", appItems, opts);
  } else if (i.emergency) {
    d.clause("Not for Emergency Use", [`${term.The} ${be} not designed for emergencies or for situations where a failure could cause harm. Do not rely on ${term.plural ? "them" : "it"} for those purposes.`], opts);
  }

  if (i.platform === "service") {
    d.clause(
      "Service Notices",
      [
        "Any timelines or estimates we give for our services are estimates, not guarantees, and may change. The outcome of our services depends on factors that include the information and cooperation we get from you and third parties.",
        "You remain responsible for the decisions you make based on our services. Our services are provided under the terms of our agreement with you, and this Disclaimer does not change those terms.",
      ],
      opts,
    );
  }

  if (i.liability) {
    d.clause(
      "Limitation of Liability",
      [
        `To the fullest extent the law allows, we will not be liable for any loss or damage, including indirect or consequential loss, or loss of profits, data or goodwill, arising from your use of ${term.the} or your reliance on ${term.plural ? "their" : "its"} information.`,
        "Nothing in this Disclaimer excludes or limits liability that cannot be excluded or limited by law, such as liability for fraud, for death or personal injury caused by negligence, or your statutory consumer rights.",
      ],
      opts,
    );
  }

  if (i.governingLaw) d.clause("Governing Law", [`This Disclaimer is governed by ${jur.law}.`], opts);

  d.clause("Changes to This Disclaimer", ["We may update this Disclaimer from time to time. The updated version applies from the “Last updated” date shown above."], opts);
  d.clause("Contact Us", [`If you have questions about this Disclaimer, contact us at ${email}.`], opts);
  return { title, blocks: d.blocks };
}
