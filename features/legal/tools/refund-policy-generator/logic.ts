import type { DocBlock } from "@/lib/doc-blocks";
import { DocBuilder, type ClauseItem } from "../../_shared/legal-p0-1/builder";
import { fill, longDate, pct, plural, splitLines, trimStop } from "../../_shared/legal-p0-1/format";

export type RefundBusiness = "physical" | "digital" | "saas" | "course" | "service";
export type RefundStyle = "refund" | "refund-or-replace" | "store-credit" | "no-refund";
export type ReasonKey = "defective" | "wrong" | "damaged" | "notAsDescribed" | "notDelivered" | "duplicate" | "accessProblem" | "serviceNotProvided" | "changeOfMind";
export type ExceptionKey = "perishable" | "personalized" | "giftCards" | "sale" | "hygiene" | "shippingFees" | "accessed" | "consumed" | "performed" | "started" | "noShow";
export type ReturnShipping = "customer" | "business" | "business-if-fault";
export type SubscriptionMode = "no-partial" | "prorata" | "renewal-window";

export const BUSINESS_LABELS: Record<RefundBusiness, string> = {
  physical: "Online store selling physical products",
  digital: "Digital products and downloads",
  saas: "Software or subscription service",
  course: "Online courses and memberships",
  service: "Services, bookings and appointments",
};

export const REASONS_BY_TYPE: Record<RefundBusiness, ReasonKey[]> = {
  physical: ["defective", "wrong", "damaged", "notAsDescribed", "notDelivered", "duplicate", "changeOfMind"],
  digital: ["defective", "notAsDescribed", "accessProblem", "duplicate", "changeOfMind"],
  saas: ["defective", "notAsDescribed", "accessProblem", "duplicate", "changeOfMind"],
  course: ["notAsDescribed", "accessProblem", "duplicate", "changeOfMind"],
  service: ["notAsDescribed", "serviceNotProvided", "duplicate", "changeOfMind"],
};

export const EXCEPTIONS_BY_TYPE: Record<RefundBusiness, ExceptionKey[]> = {
  physical: ["perishable", "personalized", "giftCards", "sale", "hygiene", "shippingFees"],
  digital: ["accessed", "personalized", "giftCards", "sale"],
  saas: ["consumed"],
  course: ["accessed", "giftCards", "sale"],
  service: ["performed", "started", "noShow", "giftCards"],
};

export const REASON_LABELS: Record<ReasonKey, string> = {
  defective: "Faulty or defective product",
  wrong: "Wrong item received",
  damaged: "Item arrived damaged",
  notAsDescribed: "Not as described",
  notDelivered: "Order not delivered",
  duplicate: "Charged twice or the wrong amount",
  accessProblem: "Could not access the product (technical problem)",
  serviceNotProvided: "Service was not provided",
  changeOfMind: "Change of mind",
};

export const EXCEPTION_LABELS: Record<ExceptionKey, string> = {
  perishable: "Perishable goods (food, flowers, plants)",
  personalized: "Custom-made or personalized items",
  giftCards: "Gift cards and vouchers",
  sale: "Items marked final sale or clearance",
  hygiene: "Opened hygiene-sensitive items (personal care, underwear)",
  shippingFees: "Original shipping and handling fees",
  accessed: "Digital content that has been downloaded, streamed or substantially used",
  consumed: "Usage-based charges and credits already used",
  performed: "Services that have already been performed",
  started: "Custom or bespoke work that has already started",
  noShow: "Missed appointments and no-shows",
};

export interface RefundInput {
  businessName: string;
  legalName: string;
  website: string;
  contactEmail: string;
  phone: string;
  address: string;
  effectiveDate: string;
  businessType: RefundBusiness;
  style: RefundStyle;
  windowDays: number;
  windowStart: "delivery" | "purchase";
  reasons: ReasonKey[];
  unused: boolean;
  originalPackaging: boolean;
  proofOfPurchase: boolean;
  exceptions: ExceptionKey[];
  customExceptions: string;
  returnShipping: ReturnShipping;
  restockingFee: boolean;
  restockingPct: number;
  reviewDays: number;
  refundDays: number;
  exchanges: boolean;
  subscription: boolean;
  subscriptionMode: SubscriptionMode;
  renewalWindowDays: number;
  freeTrial: boolean;
  cancelHours: number | null;
  chargebacks: boolean;
  consumerRights: boolean;
  grievanceOfficer: string;
  indiaRules: boolean;
}

export const DEFAULT_REFUND_INPUT: RefundInput = {
  businessName: "",
  legalName: "",
  website: "",
  contactEmail: "",
  phone: "",
  address: "",
  effectiveDate: "",
  businessType: "physical",
  style: "refund",
  windowDays: 30,
  windowStart: "delivery",
  reasons: ["defective", "wrong", "damaged", "notAsDescribed", "notDelivered", "duplicate", "accessProblem", "serviceNotProvided", "changeOfMind"],
  unused: true,
  originalPackaging: true,
  proofOfPurchase: true,
  exceptions: ["perishable", "personalized", "giftCards", "sale", "hygiene", "shippingFees", "accessed", "consumed", "performed", "started", "noShow"],
  customExceptions: "",
  returnShipping: "customer",
  restockingFee: false,
  restockingPct: 10,
  reviewDays: 3,
  refundDays: 7,
  exchanges: true,
  subscription: false,
  subscriptionMode: "no-partial",
  renewalWindowDays: 7,
  freeTrial: false,
  cancelHours: 24,
  chargebacks: true,
  consumerRights: true,
  grievanceOfficer: "",
  indiaRules: false,
};

function reasonText(k: ReasonKey, type: RefundBusiness): string {
  switch (k) {
    case "defective":
      return type === "physical" ? "The item is defective or does not work as described" : "The product is faulty or does not work as described, and we cannot fix it";
    case "wrong":
      return "You received a different item from the one you ordered";
    case "damaged":
      return "The item arrived damaged";
    case "notAsDescribed":
      return type === "service" ? "The service is materially different from how we described it" : "The product is materially different from how we described it";
    case "notDelivered":
      return "Your order was not delivered";
    case "duplicate":
      return "You were charged more than once, or charged the wrong amount";
    case "accessProblem":
      return "You could not access what you bought because of a technical problem that we could not fix";
    case "serviceNotProvided":
      return "We were unable to provide the service that you paid for";
    default:
      return "You changed your mind, within the window and conditions in this policy";
  }
}

export function refundTitle(type: RefundBusiness): string {
  return type === "physical" ? "Refund and Return Policy" : "Refund Policy";
}

export function buildRefundPolicy(i: RefundInput): { title: string; blocks: DocBlock[] } {
  const type = i.businessType;
  const title = refundTitle(type);
  const brand = fill(i.businessName || i.legalName, "Business name");
  const legal = fill(i.legalName || i.businessName, "Legal business name");
  const site = fill(i.website, "Website address");
  const email = fill(i.contactEmail, "Contact email");
  const phys = type === "physical";
  const noRefund = i.style === "no-refund";
  const start = i.windowStart === "delivery" && phys ? "delivery" : "purchase";
  const days = plural(i.windowDays, "day");
  const reasons = REASONS_BY_TYPE[type].filter((r) => i.reasons.includes(r) && (r !== "changeOfMind" || !noRefund));
  const exceptions = EXCEPTIONS_BY_TYPE[type].filter((e) => i.exceptions.includes(e));
  const customExceptions = splitLines(i.customExceptions);
  const d = new DocBuilder();
  const opts = { subNumbers: false };

  if (!Number.isFinite(i.windowDays) || i.windowDays < 1) throw new Error("The refund window must be at least 1 day.");
  if (i.restockingFee && (i.restockingPct < 0 || i.restockingPct > 100)) throw new Error("The restocking fee must be between 0% and 100%.");

  d.title(title);
  d.small(`Last updated: ${longDate(i.effectiveDate, "Effective date")}`);

  // 1. Overview
  const overview: Record<RefundStyle, string> = {
    refund: `You may ask for a refund within ${days} of ${start}, if your request meets this policy.`,
    "refund-or-replace": `If something is wrong with your ${phys ? "order" : "purchase"}, you may ask for a replacement or a refund within ${days} of ${start}, if your request meets this policy.`,
    "store-credit": `If you are not satisfied, you may return your ${phys ? "order" : "purchase"} within ${days} of ${start} for store credit, if your request meets this policy. Store credit can be used on any future purchase from us.`,
    "no-refund": `All sales are final, so we do not give refunds${phys ? ", returns" : ""} or exchanges for a change of mind. We will still put things right in the situations listed under “Eligibility”, if you tell us within ${days} of ${start}.`,
  };
  d.clause(
    "Overview",
    [
      `This policy explains when and how you can get ${noRefund ? "a remedy" : phys ? "a refund, return or exchange" : "a refund"} for something you bought from ${brand}${legal === brand ? "" : ` (${legal})`} at ${site}. We want you to be happy with your ${phys ? "order" : "purchase"}, and we will treat every request fairly.`,
      overview[i.style],
    ],
    opts,
  );

  // 2. Eligibility
  const conditions: string[] = [];
  if (phys && i.unused && !noRefund) conditions.push("The item must be unused and in the same condition that you received it");
  if (phys && i.originalPackaging && !noRefund) conditions.push("The item must be in its original packaging, with any tags, accessories and manuals");
  if (i.proofOfPurchase) conditions.push("You must give us your order number or other proof of purchase");
  if (!phys) conditions.push("Your request must be made from the email address used to buy, or the account that made the purchase");
  d.clause(
    "Eligibility",
    [
      noRefund ? `Even though all sales are final, you may ask us to put things right within ${days} of ${start} if:` : `You may ask for ${i.style === "store-credit" ? "store credit" : "a refund"} within ${days} of ${start} if:`,
      reasons.length > 0 ? { bullets: reasons.map((r) => reasonText(r, type)) } : { bullets: ["You were charged more than once, or charged the wrong amount"] },
      conditions.length > 0 && "To qualify:",
      conditions.length > 0 && { bullets: conditions },
    ],
    opts,
  );

  // 3. Exceptions
  const exceptionLines = [...exceptions.map((e) => EXCEPTION_LABELS[e]), ...customExceptions];
  if (exceptionLines.length > 0) {
    d.clause(
      "Non-Refundable Items and Exceptions",
      ["The following are not eligible for a refund or return, unless the law requires otherwise or the item is faulty:", { bullets: exceptionLines }, "We may make an exception in a particular case at our discretion. If we do, it does not change this policy for other cases."],
      opts,
    );
  }

  // 4. Process
  const steps: string[] = [
    `Contact us at ${email}${i.phone.trim() ? ` or ${i.phone.trim()}` : ""} within the window above. Include your order number, the email address you used to buy, and the reason for your request${phys ? ", with photos if the item is damaged or defective" : ""}.`,
    `We will review your request and reply within ${plural(i.reviewDays, "business day")}. We may ask for more information.`,
  ];
  if (phys && !noRefund) steps.push("If we approve a return, we will send you instructions and a return address. Please do not send anything back before we approve your request, as unapproved returns may be refused.");
  steps.push(
    phys && !noRefund
      ? `When we have received and checked the returned item, we will tell you and ${i.style === "store-credit" ? "issue your store credit" : "start your refund"} within ${plural(i.refundDays, "business day")}.`
      : `When we approve your request, we will ${i.style === "store-credit" ? "issue your store credit" : "start your refund"} within ${plural(i.refundDays, "business day")}.`,
  );
  if (i.style !== "store-credit") steps.push("Refunds go back to the original payment method. Your bank or payment provider may take several business days, often five to ten, to show the money in your account.");
  d.clause("How to Request a Refund", ["To make a request, follow these steps:", { bullets: steps.map((s, idx) => `Step ${idx + 1}: ${s}`) }], opts);

  // 5. Returns and shipping
  if (phys && !noRefund) {
    const ship: ClauseItem[] = [
      i.returnShipping === "business"
        ? "We pay the cost of return shipping for approved returns."
        : i.returnShipping === "business-if-fault"
          ? "We pay the cost of return shipping if the return is because of our mistake, such as a defective, damaged or wrong item. Otherwise you pay the cost of return shipping."
          : "You pay the cost of return shipping, unless the return is because of our mistake, such as a defective, damaged or wrong item.",
      "We recommend a tracked shipping service and keeping your receipt, because we cannot be responsible for items that are lost on their way back to us.",
      i.restockingFee && `A restocking fee of ${pct(i.restockingPct)} of the item price may be deducted from your refund for returns that are not due to our mistake.`,
    ];
    d.clause("Returns and Shipping", ship, opts);
  }

  // 6. Exchanges
  if (i.exchanges && (phys || i.style === "refund-or-replace")) {
    d.clause(
      phys ? "Exchanges and Replacements" : "Replacements",
      [phys ? "If you want a different size, color or item, or a replacement for a faulty item, contact us within the window above. If the replacement is not available, we will refund you instead." : "If your product is faulty, we may replace it instead of giving a refund. If a replacement is not available, we will refund you instead."],
      opts,
    );
  }

  // 7. Subscriptions and trials
  if (i.subscription || i.freeTrial) {
    const sub: ClauseItem[] = [];
    if (i.subscription) {
      sub.push(
        "You can cancel a subscription at any time from your account settings or by contacting us. Cancellation stops future charges, and you keep access until the end of the period you have paid for.",
        i.subscriptionMode === "prorata"
          ? "If you cancel part-way through a billing period, we will refund the unused part of that period, calculated by the days remaining."
          : i.subscriptionMode === "renewal-window"
            ? `If you were charged for a renewal and did not mean to continue, contact us within ${plural(i.renewalWindowDays, "day")} of the charge and we will refund that renewal if you have not used the service since.`
            : "We do not refund the part of a billing period that has already started. Cancel before the renewal date to avoid the next charge.",
      );
    }
    if (i.freeTrial) sub.push("Free trials end automatically on the date shown. If a paid plan starts after your trial, cancel before the trial ends to avoid being charged. If you were charged and did not mean to continue, contact us and we will consider a refund.");
    d.clause(i.subscription ? "Subscriptions and Free Trials" : "Free Trials", sub, opts);
  }

  // 8. Service cancellations
  if (type === "service" && i.cancelHours !== null && i.cancelHours > 0) {
    d.clause(
      "Booking Cancellations",
      [
        `You can cancel or reschedule a booking free of charge if you tell us at least ${plural(i.cancelHours, "hour")} before it starts. If you cancel later than that, or do not turn up, we may keep all or part of the fee.`,
        "If we cancel a booking, we will offer you a new time or a full refund.",
      ],
      opts,
    );
  }

  // 9. Late refunds
  d.clause(
    "Late or Missing Refunds",
    [`If you have not received a refund that we said we would issue, first check your bank account again. Then contact your card company or bank, because it can take some time before a refund is posted. If you still have not received it, contact us at ${email}.`],
    opts,
  );

  if (i.chargebacks) {
    d.clause(
      "Disputes with Your Bank",
      ["Please contact us before you open a dispute or chargeback with your bank or card company. Most problems are solved faster directly. We may contest a chargeback that is not consistent with this policy."],
      opts,
    );
  }

  if (i.consumerRights) {
    d.clause(
      "Your Legal Rights",
      [
        "This policy does not affect your statutory rights as a consumer, which cannot be limited by a policy such as this one.",
        "If you live in the European Union or the United Kingdom and you bought from us online, you generally have the right to cancel the contract within 14 days without giving a reason: from the day you receive the goods, or from the day of the contract for services and digital content. We will refund you within 14 days of being told your decision, and we may wait until we have the goods back or proof that you sent them. You pay the direct cost of returning goods unless we agreed to pay it. Some purchases are excluded by law, such as custom-made goods, sealed hygiene items that were opened, and digital content or services that you asked us to start before the 14 days ended.",
      ],
      opts,
    );
  }

  if (i.indiaRules) {
    d.clause(
      "Grievance Officer",
      [`In line with the Consumer Protection (E-Commerce) Rules, 2020, our Grievance Officer is ${fill(i.grievanceOfficer, "Grievance Officer name")}, who can be reached at ${email}. We acknowledge complaints within 48 hours and aim to resolve them within one month of receiving them.`],
      opts,
    );
  }

  d.clause("Contact Us", [`If you have any questions about this policy, contact ${legal} at ${email}${i.phone.trim() ? ` or ${i.phone.trim()}` : ""}${i.address.trim() ? `, or write to ${trimStop(i.address)}` : ""}.`], opts);
  return { title, blocks: d.blocks };
}
