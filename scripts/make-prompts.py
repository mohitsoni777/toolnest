#!/usr/bin/env python3
"""Write one assignment file per builder batch: .check/prompt-<batch>.txt

usage: make-prompts.py <batches-json> [batch-id ...]
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

LEGACY = {
    "pdf": "legacy/studios/PdfStudio.tsx",
    "developer": "legacy/studios/DeveloperStudio.tsx",
    "text": "legacy/studios/TextStudio.tsx",
    "color": "legacy/studios/ColorCssStudio.tsx",
    "css": "legacy/studios/ColorCssStudio.tsx",
    "converter": "legacy/studios/ConverterStudio.tsx",
}

NOTES = {
    "utility": "Browser, device, screen and network utilities: use real browser APIs (Screen, Battery, Network Information, MediaDevices for camera/mic tests, Gamepad, Clipboard, Fullscreen, Wake Lock, Vibration, Geolocation, SpeechSynthesis/Recognition). Always feature-detect and explain clearly when an API is unsupported or permission is denied. Network tools may use only the free APIs in the guide (ipify, Cloudflare DNS-over-HTTPS). File utilities via FileTool.",
    "business": "Calculators (break-even, margins, valuation, CAC/LTV, cash flow) with CalculatorTool + charts; planners/trackers with TableTool; documents (business plans, proposals, SOPs, letters) with GeneratorTool producing complete professional documents. Invoices/quotations need a custom line-item editor (qty, rate, tax, discount, totals, currency) with PDF export via pdf-lib or blocksToPdf.",
    "css": "Generators with a live preview and copy-ready CSS (plus Tailwind classes where it makes sense): gradients, shadows, borders, glassmorphism, clip-path, keyframe animations, flexbox/grid playgrounds, typography scales, clamp(), filters, transforms. Preview in a styled div (dynamic inline styles are fine), code in CodeBlock with CopyButton, presets, and input validation.",
    "converter": "Unit conversions: use lib/units (UNIT_CATEGORIES, convertUnit) and add local categories when missing; show a conversion table and the formula. File/format conversions with FileTool (mammoth/docx/pdf-lib for documents, canvas/heic2any/utif2 for images, mediabunny for audio/video — feature-detect WebCodecs and explain when unsupported). Calendars/time zones via Intl (islamic, hebrew, indian, persian, chinese calendars are built in) and date-fns/@date-fns/tz. Encodings (base64, hex, binary, URL, punycode, HTML entities) via TextTool.",
    "dev-productivity": "Formatters/minifiers (prettier/standalone + plugins, terser, csso, sql-formatter — all lazy-loaded), generators (.gitignore, README, LICENSE, Dockerfile, CI YAML, .env, commit messages) as GeneratorTool kind text with mono output, validators (ajv JSON Schema, YAML, cron via cron-parser + cronstrue, regex tester with match highlighting), converters (JSON↔YAML/TOML/CSV/XML, curl→fetch/axios), API helpers (HTTP status reference via ReferenceTool, header builder, JWT via jose). Show precise parse errors with line/column.",
    "developer": "Core developer tools: JSON/XML/HTML/CSS/JS formatters, minifiers and validators, encoders/decoders, JWT, hashes, UUIDs, regex. The spec's ID list is messy in places — read docs/08_STANDARD_TOOLS/Developer_Studio.md carefully and build exactly the IDs assigned to you. Use prettier/standalone, jsonrepair ('fix my JSON'), json5, fast-xml-parser, js-yaml, he, jose, @noble/hashes + spark-md5. Show precise errors with line/column and keep everything keyboard-friendly.",
    "education": "Student and teacher tools: grade/GPA/CGPA calculators (multiple grading systems; Indian CGPA→percentage formulas with a note that universities differ), study planners and timetables (TableTool), flashcards (FlashcardTool with starter decks), quizzes (QuizTool, e.g. generated arithmetic drills), citation generators (APA 7, MLA 9, Chicago, Harvard — exact formatting rules), exam countdowns, note templates. Render math with katex when helpful (lazy, inject the CSS link once).",
    "finance": "Finance calculators with CalculatorTool + charts + schedules (see emi-calculator). Use exact formulas: compound interest, SIP future value (monthly compounding, payments at period start), CAGR, XIRR (Newton's method), NPV/IRR, amortization. Indian tools (GST, income tax, PPF, EPF, HRA, gratuity, TDS) must use current rules: state the financial year and source in a note, keep yearly-changing rates editable, and never present old slabs as current. Default currency INR for India-specific tools, USD otherwise.",
    "health": "Health and fitness calculators citing their formulas: BMI, BMR (Mifflin-St Jeor), TDEE multipliers, body fat (US Navy), ideal weight (Devine/Robinson), heart-rate zones (Karvonen), one-rep max (Epley/Brzycki), macros, water intake, pregnancy due date (Naegele). Metric and imperial units. Add a short 'not medical advice' FAQ answer. Trackers/planners (workout log, meal plan, habits) with TableTool and charts.",
    "image": "Single-image edits with a live preview → ImageTool (render sets the canvas size and draws). Conversions/compression where per-file size matters → FileTool (show before/after size, quality slider, zip for many). Cropping with react-easy-crop and aspect presets. Metadata with exifr (lazy). Pixel effects via canvas filters or ImageData loops (convolution kernels for sharpen/edges). Formats: PNG, JPEG, WebP (AVIF only if canvas.toBlob supports it — check at runtime and say so).",
    "legal": "Mostly GeneratorTool producing complete, professional documents with standard clauses (see nda-generator). Ask for the details that change the document (parties, jurisdiction, dates, amounts, options) and offer optional clauses as toggles. Always set a 'not legal advice' disclaimer. Policies (privacy, terms, refund, cookie, disclaimer) adapt sections to the business type and selected features (cookies, analytics, payments, children, GDPR/CCPA/India DPDP). Organizers/workspaces/checklists: TableTool or ChecklistTool with useful default rows.",
    "productivity": "Timers (Pomodoro, stopwatch, countdown) must compute time from timestamps, not interval counts, and may use the Notification API when permitted. Planners (daily/weekly) via TableTool or custom drag-and-drop with @dnd-kit; kanban boards (@dnd-kit columns, persistence, export); habit trackers (calendar grid, streaks); weighted decision matrix; meeting cost calculator. Everything saved locally and exportable.",
    "real-estate": "Property calculators with CalculatorTool + charts: mortgage/home loan, affordability, rent vs buy (with opportunity cost), rental yield, cap rate, cash-on-cash, ROI, stamp duty and registration (state rates editable with a note), construction cost estimators (area × rate with material breakdown), area converters (lib/units incl. Indian units), property comparison (TableTool).",
    "security": "Everything computed locally with WebCrypto/@noble/hashes: password generator (crypto RNG, entropy shown), passphrase generator (embed a word list of ≥ 1,000 common words), strength checker (@zxcvbn-ts), hash/HMAC generators, AES-GCM text/file encryption with PBKDF2 or scrypt key derivation (standard primitives only — never invent crypto), TOTP (otpauth), JWT (jose), certificate decoder (@peculiar/x509), security header analyzer for pasted headers, CSP builder. Explain limitations honestly.",
    "text": "Text tools mostly via TextTool (see case-converter). Analysis tools (counters, readability, keyword density) use hideOutput + stats + renderExtra tables. Diff with the 'diff' library (side-by-side and inline). Markdown preview via markdownToHtml (sanitized).",
    "agriculture": "Farm calculators with CalculatorTool: land area including Indian units (bigha/biswa vary by state — offer a state selector with documented values plus a custom value), seed rate, fertilizer requirement from soil-test N-P-K using nutrient content of urea/DAP/MOP/SSP, irrigation water requirement (ETc = Kc × ET0), livestock feed, milk yield, farm profit. Planners and logs with TableTool. Weather-based tools may use Open-Meteo (privacy network).",
    "automotive": "Fuel cost and mileage (km/L, L/100km, mpg via lib/units 'fuel'), EV charging cost/time, trip cost splitter, car loan EMI, depreciation, total cost of ownership, maintenance schedules and service logs (TableTool), tyre size calculator (sidewall, diameter, speedometer error), fleet trackers. Fuel prices editable.",
    "calculator": "Mostly CalculatorTool. Every formula needs a logic.test.ts with values verified by hand or from an authoritative source (cite it in a test comment). Never eval() user input; use a safe parser or mathjs (lazy).",
    "career": "Resume builder (structured sections, 2–3 clean templates, live preview, PDF export via pdf-lib layout or print CSS, Word export), cover letter and resignation/reference letter generators (GeneratorTool), interview question banks by role with practice mode (FlashcardTool/QuizTool), salary hike and offer comparison calculators, job application tracker (TableTool), LinkedIn headline/summary builders from templates.",
    "color": "Color tools with chroma-js: converters (HEX/RGB/HSL/HSV/CMYK/LAB/OKLCH), palette generators (harmonies, tints/shades), WCAG contrast checker (+ suggestions to pass), color-blindness simulation (established matrices), gradient builders, Tailwind/Material palette export, image color picker and palette extraction (canvas + median cut). Big swatches, click to copy.",
    "support": "Customer support tools: SLA calculators (business-hours aware), ticket trackers/queues (TableTool with status/priority), canned responses/macros (GeneratorTool kind text), CSAT/NPS/CES calculators with charts, staffing calculator using the real Erlang C formula, knowledge-base article templates, escalation matrices.",
    "ecommerce": "Seller tools: profit/margin/markup, marketplace fee calculators (Amazon, Flipkart, Etsy, Shopify — editable fee defaults with a 'verify current fees' note), volumetric weight (L×W×H ÷ 5000 or 6000), reorder point/EOQ/safety stock, discount and bundle pricing, product description templates, order trackers (TableTool), catalog CSV tools.",
    "engineering": "Engineering calculators with correct formulas, units and worked steps (CalcResult.steps): Ohm's law and power, resistor color codes (visual), voltage divider, beam deflection/bending moments, concrete/brick/steel quantities, pipe flow (Darcy-Weisbach, Hazen-Williams), pump power, gear ratios, torque/power, solar sizing, HVAC basics.",
    "food": "Recipe scaler (parse ingredient lines with quantities and units, scale and convert), food cost and plate cost, menu engineering matrix (stars/plowhorses/puzzles/dogs with chart), inventory and wastage logs (TableTool), restaurant break-even, bill and tip splitter, nutrition calculators with a small embedded nutrient table for common ingredients (cite USDA/IFCT), kitchen unit converter.",
    "hr": "Attendance and leave trackers (TableTool, calendar views), payroll calculators (India CTC→in-hand with editable PF/ESI/professional tax/income-tax assumptions and a note on the new labour codes' 50% wage rule; generic gross→net for other countries with editable rates), recruitment pipeline, interview scorecards, offer/appraisal/experience letters (GeneratorTool), overtime and shift planners, attrition and headcount analytics with charts.",
    "language": "Vocabulary flashcards (FlashcardTool with built-in starter decks), quizzes (QuizTool), grammar drills generated from templates, conjugation tables (embedded data for regular patterns + common irregulars), reading level and word frequency analyzers, writing practice timers, kana/pinyin helpers (wanakana, pinyin-pro), pronunciation via SpeechSynthesis (feature-detect voices), exam prep planners (IELTS/TOEFL/JLPT/DELE) with TableTool.",
    "manufacturing": "OEE, takt/cycle time, capacity planning, production schedules (TableTool + simple Gantt drawn with SVG/divs), BOM cost roll-up, EOQ/reorder point, defect rate/DPMO/sigma level, Pareto charts, SPC control limits (X̄-R with the standard constants table), 5S/Kaizen checklists (ChecklistTool), maintenance logs, cost per unit.",
    "marketing": "ROI/ROAS/CPA/CPC/CPM calculators, campaign planners and content calendars (TableTool), UTM builder, email subject line analyzer (rule-based scoring), ad copy/caption templates (GeneratorTool kind text producing several variations from templates and user inputs — no AI claims), A/B test significance (two-proportion z-test with jstat), funnel calculators with charts, brand/persona builders.",
    "math": "Solvers with steps: arithmetic, fractions, percentages, algebra (linear, quadratic, systems — show steps), matrices (mathjs, lazy), calculus (derivatives via mathjs/algebrite, numeric integration), trigonometry with triangle solvers and SVG diagrams, statistics (simple-statistics, jstat), probability, number theory (primes, GCD/LCM, factorization). Render formulas with katex (lazy, inject CSS once). Logic tests with known answers for every solver.",
    "pdf": "Use lib/pdf: getPdfLib() to create/edit, openPdf/renderPage/pdfThumbnails/extractPdfText to read and render. Reuse helpers from features/pdf/_shared/pdf-p0-1/ by importing them (never edit that folder). Password-protected inputs: use @cantoo/pdf-lib with the user's password. Conversions to Office formats can't keep perfect layout in a browser — produce the best honest result (e.g. text + images to .docx via docx) and say so.",
    "sales": "Commission calculators (tiers, accelerators), quota and pipeline coverage, win rate, weighted pipeline forecast, quotation/proposal generators (custom line items + PDF), lead scoring builders, CRM-style trackers (TableTool), discount impact, CLV, funnel charts.",
    "science": "Correct constants (CODATA 2018) and units. Physics (kinematics, forces, energy, waves, optics, electricity), chemistry (molar mass by parsing formulas with an embedded periodic table, stoichiometry, dilution C1V1=C2V2, pH, gas laws, half-life), biology (Punnett squares, Hardy-Weinberg, serial dilutions, cell counts), earth science (suncalc). Show steps and units; logic tests with textbook values.",
    "seo": "SEO tools that work without fetching other sites: meta/OG/Twitter tag generators with live SERP and social previews, schema.org JSON-LD generators (Article, FAQPage, Product, LocalBusiness, BreadcrumbList, Organization — valid per schema.org), robots.txt and sitemap.xml generators, hreflang builder, keyword density/readability for pasted text (compromise, stopword), title/description pixel-width checkers, redirect/.htaccess generators, on-page analyzers for pasted HTML (headings, alt text, links). DNS lookups via Cloudflare DoH are allowed.",
    "social": "Content calendars and post planners (TableTool), caption and hashtag generators (template-based, platform limits), per-platform character counters, bio generators, engagement rate and growth calculators with charts, best-time planners, platform image size reference + resizer (canvas), thread splitters, link-in-bio page builder (exports HTML).",
    "travel": "Trip budget planners and expense splitters (TableTool with currency; live rates from api.frankfurter.app allowed with manual fallback), day-by-day itinerary builders (print/export), time zone converters and jet-lag planners (Intl time zones), visa/document checklists (ChecklistTool), road-trip fuel calculators, insurance comparison tables. packing-checklist-generator already exists — make other packing tools clearly distinct.",
}


def built_slugs(studio):
    d = os.path.join(ROOT, "features", studio, "tools")
    if not os.path.isdir(d):
        return []
    return sorted(x for x in os.listdir(d) if os.path.exists(os.path.join(d, x, "meta.ts")) and os.path.exists(os.path.join(d, x, "index.tsx")))


def prompt(b):
    s = b["studio"]
    mine = {t["slug"] for t in b["tools"]}
    done = [x for x in built_slugs(s) if x not in mine]
    built_note = f"\nAlready built in this studio (don't duplicate them; make yours clearly distinct): {', '.join(done)}.\n" if done else ""
    tools = "\n".join(
        f"- {t['id']} | slug: {t['slug']} | {t['name']} | category: {t['category'] or '(none)'} | {t['priority']}" for t in b["tools"]
    )
    only = ",".join(t["slug"] for t in b["tools"])
    legacy = f"\nExisting implementations of some of these tools are in {LEGACY[s]} — read it and port/improve its logic where it applies.\n" if s in LEGACY else ""
    return f"""You are a ToolNest builder. Batch id: {b['id']}. Studio: {b['name']} (slug "{s}"). Spec file: docs/08_STANDARD_TOOLS/{b['file']}.
Project root (always use absolute paths): /Users/ibm/Documents/Projects/react/my-app

1. Read /Users/ibm/Documents/Projects/react/my-app/docs/AGENT_BUILD_GUIDE.md completely, then the six reference tools it lists (read their files), then skim one or two finished tools in features/{s}/tools/ so your tools match the studio's style.
   An earlier builder may have been interrupted while working on some of your tools: if a tool folder below already exists, read what is there and complete it (keep what is good) instead of starting over.
2. Build every tool below, fully and to the guide's quality bar, in this order. For each, first read its section in the spec file (search for the ID).
{tools}
{legacy}{built_note}
Studio notes: {NOTES.get(s, '')}

Your folders: features/{s}/tools/<slug>/ for the slugs above, and features/{s}/_shared/{b['id']}/ if several of your tools share code. Other _shared folders in this studio belong to earlier batches: you may import from them, but never modify them. Other builders are working in this repository at the same time (some in this same studio) — never touch anything else, never run npm/next/git.
Verify as you go with: npx tsx scripts/check-studio.ts {s} --only <slugs you just built>
Finish with a full run that must be all ✓:
npx tsx scripts/check-studio.ts {s} --only {only}
Then reply with the final report described in section 10 of the guide.
"""


def main():
    batches = json.load(open(sys.argv[1]))
    wanted = set(sys.argv[2:])
    n = 0
    for b in batches:
        if wanted and b["id"] not in wanted:
            continue
        open(os.path.join(ROOT, ".check", f"prompt-{b['id']}.txt"), "w").write(prompt(b))
        n += 1
    print(f"wrote {n} prompt files")


if __name__ == "__main__":
    main()
