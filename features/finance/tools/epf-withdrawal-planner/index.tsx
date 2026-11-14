"use client";

import { CalculatorTool, bool, num, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { Segmented } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { formatCurrency } from "@/lib/format";
import { MIN_WITHDRAWAL, growth, plan, type Plan, type Problem, type Reason } from "./logic";

type Lang = "en" | "hi";

const T = {
  en: {
    balance: "Total EPF balance",
    balanceHint: "Employee + employer share + interest, from your EPFO passbook",
    months: "Total EPF membership",
    monthsHint: "All jobs added together, if you transferred old PF accounts",
    reason: "Why do you need the money?",
    employed: "I am still working in a PF-covered job",
    used: "Times already withdrawn for this reason",
    usedHintFy: "In this financial year (April–March)",
    usedHint: "Since 29 June 2026, when the new scheme started",
    need: "Amount you need",
    needHint: "Leave 0 to see the maximum",
    years: "Years left until retirement (58)",
    rate: "EPF interest rate",
    reasons: {
      illness: "Illness / medical treatment (self or family)",
      education: "Education (self or children)",
      marriage: "Marriage (self, children, siblings)",
      housing: "House: buy, build, plot, home-loan repayment or repair",
      special: "Special circumstances (calamity, lockout, disability…)",
      exit: "Left job before 12 months of membership",
    } as Record<Reason, string>,
    yes: "You can withdraw",
    no: "Not allowed right now",
    max: "Maximum you can withdraw",
    apply: "Amount to apply for",
    locked: "Must stay in the account (25%)",
    left: "Times left for this reason",
    noLimit: "No fixed limit",
    after: "Balance after withdrawal",
    cost: "Value lost at retirement",
    costHint: (y: number) => `what this amount would grow to in ${y} years`,
    shortfall: "Not covered by EPF",
    chart: "Your EPF balance until retirement (no new contributions)",
    withoutW: "If you don't withdraw",
    withW: "After this withdrawal",
    problem: (p: Problem, fmt: (n: number) => string) => {
      switch (p.code) {
        case "balance": return "Enter your EPF balance.";
        case "months": return `You need at least ${p.need} months of EPF membership; you have ${p.have}. Wait ${p.need - p.have} more month(s), or if you have left your job choose the last reason.`;
        case "exit-employed": return "This route is only for members who have left their job. Untick 'still working' if you have left.";
        case "limit": return p.per === "financial-year" ? `You have used both (${p.limit}) withdrawals allowed this financial year. You can apply again after 1 April.` : `You have used all ${p.limit} withdrawals allowed for this reason during your membership.`;
        case "min-withdrawal": return `The smallest withdrawal allowed is ${fmt(MIN_WITHDRAWAL)}, but only ${fmt(p.eligible)} can be withdrawn from this balance.`;
      }
    },
    steps: (pl: Plan, fmt: (n: number) => string) => [
      `25% of your balance (${fmt(pl.minBalance)}) must always stay in your account.`,
      `The rest, ${fmt(pl.eligibleBalance)}, is your eligible balance. For this reason you can take up to 100% of it: ${fmt(pl.maxWithdrawal)}.`,
    ],
    how: [
      "Apply online on the EPFO Member e-Sewa portal or the UMANG app: Online Services → Claim (Form-31, 19, 10C & 10D).",
      "Your UAN must be active, with Aadhaar, PAN and bank account (KYC) linked and verified.",
      "Pick the matching purpose, enter the amount and confirm with the Aadhaar OTP. Keep a bill, admission letter, wedding card or property papers ready in case EPFO asks.",
      "Rules from the EPF Scheme, 2026 (effective 29 June 2026), as reported in July 2026. Reports differ on some details, so confirm the limits on epfindia.gov.in before you apply.",
    ],
  },
  hi: {
    balance: "कुल EPF बैलेंस",
    balanceHint: "कर्मचारी + नियोक्ता हिस्सा + ब्याज (EPFO पासबुक से)",
    months: "कुल EPF सदस्यता",
    monthsHint: "पुराने PF खाते ट्रांसफर किए हों तो सभी नौकरियों को जोड़ें",
    reason: "पैसा किसलिए चाहिए?",
    employed: "मैं अभी भी PF वाली नौकरी में हूँ",
    used: "इस कारण से पहले कितनी बार निकाला",
    usedHintFy: "इस वित्त वर्ष में (अप्रैल–मार्च)",
    usedHint: "29 जून 2026 से, जब नई योजना शुरू हुई",
    need: "आपको कितनी रकम चाहिए",
    needHint: "अधिकतम देखने के लिए 0 छोड़ दें",
    years: "रिटायरमेंट (58) में बचे साल",
    rate: "EPF ब्याज दर",
    reasons: {
      illness: "बीमारी / इलाज (खुद या परिवार)",
      education: "पढ़ाई (खुद या बच्चे)",
      marriage: "शादी (खुद, बच्चे, भाई-बहन)",
      housing: "घर: खरीद, निर्माण, प्लॉट, होम-लोन चुकाना या मरम्मत",
      special: "विशेष परिस्थिति (आपदा, तालाबंदी, विकलांगता…)",
      exit: "12 महीने से पहले नौकरी छोड़ी",
    } as Record<Reason, string>,
    yes: "आप पैसा निकाल सकते हैं",
    no: "अभी निकासी की अनुमति नहीं",
    max: "अधिकतम निकासी",
    apply: "आवेदन की रकम",
    locked: "खाते में रहना ज़रूरी (25%)",
    left: "इस कारण से बची निकासी",
    noLimit: "कोई तय सीमा नहीं",
    after: "निकासी के बाद बैलेंस",
    cost: "रिटायरमेंट पर होने वाला नुकसान",
    costHint: (y: number) => `यह रकम ${y} साल में इतनी बढ़ जाती`,
    shortfall: "EPF से पूरा नहीं होगा",
    chart: "रिटायरमेंट तक आपका EPF बैलेंस (नया योगदान शामिल नहीं)",
    withoutW: "अगर न निकालें",
    withW: "इस निकासी के बाद",
    problem: (p: Problem, fmt: (n: number) => string) => {
      switch (p.code) {
        case "balance": return "अपना EPF बैलेंस डालें।";
        case "months": return `कम से कम ${p.need} महीने की EPF सदस्यता चाहिए; आपकी ${p.have} महीने है। ${p.need - p.have} महीने और रुकें, या नौकरी छोड़ दी है तो आख़िरी कारण चुनें।`;
        case "exit-employed": return "यह विकल्प सिर्फ़ नौकरी छोड़ चुके सदस्यों के लिए है। अगर नौकरी छोड़ दी है तो 'अभी भी नौकरी में' का निशान हटाएँ।";
        case "limit": return p.per === "financial-year" ? `इस वित्त वर्ष की दोनों (${p.limit}) निकासी हो चुकी हैं। 1 अप्रैल के बाद फिर आवेदन करें।` : `इस कारण के लिए सदस्यता में मिलने वाली सभी ${p.limit} निकासी हो चुकी हैं।`;
        case "min-withdrawal": return `कम से कम ${fmt(MIN_WITHDRAWAL)} निकाले जा सकते हैं, पर इस बैलेंस से सिर्फ़ ${fmt(p.eligible)} निकल सकते हैं।`;
      }
    },
    steps: (pl: Plan, fmt: (n: number) => string) => [
      `आपके बैलेंस का 25% (${fmt(pl.minBalance)}) हमेशा खाते में रहना चाहिए।`,
      `बाकी ${fmt(pl.eligibleBalance)} आपका योग्य बैलेंस है। इस कारण से आप इसका 100% तक निकाल सकते हैं: ${fmt(pl.maxWithdrawal)}।`,
    ],
    how: [
      "EPFO Member e-Sewa पोर्टल या UMANG ऐप पर ऑनलाइन आवेदन करें: Online Services → Claim (Form-31, 19, 10C & 10D)।",
      "आपका UAN चालू हो और आधार, PAN व बैंक खाता (KYC) जुड़े और सत्यापित हों।",
      "सही कारण चुनें, रकम डालें और आधार OTP से पुष्टि करें। बिल, दाख़िला पत्र, शादी का कार्ड या संपत्ति के काग़ज़ तैयार रखें।",
      "नियम EPF योजना, 2026 (29 जून 2026 से लागू) के अनुसार, जुलाई 2026 की रिपोर्टों से। कुछ बातों पर रिपोर्टें अलग हैं, इसलिए आवेदन से पहले epfindia.gov.in पर सीमा जाँच लें।",
    ],
  },
};

function makeFields(lang: Lang): FieldDef[] {
  const t = T[lang];
  const reasons = Object.entries(t.reasons).map(([value, label]) => ({ value, label }));
  return [
    { type: "number", key: "balance", label: t.balance, hint: t.balanceHint, default: 400000, min: 0, prefix: "₹", width: "full" },
    { type: "select", key: "reason", label: t.reason, options: reasons, default: "education", width: "full" },
    { type: "number", key: "months", label: t.months, hint: t.monthsHint, default: 36, min: 0, max: 600, suffix: lang === "hi" ? "महीने" : "months" },
    { type: "number", key: "used", label: t.used, default: 0, min: 0, max: 50, hint: t.usedHint, showIf: (v) => str(v, "reason") !== "special" && str(v, "reason") !== "exit" },
    { type: "number", key: "usedFy", label: t.used, default: 0, min: 0, max: 50, hint: t.usedHintFy, showIf: (v) => str(v, "reason") === "special" },
    { type: "number", key: "need", label: t.need, hint: t.needHint, default: 0, min: 0, prefix: "₹" },
    { type: "toggle", key: "employed", label: t.employed, default: true, width: "full" },
    { type: "number", key: "years", label: t.years, default: 20, min: 0, max: 50 },
    { type: "number", key: "rate", label: t.rate, default: 8.25, min: 0, max: 20, step: 0.05, suffix: "%" },
  ];
}

function makeCompute(lang: Lang) {
  const t = T[lang];
  return (v: Values & { currency: string }): CalcResult => {
    const reason = str(v, "reason") as Reason;
    const fmt = (n: number) => formatCurrency(n, "INR", { decimals: 0 });
    const years = num(v, "years");
    const p = plan({
      balance: num(v, "balance"),
      months: num(v, "months"),
      reason,
      used: reason === "special" ? num(v, "usedFy") : num(v, "used"),
      need: num(v, "need"),
      employed: bool(v, "employed"),
      yearsToRetire: years,
      rate: num(v, "rate"),
    });
    const g = growth(num(v, "balance"), p.suggested, num(v, "rate"), years);
    const outputs: CalcResult["outputs"] = [
      { label: p.allowed ? t.apply : t.no, value: p.suggested, format: "currency", highlight: true, hint: p.allowed ? t.yes : undefined },
      { label: t.max, value: p.maxWithdrawal, format: "currency" },
      { label: t.locked, value: p.minBalance, format: "currency" },
      { label: t.left, value: p.timesLeft === null ? t.noLimit : p.timesLeft, format: p.timesLeft === null ? "text" : "integer" },
      { label: t.after, value: p.balanceAfter, format: "currency" },
    ];
    if (p.allowed && years > 0) outputs.push({ label: t.cost, value: p.retirementCost, format: "currency", hint: t.costHint(years) });
    if (p.shortfall > 0) outputs.push({ label: t.shortfall, value: p.shortfall, format: "currency" });
    return {
      outputs,
      warning: p.problems.length ? p.problems.map((x) => t.problem(x, fmt)).join(" ") : undefined,
      steps: t.steps(p, fmt),
      charts:
        p.allowed && p.suggested > 0 && years > 0
          ? [
              {
                type: "line",
                title: t.chart,
                format: "currency",
                labels: g.map((r) => (lang === "hi" ? `${r.year} साल` : `Y${r.year}`)),
                series: [
                  { name: t.withoutW, values: g.map((r) => r.without) },
                  { name: t.withW, values: g.map((r) => r.with) },
                ],
              },
            ]
          : undefined,
      notes: t.how,
    };
  };
}

export default function EpfWithdrawalPlanner() {
  const [lang, setLang] = useLocalStorageState<Lang>("toolnest:epf-withdrawal-planner:lang", "en");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Segmented
          aria-label="Language / भाषा"
          value={lang}
          onChange={(x) => setLang(x as Lang)}
          options={[
            { value: "en", label: "English" },
            { value: "hi", label: "हिंदी" },
          ]}
        />
      </div>
      <CalculatorTool key={lang} fields={makeFields(lang)} compute={makeCompute(lang)} currency="INR" lockCurrency storageKey="epf-withdrawal-planner" />
    </div>
  );
}
