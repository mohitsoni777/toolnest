import { availableTools, toolsByStudio } from "@/lib/catalog";
import type { ToolMeta } from "@/types/tool";

// Tools used together for the same task, including tasks that span categories.
const workflows = [
  ["pdf/merge-pdf", "pdf/split-pdf", "pdf/extract-pages", "pdf/reorder-pages", "pdf/delete-pages"],
  ["pdf/rotate-pages", "pdf/crop-pdf", "pdf/reorder-pages", "pdf/page-number-generator", "pdf/add-watermark"],
  ["pdf/compress-pdf", "pdf/merge-pdf", "pdf/pdf-metadata-viewer", "pdf/remove-pdf-metadata"],
  ["pdf/remove-pdf-metadata", "pdf/pdf-metadata-viewer", "pdf/unlock-pdf", "image/image-metadata-viewer"],
  ["converter/publisher-to-powerpoint", "pdf/merge-pdf", "pdf/compress-pdf"],
  ["image/image-resizer", "image/image-cropper", "image/image-compressor", "image/webp-converter", "image/image-format-converter"],
  ["image/contrast-adjuster", "image/brightness-adjuster", "image/grayscale-and-monochrome", "image/blur-tool", "image/sharpen-tool"],
  ["image/image-viewer", "image/image-metadata-viewer", "image/image-rotator", "image/image-flipper"],
  ["developer/json-formatter", "developer/json-validator", "developer/json-beautifier", "developer/json-minifier", "developer/json-compare", "developer/json-yaml-converter"],
  ["developer/html-formatter", "developer/html-minifier", "developer/css-formatter", "developer/css-minifier"],
  ["text/word-counter", "text/character-counter", "text/reading-time-calculator", "text/text-statistics"],
  ["text/remove-duplicate-lines", "text/sort-lines", "text/remove-empty-lines", "text/text-cleaner", "text/remove-extra-spaces"],
  ["text/case-converter", "text/capitalize-text", "text/slug-generator", "text/find-and-replace"],
  ["calculator/binary-calculator", "calculator/number-base-converter", "calculator/scientific-calculator"],
  ["calculator/age-calculator", "calculator/date-difference-calculator", "calculator/time-duration-calculator"],
  ["calculator/percentage-calculator", "calculator/fraction-calculator", "calculator/average-calculator", "calculator/basic-calculator"],
  ["finance/emi-calculator", "finance/home-loan-calculator", "finance/loan-calculator", "real-estate/mortgage-calculator", "real-estate/emi-calculator-pro"],
  ["real-estate/property-affordability-calculator", "real-estate/down-payment-calculator", "real-estate/loan-eligibility-calculator", "finance/home-loan-calculator"],
  ["real-estate/property-roi-calculator", "real-estate/rental-yield-calculator", "real-estate/rent-vs-buy-calculator", "real-estate/real-estate-investment-analyzer"],
  ["finance/compound-interest-calculator", "finance/simple-interest-calculator", "finance/fd-calculator", "finance/sip-calculator"],
  ["finance/budget-planner", "finance/savings-goal-calculator", "finance/retirement-calculator", "finance/inflation-calculator"],
  ["agriculture/area-unit-converter", "agriculture/land-area-calculator", "real-estate/area-conversion-calculator", "agriculture/seed-rate-calculator", "agriculture/crop-yield-calculator"],
  ["health/bmr-calculator", "health/tdee-calculator", "health/calorie-deficit-calculator", "calculator/bmr-calculator"],
  ["health/bmi-calculator", "calculator/bmi-calculator", "health/body-fat-percentage-calculator"],
  ["health/workout-planner", "health/exercise-library", "health/one-rep-max-calculator"],
  ["legal/nda-generator", "legal/freelance-agreement-builder", "legal/service-agreement-builder", "legal/contract-template-generator"],
  ["legal/privacy-policy-generator", "legal/terms-and-conditions-generator", "legal/disclaimer-generator", "legal/refund-policy-generator"],
  ["legal/offer-letter-generator", "legal/employment-agreement-template", "legal/business-policy-generator"],
  ["fraud-help/is-this-a-scam", "fraud-help/cyber-fraud-money-back", "fraud-help/frozen-bank-account-help"],
];

const byPath = new Map(availableTools.map((tool) => [`${tool.studio}/${tool.slug}`, tool]));

export function relatedTools(tool: ToolMeta): ToolMeta[] {
  const path = `${tool.studio}/${tool.slug}`;
  const related = new Set<ToolMeta>();
  for (const workflow of workflows) {
    if (!workflow.includes(path)) continue;
    for (const candidate of workflow) {
      const other = byPath.get(candidate);
      if (other && other.id !== tool.id) related.add(other);
    }
  }
  for (const other of toolsByStudio[tool.studio] ?? []) {
    if (other.id !== tool.id && other.category === tool.category) related.add(other);
  }
  return Array.from(related).slice(0, 6);
}
