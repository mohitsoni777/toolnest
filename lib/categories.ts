export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  iconName: string;
  color: string;
  toolCount: number;
}

export const CATEGORIES: Category[] = [
  {
    id: "pdf",
    slug: "pdf",
    name: "PDF & Document Studio",
    description: "Merge, split, compress, rotate, extract, watermark, convert, and protect PDF documents 100% locally.",
    iconName: "FileSpreadsheet",
    color: "from-red-500/20 to-orange-500/20 text-red-500 border-red-500/30",
    toolCount: 100,
  },
  {
    id: "developer",
    slug: "developer",
    name: "Developer Tools",
    description: "Format, validate, decode, encode, and debug code snippets, JSON, JWT, Regex, and hashes locally in browser.",
    iconName: "Code2",
    color: "from-blue-500/20 to-indigo-500/20 text-blue-500 border-blue-500/30",
    toolCount: 14,
  },
  {
    id: "text",
    slug: "text",
    name: "Text & Writing",
    description: "Word counters, case converters, markdown editors, and typography tools to refine your text.",
    iconName: "FileText",
    color: "from-emerald-500/20 to-teal-500/20 text-emerald-500 border-emerald-500/30",
    toolCount: 10,
  },
  {
    id: "color-css",
    slug: "color-css",
    name: "Color & CSS",
    description: "Color pickers, gradient generators, box-shadow builders, and CSS generators for modern web designers.",
    iconName: "Palette",
    color: "from-purple-500/20 to-pink-500/20 text-purple-500 border-purple-500/30",
    toolCount: 12,
  },
  {
    id: "converters",
    slug: "converters",
    name: "Converters & Calculators",
    description: "Unit conversions, financial loan calculators, mortgage estimators, and numeric tools.",
    iconName: "Calculator",
    color: "from-amber-500/20 to-orange-500/20 text-amber-500 border-amber-500/30",
    toolCount: 8,
  },
  {
    id: "security",
    slug: "security",
    name: "Security & Encryption",
    description: "Privacy-first password generators, hash calculators, and client-side encryption utilities.",
    iconName: "ShieldCheck",
    color: "from-red-500/20 to-rose-500/20 text-rose-500 border-rose-500/30",
    toolCount: 6,
  },
  {
    id: "media",
    slug: "media",
    name: "Image & Media",
    description: "Browser-based image processing, cropping, compression, and SVG optimizations.",
    iconName: "Image",
    color: "from-cyan-500/20 to-blue-500/20 text-cyan-500 border-cyan-500/30",
    toolCount: 8,
  },
];
