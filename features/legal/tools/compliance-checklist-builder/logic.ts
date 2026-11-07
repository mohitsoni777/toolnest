export type ComplianceRegion = "india" | "us" | "uk" | "eu" | "global";
export type Category = "business" | "hr" | "data" | "security";
export type EntityType = "sole" | "partnership" | "company";

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "business", label: "Business" },
  { value: "hr", label: "HR" },
  { value: "data", label: "Data" },
  { value: "security", label: "Security" },
];

export interface ComplianceInput {
  region: ComplianceRegion;
  entity: EntityType;
  categories: Category[];
  employees: boolean;
  contractors: boolean;
  remote: boolean;
  website: boolean;
  personalData: boolean;
  ecommerce: boolean;
  subscriptions: boolean;
  payments: boolean;
  children: boolean;
  cloud: boolean;
  software: boolean;
}

export const DEFAULT_COMPLIANCE_INPUT: ComplianceInput = {
  region: "india",
  entity: "company",
  categories: ["business", "hr", "data", "security"],
  employees: true,
  contractors: false,
  remote: false,
  website: true,
  personalData: true,
  ecommerce: false,
  subscriptions: false,
  payments: false,
  children: false,
  cloud: true,
  software: false,
};

export interface ChecklistGroup {
  category: Category;
  title: string;
  items: string[];
}

type ByRegion = Partial<Record<ComplianceRegion, (string | false)[]>>;

/** The items for a region, falling back to the general list. */
function pick(region: ComplianceRegion, items: ByRegion): (string | false)[] {
  return items[region] ?? items.global ?? [];
}

function group(category: Category, title: string, items: (string | false | null | undefined)[]): ChecklistGroup {
  const label = CATEGORIES.find((c) => c.value === category)?.label ?? category;
  return { category, title: `${label}: ${title}`, items: items.filter((x): x is string => Boolean(x)) };
}

function business(i: ComplianceInput): ChecklistGroup[] {
  const r = i.region;
  const entityItems: ByRegion =
    i.entity === "sole"
      ? {
          india: ["Open a current bank account in the business name and keep personal and business money separate", "Consider a Udyam (MSME) registration if it suits your business", "Register under the state Shops and Establishments Act where it applies to your premises"],
          us: ["Register your business name (DBA) with the state or county if you trade under a name other than your own", "Open a separate business bank account", "Get an Employer Identification Number (EIN) if you hire staff or want to avoid using your Social Security number"],
          uk: ["Register as self-employed with HMRC", "Open a separate business bank account"],
          global: ["Register your business with the local authority where this is required", "Open a separate business bank account"],
        }
      : i.entity === "partnership"
        ? {
            india: [
              "Sign a partnership deed on the correct stamp paper and keep the signed original safely",
              "Register the firm with the Registrar of Firms (optional, but an unregistered firm has limits on suing)",
              "For an LLP, file the LLP agreement with the Registrar within 30 days of incorporation",
              "Obtain a PAN for the firm and open a current bank account in its name",
            ],
            us: ["Sign a written partnership or operating agreement", "Register the partnership with your state where required and get an EIN", "File the partnership tax return and issue partner tax forms each year"],
            uk: ["Register the partnership with HMRC and each partner for Self Assessment", "Keep a signed partnership agreement", "File the partnership tax return each year"],
            global: ["Sign a written partnership agreement", "Register the partnership where local law requires it"],
          }
        : {
            india: [
              "Keep the certificate of incorporation, MOA and AOA safely, and maintain the statutory registers",
              "Hold the first board meeting and appoint the first auditor within 30 days of incorporation",
              "Obtain PAN and TAN for the company and open a current bank account",
              "Hold board and shareholder meetings, and keep minutes, as the Companies Act, 2013 requires",
              "File the annual financial statements and the annual return with the Registrar of Companies on time",
            ],
            us: ["Get an Employer Identification Number (EIN) from the IRS and keep your articles, bylaws or operating agreement, and meeting minutes up to date", "Keep a registered agent in each state where you are registered", "File the state annual or biennial report and pay the franchise or annual fee on time"],
            uk: ["File the confirmation statement and annual accounts with Companies House on time", "Keep the statutory registers and your Persons with Significant Control information up to date", "Register for Corporation Tax and file the company tax return"],
            eu: ["Keep the company registry entry, articles and beneficial owner information up to date", "File annual accounts with the national registry on time"],
            global: ["Keep your incorporation documents, registers and minutes up to date", "File annual returns and accounts on time"],
          };
  const licensing: ByRegion = {
    india: [
      "Check whether GST registration is required (turnover threshold, inter-state sales or selling through e-commerce platforms) and register if so",
      "Get any sector or local licenses you need, such as a trade license, FSSAI for food, or an Importer-Exporter Code",
      "Register for professional tax where your state charges it",
    ],
    us: ["Get the federal, state and local business licenses and permits that your industry and location require", "Register for a sales tax permit in each state where you must collect sales tax", "Check whether you need to report beneficial ownership or other state filings for your entity type"],
    uk: ["Register for VAT if your taxable turnover is above the threshold, or earlier by choice", "Register as an employer with HMRC for PAYE if you employ anyone", "Check whether your industry needs a license, permit or regulator registration"],
    eu: ["Register for VAT in your country and check the One Stop Shop scheme for cross-border sales to consumers", "Check whether your industry needs a license, permit or regulator registration"],
    global: ["Register for the taxes that apply to your business, such as VAT, GST or sales tax", "Get the licenses and permits that your industry and location require"],
  };
  const tax: ByRegion = {
    india: [
      "Keep proper books of account and issue valid tax invoices",
      "File GST returns on time if you are registered",
      "Deduct TDS where the law requires it and file the TDS returns",
      "File your income tax return by the due date, and pay advance tax if it applies",
    ],
    us: [
      "Pay estimated federal and state income tax each quarter if you expect to owe it",
      "File federal and state tax returns on time",
      "Collect and remit sales tax where you have to",
      i.contractors && "Collect a Form W-9 from each contractor and issue Forms 1099 where required",
      "Keep tax records for the period the IRS and your state require",
    ],
    uk: ["Keep complete business records, as HMRC requires, and keep them for the required period", "File VAT returns on time if you are VAT registered", "File your Self Assessment or Corporation Tax return and pay tax on time"],
    eu: ["Keep accounting records and invoices that meet national rules", "File VAT returns on time and issue compliant invoices", "File your annual corporate or income tax return on time"],
    global: ["Keep accurate accounting records and invoices", "File tax returns and pay tax on time", "Keep records for the period your tax authority requires"],
  };
  const contracts: string[] = [
    "Use written contracts with customers, suppliers and partners",
    "Keep signed copies in one place and track renewal and expiry dates",
    "Review your insurance each year: general liability, professional indemnity, property, and cyber cover where it fits",
    "Protect your brand: register your trademarks and domain names, and keep them renewed",
  ];
  const ecommerce: ByRegion = {
    india: [
      "Show your business name, address, contact details and a Grievance Officer on your site, as the Consumer Protection (E-Commerce) Rules, 2020 require",
      "Show the total price, including taxes, before the customer pays",
      "Publish clear terms of sale, shipping, return and refund policies",
      "For packaged goods, include the declarations that the Legal Metrology rules require, such as MRP and net quantity",
    ],
    us: [
      "Publish clear terms of sale, shipping, return and refund policies",
      "Follow the FTC rules on advertising and online endorsements, and disclose affiliate or sponsored content",
      i.subscriptions && "If you sell subscriptions, follow the federal and state automatic-renewal rules on disclosure, consent and easy cancellation",
      "Ship within the time you promise, or give customers a chance to cancel",
    ],
    uk: [
      "Give customers the pre-contract information that the Consumer Contracts Regulations require",
      "Offer the 14-day cancellation right for distance sales, with the legal exceptions",
      "Publish clear terms of sale, delivery, return and refund policies",
      i.subscriptions && "Make subscription terms, renewals and cancellation clear before the customer pays",
    ],
    eu: [
      "Give consumers the pre-contract information and the 14-day right of withdrawal that EU consumer law requires",
      "Publish clear terms of sale, delivery, return and refund policies",
      "Show your business identity and contact details on your site",
    ],
    global: ["Publish clear terms of sale, shipping, return and refund policies", "Show your business name, contact details and total prices, including taxes", "Make advertising truthful and disclose affiliate or sponsored content"],
  };

  return [
    group("business", "Registration and licenses", [...pick(r, entityItems), ...pick(r, licensing), "Keep a list of all registration numbers and renewal dates in one place"]),
    group("business", "Tax and accounting", pick(r, tax)),
    group("business", "Contracts, insurance and brand", contracts),
    i.ecommerce ? group("business", "Selling to consumers online", pick(r, ecommerce)) : group("business", "", []),
  ].filter((g) => g.items.length > 0);
}

function hr(i: ComplianceInput): ChecklistGroup[] {
  const r = i.region;
  const groups: ChecklistGroup[] = [];
  if (i.employees) {
    const hiring: ByRegion = {
      india: [
        "Give each employee a written appointment letter or employment agreement before they join",
        "Collect identity, address, education and previous employment documents, and keep a personnel file",
        "Enroll eligible employees for provident fund and ESI where these apply, and collect their nomination forms",
        "Display the labor-law notices and keep the registers that your state Shops and Establishments Act requires",
      ],
      us: [
        "Give each employee a written offer or employment agreement before they start",
        "Complete Form I-9 within three business days of the start date and keep it on file",
        "Collect Form W-4 and state withholding forms, and report new hires to your state as required",
        "Classify each role correctly as exempt or non-exempt for overtime",
        "Post the federal and state labor-law notices, and buy workers' compensation insurance where your state requires it",
        "Register for state unemployment insurance",
      ],
      uk: [
        "Check and copy right-to-work documents before employment starts",
        "Give each worker a written statement of employment particulars on or before their first day",
        "Register as an employer with HMRC and run payroll through PAYE",
        "Take out employers' liability insurance, which is a legal requirement for most employers",
        "Enroll eligible workers in a workplace pension under automatic enrollment",
      ],
      eu: ["Give each employee a written contract that meets local law", "Register employees with social security and tax authorities", "Provide the information about working conditions that local law requires"],
      global: ["Give each employee a written contract that meets local law", "Register employees with the tax and social security authorities", "Keep a personnel file for each employee"],
    };
    const pay: ByRegion = {
      india: [
        "Pay at least the minimum wages that apply in your state for each category of work",
        "Deposit provident fund and ESI contributions and the TDS on salaries by the due dates",
        "Issue payslips and keep wage and attendance records",
        "Pay gratuity and statutory bonus where the law applies",
      ],
      us: [
        "Pay at least the federal, state and local minimum wage, and overtime where it is due",
        "Withhold and deposit payroll taxes on time, and file the quarterly and annual payroll returns",
        "Keep payroll and time records for the period the law requires",
        "Provide the leave that the law requires, such as sick leave and family and medical leave where they apply",
      ],
      uk: [
        "Pay at least the National Minimum Wage or National Living Wage",
        "Report pay and deductions to HMRC each pay day through your payroll software",
        "Provide statutory sick pay, holiday pay and family leave pay",
        "Keep payroll records for the period HMRC requires",
      ],
      eu: ["Pay at least the minimum wage that applies and pay on time", "Withhold and pay income tax and social security contributions", "Provide the statutory leave and sick pay that local law requires"],
      global: ["Pay at least the minimum wage and pay on time", "Withhold and pay payroll taxes and social contributions", "Provide the statutory leave that local law requires", "Keep payroll records for the required period"],
    };
    const conduct: ByRegion = {
      india: [
        "If you have 10 or more employees, constitute an Internal Complaints Committee under the POSH Act, display its details and file its annual report",
        "Hold regular awareness sessions on preventing sexual harassment",
        "Keep written policies on conduct, leave, grievances and discipline, and have staff acknowledge them",
      ],
      us: [
        "Adopt written anti-discrimination and anti-harassment policies with a way to complain",
        "Provide harassment-prevention training where your state requires it",
        "Keep written policies on conduct, leave, grievances and discipline, and have staff acknowledge them",
      ],
      uk: [
        "Take reasonable steps to prevent sexual harassment of your staff, and keep an anti-harassment policy",
        "Have a written grievance and disciplinary procedure that follows the ACAS Code of Practice",
        "Keep written policies on conduct, leave and equality, and have staff acknowledge them",
      ],
      eu: ["Adopt a written anti-discrimination and anti-harassment policy with a way to complain", "Keep written policies on conduct, leave, grievances and discipline"],
      global: ["Adopt a written anti-discrimination and anti-harassment policy with a way to complain", "Keep written policies on conduct, leave, grievances and discipline, and have staff acknowledge them"],
    };
    groups.push(group("hr", "Hiring and onboarding", pick(r, hiring)));
    groups.push(group("hr", "Pay, leave and records", pick(r, pay)));
    groups.push(group("hr", "Conduct and a safe workplace", [...pick(r, conduct), "Provide a safe workplace and a way to report accidents and hazards", "Run an offboarding checklist: collect equipment, remove access the same day, pay final dues and give the required documents"]));
  }
  if (i.contractors) {
    groups.push(
      group("hr", "Contractors and freelancers", [
        "Classify each worker correctly as an employee or an independent contractor, based on how the work is really done",
        "Use a written contractor agreement that covers scope, payment, confidentiality and ownership of the work",
        r === "india" && "Collect the contractor's PAN, GST details where relevant, and deduct TDS where it applies",
        r === "us" && "Collect a Form W-9 before the first payment and issue Form 1099 where required",
        r === "uk" && "Check the off-payroll working rules (IR35) if you use contractors through their own companies",
        "Keep invoices and payment records for every contractor",
      ]),
    );
  }
  if (i.remote && (i.employees || i.contractors)) {
    groups.push(
      group("hr", "Remote team", [
        "Write down the remote-work rules: hours, equipment, expenses and security",
        "Check the tax, employment and data-protection effects of staff who work from another state or country",
        "Make sure remote staff have a safe workspace and know how to report problems",
      ]),
    );
  }
  return groups;
}

function data(i: ComplianceInput): ChecklistGroup[] {
  const r = i.region;
  if (!i.personalData && !i.website) return [];
  const foundations: ByRegion = {
    india: [
      "Prepare for the Digital Personal Data Protection Act, 2023: give a clear notice when you ask for consent, and keep a record of consent",
      "Set up a way to handle access, correction, erasure and grievance requests, and name a contact for grievances",
      "Check whether you could be a Significant Data Fiduciary, which carries extra duties",
      "Follow the Information Technology Act, 2000 and its rules on reasonable security practices",
    ],
    us: [
      "Check which state privacy laws apply to you, including California's CCPA and CPRA and the other state laws, based on their thresholds",
      "Honor opt-out requests and opt-out preference signals such as Global Privacy Control where the law requires it",
      "Publish a privacy policy that meets California's online privacy law if you collect personal information from Californians",
    ],
    uk: [
      "Identify your lawful basis for each way you use personal data",
      "Register with the ICO and pay the data protection fee, unless you are exempt",
      "Keep a record of processing activities, and do a data protection impact assessment for high-risk processing",
      "Check whether you need to appoint a Data Protection Officer",
    ],
    eu: [
      "Identify your lawful basis for each way you use personal data",
      "Keep a record of processing activities where the GDPR requires it",
      "Check whether you need to appoint a Data Protection Officer, and do a data protection impact assessment for high-risk processing",
      "Put standard contractual clauses or another valid mechanism in place before sending personal data outside the EEA",
    ],
    global: ["Find out which privacy laws apply to the people whose data you handle", "Identify your lawful basis or consent for each use of personal data"],
  };
  const groups: ChecklistGroup[] = [
    group("data", "Privacy foundations", [
      "Map the personal data you collect: what it is, why you collect it, where it is stored and who can see it",
      "Publish a clear privacy policy and link it from every page and form that collects personal data",
      "Collect only the data you need and set how long you keep each type",
      "Get and record consent where it is needed, and make withdrawing it as easy as giving it",
      ...pick(r, foundations),
    ]),
    group("data", "Individual rights and breaches", [
      "Set up a process to answer access, correction, deletion and opt-out requests within the legal deadline",
      "Write a data breach response plan that says who decides, who to notify and how fast, for example 72 hours to notify the regulator under the GDPR",
      "Practice the breach plan once a year with a simple walk-through",
      "Keep a log of security incidents and near misses",
    ]),
  ];
  if (i.website) {
    const marketing: ByRegion = {
      india: ["Follow the TRAI rules for commercial SMS and calls, including registration and do-not-disturb checks", "Include an unsubscribe link in marketing emails and honor it promptly"],
      us: ["Follow CAN-SPAM: truthful headers, a postal address and an unsubscribe link in marketing emails, honored within 10 business days", "Get consent before marketing texts and calls, as the TCPA requires"],
      uk: ["Get consent for electronic marketing as the PECR and UK GDPR require, and include an easy unsubscribe"],
      eu: ["Get consent for electronic marketing as the ePrivacy rules and GDPR require, and include an easy unsubscribe"],
      global: ["Get consent for marketing messages where the law requires it, and include an easy unsubscribe"],
    };
    const cookies: string =
      r === "uk" || r === "eu" ? "Show a cookie banner and block non-essential cookies and trackers until the visitor consents" : "Describe your cookies and trackers in your privacy policy and let visitors opt out where the law requires it";
    groups.push(group("data", "Website, cookies and marketing", [cookies, "Review analytics, advertising pixels and social plugins for personal data they collect, and disclose them", ...pick(r, marketing)]));
  }
  if (i.children) {
    const kids: ByRegion = {
      india: ["Get verifiable parental consent before processing the personal data of anyone under 18", "Do not track children or show them targeted advertising"],
      us: ["Get verifiable parental consent before collecting personal information from children under 13, as COPPA requires", "Check state laws on minors' data and online safety"],
      uk: ["Follow the ICO Age Appropriate Design Code if children are likely to use your service", "Get parental consent where children are below the age of digital consent"],
      eu: ["Get parental consent where children are below the age of digital consent in each country you serve", "Do not profile children for marketing"],
      global: ["Find out the age of consent for data collection in each country you serve, and get parental consent below it", "Do not track children or show them targeted advertising"],
    };
    groups.push(group("data", "Children's data", pick(r, kids)));
  }
  if (i.cloud || i.employees || i.contractors) {
    groups.push(
      group("data", "Vendors and processors", [
        "List every vendor that handles personal data for you, such as hosting, email, payments, analytics and support tools",
        "Sign a data processing agreement with each vendor that handles personal data on your behalf",
        "Check where each vendor stores data and what security assurances it provides",
        "Review the vendor list once a year and remove vendors you no longer use",
      ]),
    );
  }
  return groups;
}

function security(i: ComplianceInput): ChecklistGroup[] {
  const groups: ChecklistGroup[] = [
    group("security", "Accounts and access", [
      "Turn on multi-factor authentication for email, banking, cloud and admin accounts",
      "Use a password manager and a different password for every account, and share no accounts",
      "Give people the least access they need and review who has access every quarter",
      (i.employees || i.contractors) && "Remove a person's access on the day they leave",
    ]),
    group("security", "Devices and software", [
      "Keep operating systems, browsers, apps and plugins up to date, with automatic updates switched on",
      "Encrypt laptops and phones, set a screen lock, and enable remote wipe for lost devices",
      "Install endpoint protection and keep the firewall on",
      (i.employees || i.contractors) && "Keep an inventory of the devices and software your team uses",
      i.remote && "Require a VPN or secure remote access for staff who work away from the office",
    ]),
    group("security", "Backups and recovery", [
      "Back up business-critical data regularly, keeping three copies on two kinds of storage with one off-site",
      "Test restoring from a backup at least once a year",
      "Write a short incident response and business continuity plan with names and phone numbers",
    ]),
  ];
  if (i.payments) {
    groups.push(
      group("security", "Taking payments", [
        "Use a payment provider that is PCI DSS compliant, and complete the right PCI DSS self-assessment questionnaire each year if you accept cards",
        "Prefer a hosted checkout or payment link so card numbers never touch your own servers, and never store card security codes",
        "Monitor orders and payments for fraud, and keep a process for chargebacks",
      ]),
    );
  }
  if (i.software || i.cloud) {
    groups.push(
      group("security", "Software and cloud", [
        i.software && "Scan your dependencies for known vulnerabilities and patch them promptly",
        i.software && "Use code review, and keep passwords, keys and tokens out of source code",
        i.software && "Run vulnerability scans or a penetration test on customer-facing applications at least once a year",
        i.software && "Limit and log administrator access to production systems",
        i.cloud && "Check your cloud settings for public storage, open ports and over-broad permissions",
        i.cloud && "Turn on audit logs for your cloud and SaaS tools, and review the third-party apps that have access to your accounts",
        "Log and monitor security events, and decide who responds to alerts",
      ]),
    );
  }
  if (i.employees || i.contractors) {
    groups.push(
      group("security", "People", [
        "Give new staff security training when they join and refresh it every year",
        "Run a phishing awareness exercise and make it easy to report suspicious emails",
        "Hold contractors and vendors to the same security rules, and have them sign confidentiality terms",
      ]),
    );
  }
  return groups;
}

/** The checklist groups for the chosen region, business traits and categories. */
export function buildComplianceChecklist(i: ComplianceInput): ChecklistGroup[] {
  const all: ChecklistGroup[] = [];
  if (i.categories.includes("business")) all.push(...business(i));
  if (i.categories.includes("hr")) all.push(...hr(i));
  if (i.categories.includes("data")) all.push(...data(i));
  if (i.categories.includes("security")) all.push(...security(i));
  return all.filter((g) => g.items.length > 0);
}

export function countItems(groups: ChecklistGroup[]): number {
  return groups.reduce((s, g) => s + g.items.length, 0);
}
