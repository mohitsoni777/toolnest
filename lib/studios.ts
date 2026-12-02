export interface StudioInfo {
  slug: string;
  name: string;
  /** Spec ID prefix, e.g. "PDF" for PDF-001. */
  prefix: string;
  /** Search-facing heading for a published category. */
  searchTitle?: string;
  /** One sentence for cards and meta descriptions. */
  description: string;
  /** Lucide icon name. */
  icon: string;
  /** Tailwind color family used only for the studio icon. */
  accent: Accent;
  /** Spec file in docs/08_STANDARD_TOOLS. */
  specFile: string;
}

export type Accent =
  | "red" | "orange" | "amber" | "lime" | "green" | "emerald" | "teal" | "cyan"
  | "sky" | "blue" | "indigo" | "violet" | "purple" | "fuchsia" | "pink" | "rose"
  | "slate" | "zinc" | "stone";

export const STUDIOS: StudioInfo[] = [
  { slug: "pdf", name: "PDF Studio", searchTitle: "Free Online PDF Tools", prefix: "PDF", icon: "FileText", accent: "red", specFile: "pdf_studio.md",
    description: "Merge or split PDFs, remove or reorder pages, add page numbers, watermark documents and compress files in your browser." },
  { slug: "image", name: "Image Studio", searchTitle: "Free Online Image Editing Tools", prefix: "IMG", icon: "Image", accent: "violet", specFile: "Image_Studio.md",
    description: "Resize, crop and compress images, convert JPG, PNG and WebP files, adjust brightness and inspect image metadata." },
  { slug: "text", name: "Text Studio", searchTitle: "Free Online Text Tools", prefix: "TXT", icon: "Type", accent: "slate", specFile: "Text_Studio.md",
    description: "Count words and characters, estimate reading time, change letter case, compare text statistics and clean up lists." },
  { slug: "developer", name: "Developer Studio", searchTitle: "JSON, HTML, CSS and XML Tools", prefix: "DEV", icon: "CodeXml", accent: "blue", specFile: "Developer_Studio.md",
    description: "Format and validate JSON, compare two JSON documents, convert JSON and YAML, and format or minify HTML and CSS." },
  { slug: "dev-productivity", name: "Developer Productivity Studio", prefix: "DEVPRO", icon: "Terminal", accent: "sky", specFile: "Developer_Productivity_Studio.md",
    description: "Utilities for coding, debugging, APIs, databases, DevOps and everyday developer workflow." },
  { slug: "css", name: "CSS & UI Studio", prefix: "CSS", icon: "Paintbrush", accent: "pink", specFile: "CSS_&_UI_Studio.md",
    description: "Generate gradients, shadows, layouts, animations and UI components with live previews and copy-ready CSS." },
  { slug: "color", name: "Color Studio", prefix: "COLOR", icon: "Palette", accent: "fuchsia", specFile: "color_studio.md",
    description: "Pick, convert and mix colors, build palettes and check accessibility contrast." },
  { slug: "converter", name: "Converter Studio", searchTitle: "Publisher File Conversion Tools", prefix: "CONV", icon: "ArrowLeftRight", accent: "teal", specFile: "Converter_Studio.md",
    description: "Convert Microsoft Publisher files to editable PowerPoint slides or PDF using the ToolNest conversion service." },
  { slug: "calculator", name: "Calculator Studio", searchTitle: "Free Online Calculators", prefix: "CALC", icon: "Calculator", accent: "indigo", specFile: "calculator_studio.md",
    description: "Calculate percentages, averages and fractions, compare dates, find time durations and convert numbers between bases." },
  { slug: "finance", name: "Finance Studio", searchTitle: "Loan, Savings and Investment Calculators", prefix: "FIN", icon: "Wallet", accent: "emerald", specFile: "Finance_Studio.md",
    description: "Estimate loan payments, compare simple and compound interest, project savings and plan a monthly budget." },
  { slug: "business", name: "Business Studio", prefix: "BIZ", icon: "Briefcase", accent: "amber", specFile: "Business_Studio.md",
    description: "Planning, pricing, analytics and document tools for founders, freelancers and small businesses." },
  { slug: "marketing", name: "Marketing Studio", prefix: "MKT", icon: "Megaphone", accent: "orange", specFile: "marketing_studio.md",
    description: "Plan campaigns, write copy, calculate ROI and organize content for creators and marketers." },
  { slug: "seo", name: "SEO Studio", prefix: "SEO", icon: "SearchCheck", accent: "green", specFile: "seo.studio.md",
    description: "Meta tags, schema markup, sitemaps, keyword and content tools that help pages rank." },
  { slug: "social", name: "Social Media Studio", prefix: "SOCIAL", icon: "Share2", accent: "rose", specFile: "social-media-studio.md",
    description: "Plan posts, write captions and hashtags, and track growth across social platforms." },
  { slug: "legal", name: "Legal & Documentation Studio", searchTitle: "Legal Document Templates and Generators", prefix: "LEGAL", icon: "Scale", accent: "stone", specFile: "Legal_&_Documentation_Studio.md",
    description: "Prepare drafts of NDAs, service agreements, offer letters, privacy policies and refund policies, and organize documents for review." },
  { slug: "productivity", name: "Productivity Studio", prefix: "PROD", icon: "ListChecks", accent: "cyan", specFile: "Productivity_Studio.md",
    description: "Planners, timers, trackers and organizers that help you focus and get things done." },
  { slug: "fraud-help", name: "Fraud Help (India)", searchTitle: "Online Fraud Help in India", prefix: "FRD", icon: "ShieldAlert", accent: "rose", specFile: "",
    description: "Find reporting steps after an online payment scam, prepare a message to your bank or review the warning signs in a suspicious offer." },
  { slug: "security", name: "Security Studio", prefix: "SEC", icon: "ShieldCheck", accent: "emerald", specFile: "Security_Studio.md",
    description: "Passwords, hashes, encryption, tokens and privacy checks, all computed locally." },
  { slug: "education", name: "Education Studio", prefix: "EDU", icon: "GraduationCap", accent: "blue", specFile: "Education_Studio.md",
    description: "Study planners, grade calculators, flashcards, quizzes and research tools for students and teachers." },
  { slug: "health", name: "Health & Fitness Studio", searchTitle: "Fitness and Nutrition Calculators", prefix: "HEALTH", icon: "HeartPulse", accent: "red", specFile: "Health_&_Fitness_Studio.md",
    description: "Estimate daily energy and protein needs, calculate a one-rep max, explore exercises and build a workout plan." },
  { slug: "real-estate", name: "Real Estate Studio", searchTitle: "Property and Mortgage Calculators", prefix: "REAL", icon: "Building2", accent: "amber", specFile: "Real_Estate_Studio.md",
    description: "Compare home prices, estimate mortgage payments and down payments, or work out rental yield and renovation costs." },
  { slug: "agriculture", name: "Agriculture Studio", searchTitle: "Farm Area, Seed Rate and Crop Yield Calculators", prefix: "AGRI", icon: "Sprout", accent: "green", specFile: "agriculture-studio.md",
    description: "Measure field area, convert land units, estimate seed quantities and project crop yield for a field." },
  { slug: "automotive", name: "Automotive Studio", prefix: "AUTO", icon: "Car", accent: "zinc", specFile: "automotive-studio.md",
    description: "Fuel, mileage, EV, maintenance, ownership cost and road-trip tools for vehicles and fleets." },
  { slug: "career", name: "Career & Resume Studio", prefix: "CAREER", icon: "BriefcaseBusiness", accent: "violet", specFile: "career-resume-studio.md",
    description: "Build resumes and cover letters, prepare for interviews and plan your salary and career." },
  { slug: "support", name: "Customer Support Studio", prefix: "SUPPORT", icon: "Headphones", accent: "sky", specFile: "customer-support-studio.md",
    description: "Ticket, SLA, knowledge base and support analytics tools for service teams." },
  { slug: "ecommerce", name: "E-commerce Studio", prefix: "ECOM", icon: "ShoppingCart", accent: "orange", specFile: "ecommerce-studio.md",
    description: "Pricing, margin, marketplace fee, inventory and order tools for online sellers." },
  { slug: "engineering", name: "Engineering Studio", prefix: "ENG", icon: "Cog", accent: "slate", specFile: "engineering-studio.md",
    description: "Mechanical, civil, electrical and fluid engineering calculators and estimators." },
  { slug: "food", name: "Food & Restaurant Studio", prefix: "FOOD", icon: "UtensilsCrossed", accent: "orange", specFile: "food-restaurant-studio.md",
    description: "Recipe scaling, food costing, menu engineering and restaurant operations tools." },
  { slug: "hr", name: "HR Studio", prefix: "HR", icon: "Users", accent: "indigo", specFile: "hr-studio.md",
    description: "Attendance, leave, payroll, recruitment and employee management tools." },
  { slug: "language", name: "Language Learning Studio", prefix: "LANG", icon: "Languages", accent: "teal", specFile: "language-learning-studio.md",
    description: "Vocabulary, grammar, reading, writing and exam practice tools for language learners." },
  { slug: "manufacturing", name: "Manufacturing Studio", prefix: "MFG", icon: "Factory", accent: "stone", specFile: "manufacturing-studio.md",
    description: "Production planning, costing, inventory, quality and lean tools for factories." },
  { slug: "math", name: "Mathematics Studio", prefix: "MATH", icon: "Sigma", accent: "purple", specFile: "mathematics-studio.md",
    description: "Arithmetic, algebra, geometry, trigonometry, calculus and statistics solvers with steps." },
  { slug: "sales", name: "Sales Studio", prefix: "SALES", icon: "TrendingUp", accent: "green", specFile: "sales-studio.md",
    description: "Pipeline, forecasting, commission, quotation and lead tools for sales teams." },
  { slug: "science", name: "Science Studio", prefix: "SCI", icon: "FlaskConical", accent: "cyan", specFile: "science-studio.md",
    description: "Physics, chemistry, biology and lab calculators for students and researchers." },
  { slug: "travel", name: "Travel & Tourism Studio", searchTitle: "Travel Packing List Generator", prefix: "TRAVEL", icon: "Plane", accent: "sky", specFile: "travel-tourism-studio.md",
    description: "Build a packing checklist for your destination, weather and trip length. Adjust quantities, add personal items and print the finished list." },
  { slug: "utility", name: "Utility Studio", prefix: "UTIL", icon: "Wrench", accent: "zinc", specFile: "AI_Free_Utility_Studio.md",
    description: "Everyday browser utilities for files, screens, devices and networks, with no AI and no uploads." },
];

export const STUDIO_BY_SLUG: Record<string, StudioInfo> = Object.fromEntries(
  STUDIOS.map((s) => [s.slug, s]),
);

export function getStudio(slug: string): StudioInfo | undefined {
  return STUDIO_BY_SLUG[slug];
}

/** Full class names so Tailwind can see them. */
export const ACCENT_TEXT: Record<Accent, string> = {
  red: "text-red-600 dark:text-red-400",
  orange: "text-orange-600 dark:text-orange-400",
  amber: "text-amber-600 dark:text-amber-400",
  lime: "text-lime-600 dark:text-lime-400",
  green: "text-green-600 dark:text-green-400",
  emerald: "text-emerald-600 dark:text-emerald-400",
  teal: "text-teal-600 dark:text-teal-400",
  cyan: "text-cyan-600 dark:text-cyan-400",
  sky: "text-sky-600 dark:text-sky-400",
  blue: "text-blue-600 dark:text-blue-400",
  indigo: "text-indigo-600 dark:text-indigo-400",
  violet: "text-violet-600 dark:text-violet-400",
  purple: "text-purple-600 dark:text-purple-400",
  fuchsia: "text-fuchsia-600 dark:text-fuchsia-400",
  pink: "text-pink-600 dark:text-pink-400",
  rose: "text-rose-600 dark:text-rose-400",
  slate: "text-slate-600 dark:text-slate-300",
  zinc: "text-zinc-600 dark:text-zinc-300",
  stone: "text-stone-600 dark:text-stone-300",
};
