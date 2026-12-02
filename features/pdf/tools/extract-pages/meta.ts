import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-003",
  slug: "extract-pages",
  studio: "pdf",
  name: "Extract PDF Pages",
  title: "Extract Pages from PDF – Pick Pages Visually, Save a New PDF",
  description:
    "Pick pages from a PDF by clicking thumbnails or typing ranges, then save them as a new PDF or as one file per page. Fast, private and free.",
  category: "Pages",
  priority: "P0",
  icon: "FileOutput",
  keywords: ["extract pages from pdf", "pdf page extractor", "save pages of pdf", "select pages from pdf", "extract pdf pages online", "copy pages from pdf"],
  intro:
    "Extract Pages copies the pages you choose into a new PDF without changing the original. Click thumbnails to pick pages, shift-click to select a run, or type ranges like 2-5, 9 and keywords such as odd or even. Save the selection as one document or as separate single-page files, and preview any page at full size first.",
  howTo: [
    "Drop a PDF into the box and wait for the page thumbnails.",
    "Click the pages you want (shift-click selects everything between two pages), or type ranges in the Pages box.",
    "Use the magnifier on a thumbnail to check a page at full size.",
    "Choose one combined PDF or one file per page.",
    "Click Extract and download the result.",
  ],
  faq: [
    {
      q: "Does extracting pages change my original PDF?",
      a: "No. The selected pages are copied into a brand-new file and the original stays exactly as it was on your device.",
    },
    {
      q: "In what order are the pages saved?",
      a: "Pages are saved in their original document order, no matter in which order you clicked them. To change the order afterwards, use the Reorder Pages tool.",
    },
    {
      q: "Will the extracted pages keep their quality?",
      a: "Yes. Page content is copied as-is: text stays selectable and searchable, and images keep their original resolution because nothing is re-rendered.",
    },
    {
      q: "What page ranges can I type?",
      a: "Single pages and ranges separated by commas, such as 1-3, 7, 10-. A range without an end runs to the last page, and the words odd, even, all and last also work.",
    },
  ],
  examples: [
    {
      title: "Save a chapter from a report",
      body: "For pages 4 through 7 and the appendix on page 12, enter 4-7,12. Choose one combined PDF to get a five-page extract in the original order.",
    },
  ],
  privacy: "local",
});
