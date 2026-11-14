/** Red-flag checklists for common scams in India, with official ways to verify. Reviewed November 2026. */

export interface Flag {
  id: string;
  text: string;
  /** On its own this almost always means a scam. */
  severe?: boolean;
}

export interface Link {
  label: string;
  url: string;
  how: string;
}

export interface ScamType {
  id: string;
  name: string;
  flags: Flag[];
  verify: Link[];
  truth: string;
}

const L = {
  sebiInter: { label: "SEBI registered intermediaries", url: "https://www.sebi.gov.in/intermediaries.html", how: "Search the adviser, research analyst or broker by name or registration number." },
  sebiCheck: { label: "SEBI Check (verify UPI ID / bank account)", url: "https://www.sebi.gov.in", how: "Registered brokers and advisers collect money only through UPI IDs ending in @valid. Check a UPI ID or bank account with SEBI Check on the SEBI website before paying." },
  nse: { label: "NSE: check a trading member", url: "https://www.nseindia.com", how: "Use \"Check trading member\" and the list of unauthorised entities under Investor warnings." },
  rbi: { label: "RBI Alert List and regulated entities", url: "https://www.rbi.org.in", how: "Search \"Alert List\" for unauthorised forex trading apps, and the NBFC list or the digital lending apps list to check a lender." },
  chakshu: { label: "Sanchar Saathi – Chakshu", url: "https://sancharsaathi.gov.in", how: "Report the suspicious call, SMS or WhatsApp number. You can also see all SIMs issued in your name." },
  ncrp: { label: "National Cyber Crime Reporting Portal", url: "https://cybercrime.gov.in", how: "Report a fraud or attempted fraud. For money already lost, call 1930 immediately." },
  mca: { label: "MCA company search", url: "https://www.mca.gov.in", how: "Check that the company really exists, its directors and registered address." },
  india: { label: "India Post / courier official sites", url: "https://www.indiapost.gov.in", how: "Track the parcel yourself with the tracking number on the official website, not via a link sent to you." },
} satisfies Record<string, Link>;

export const SCAMS: ScamType[] = [
  {
    id: "investment",
    name: "Stock tips, trading or crypto group / app",
    flags: [
      { id: "guaranteed", text: "Guaranteed or very high returns (e.g. 5% a week, double in a month)", severe: true },
      { id: "group", text: "You were added to a WhatsApp/Telegram group with \"experts\" and many people posting profits" },
      { id: "app-link", text: "You must install an app from a link (APK) or a website, not from your broker", severe: true },
      { id: "personal-acc", text: "Money goes to a person's or random company's bank account/UPI, not a SEBI-registered broker", severe: true },
      { id: "withdraw-fee", text: "To withdraw your profit you must first pay a tax, fee or \"unlock\" charge", severe: true },
      { id: "ipo-quota", text: "Special \"institutional\" or IPO allotment quota offered only to group members" },
      { id: "celebrity", text: "Uses a famous investor's or news anchor's name or video" },
      { id: "hurry", text: "Pressure to invest quickly before the offer \"closes\"" },
    ],
    verify: [L.sebiInter, L.sebiCheck, L.nse, L.rbi],
    truth: "Registered advisers cannot promise returns, and genuine brokers never ask you to pay into a personal account. Dashboards in fake apps show made-up profits.",
  },
  {
    id: "job",
    name: "Part-time job / task (like, review, rate hotels)",
    flags: [
      { id: "easy-money", text: "Paid for liking videos, rating hotels or writing reviews, with a small first payment" },
      { id: "prepaid-task", text: "Later tasks need you to deposit money first (\"merchant task\", \"prepaid task\")", severe: true },
      { id: "telegram", text: "Work happens on Telegram/WhatsApp with a \"receptionist\" or \"mentor\"" },
      { id: "negative", text: "Your balance goes \"negative\" or is frozen until you pay more", severe: true },
      { id: "no-interview", text: "No interview, offer letter or real company address" },
    ],
    verify: [L.mca, L.ncrp, L.chakshu],
    truth: "Real jobs never ask you to pay to work. The first small payment is bait to win your trust.",
  },
  {
    id: "loan",
    name: "Instant loan app",
    flags: [
      { id: "contacts", text: "App asks for access to your contacts, photos or gallery", severe: true },
      { id: "no-nbfc", text: "No bank or RBI-registered NBFC named as the lender" },
      { id: "short", text: "Very short repayment (7–15 days) with a large \"processing fee\" cut upfront" },
      { id: "threat", text: "Threats, abusive calls or morphed photos sent to your contacts", severe: true },
      { id: "apk", text: "App installed from a link, not from the Play Store" },
    ],
    verify: [L.rbi, L.ncrp],
    truth: "Lenders regulated by RBI must name the bank or NBFC behind the app, show the full cost upfront and may not access your contacts or harass you.",
  },
  {
    id: "kyc",
    name: "KYC update, electricity bill, bank or reward points message",
    flags: [
      { id: "link", text: "SMS/WhatsApp with a link to \"update KYC\", \"avoid disconnection\" or \"redeem points\"" },
      { id: "otp", text: "Asks for an OTP, PIN, CVV or password", severe: true },
      { id: "screen", text: "Asks you to install AnyDesk, TeamViewer, QuickSupport or another app", severe: true },
      { id: "apk-file", text: "Sends an .apk file (e.g. \"SBI_Reward.apk\")", severe: true },
      { id: "tonight", text: "Says your account or connection will be blocked tonight" },
    ],
    verify: [L.chakshu, L.ncrp],
    truth: "Banks and power companies never ask for OTPs or remote-access apps and do not send .apk files.",
  },
  {
    id: "digital-arrest",
    name: "\"Digital arrest\" / police, CBI, ED, customs call",
    flags: [
      { id: "video", text: "Video call from people in uniform or a \"police station\" background", severe: true },
      { id: "case", text: "Claims your Aadhaar, SIM or parcel is linked to drugs, money laundering or a crime" },
      { id: "stay", text: "Tells you not to disconnect or tell anyone, and to stay on camera", severe: true },
      { id: "transfer", text: "Asks you to transfer money for \"verification\" or to a \"safe RBI account\"", severe: true },
    ],
    verify: [L.chakshu, L.ncrp],
    truth: "There is no such thing as a \"digital arrest\" in Indian law. No agency questions or arrests anyone over a video call or asks for money to clear your name.",
  },
  {
    id: "parcel",
    name: "Courier / parcel / customs",
    flags: [
      { id: "fee", text: "Pay a small fee or customs duty through a link to release a parcel", severe: true },
      { id: "unknown", text: "Parcel you never ordered, or one \"from abroad\" for you" },
      { id: "press", text: "Automated call asks you to \"press 9\" to talk to an executive" },
    ],
    verify: [L.india, L.chakshu],
    truth: "Check deliveries only on the courier's official site with your own tracking number.",
  },
  {
    id: "seller",
    name: "Buying or selling online (OLX, Marketplace)",
    flags: [
      { id: "qr-receive", text: "Buyer sends a QR code or payment request for you to \"receive\" money", severe: true },
      { id: "army", text: "Claims to be in the army/CRPF and asks for advance or \"transport\" payment" },
      { id: "advance", text: "Seller wants full advance and refuses to meet or video-call with the item" },
      { id: "fake-screenshot", text: "Shows a payment screenshot but money is not in your bank statement" },
    ],
    verify: [L.ncrp, L.chakshu],
    truth: "You never need to scan a QR code or enter a UPI PIN to receive money.",
  },
  {
    id: "prize",
    name: "Lottery, prize, KBC or gift",
    flags: [
      { id: "won", text: "You won a lottery or contest you never entered", severe: true },
      { id: "tax-first", text: "Pay tax, GST or processing fee to receive the prize", severe: true },
      { id: "photo", text: "Uses a celebrity's photo or a TV show's logo" },
    ],
    verify: [L.ncrp, L.chakshu],
    truth: "Genuine prizes never require you to pay first.",
  },
];

export type Risk = "none" | "caution" | "likely" | "scam";

export function assess(type: ScamType, ticked: ReadonlySet<string>): { risk: Risk; count: number; severe: number } {
  const hits = type.flags.filter((f) => ticked.has(f.id));
  const severe = hits.filter((f) => f.severe).length;
  const count = hits.length;
  const risk: Risk = severe > 0 ? "scam" : count >= 2 ? "likely" : count === 1 ? "caution" : "none";
  return { risk, count, severe };
}
