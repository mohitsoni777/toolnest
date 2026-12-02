import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-009",
  slug: "page-number-generator",
  studio: "pdf",
  name: "Add Page Numbers to PDF",
  title: "Add Page Numbers to PDF – Header or Footer, Page X of Y",
  description:
    "Add page numbers to a PDF in the header or footer: Page X of Y, Roman numerals, custom labels, any font and size, skip the cover. Live preview.",
  category: "Editing",
  priority: "P0",
  icon: "Hash",
  keywords: ["add page numbers to pdf", "pdf page numbering", "number pdf pages", "page x of y pdf", "pdf header footer page numbers", "bates numbering pdf", "roman numeral page numbers"],
  intro:
    "Page Number Generator stamps page numbers onto an existing PDF. Put them in the header or footer, left, centered, right or mirrored for printed books, and choose a format such as 1, Page 1 or Page 1 of 12, a Roman or letter style, or your own label with {n} and {total}. You can start at any number, skip cover pages, pick a built-in or uploaded font, and check every setting on a live preview before saving.",
  howTo: [
    "Drop a PDF into the box.",
    "Choose header or footer, the alignment and the label format.",
    "Set the first number and, if needed, the pages to number (for example 2- to skip a cover).",
    "Pick the font, size, color and distance from the edge while watching the preview.",
    "Click Add page numbers and download the numbered PDF.",
  ],
  faq: [
    {
      q: "What does {total} count?",
      a: "{total} is the last number that will be printed. Numbering pages 2–10 starting at 1 gives “Page 1 of 9”; starting at 2 instead gives “Page 2 of 10”, matching the physical page count.",
    },
    {
      q: "Can I use a different font or another language?",
      a: "The built-in fonts (Helvetica, Times, Courier) cover Western European characters. For other scripts or a brand font, choose “Upload a font” and pick a .ttf or .otf file; only the characters you use are embedded.",
    },
    {
      q: "Do numbers appear correctly on rotated or landscape pages?",
      a: "Yes. Positions are calculated from what you see on screen, so on a landscape or rotated page the number still sits at the visual top or bottom, upright and readable.",
    },
    {
      q: "What do the outside and inside alignments do?",
      a: "They mirror the position on facing pages for printed books: outside puts odd page numbers on the right and even ones on the left, inside does the opposite.",
    },
    {
      q: "Is my document uploaded?",
      a: "No. The numbers are drawn into the PDF by your browser, so the file never leaves your device.",
    },
  ],
  examples: [
    {
      title: "Number a report after the cover",
      body: "For a six-page report, choose pages 2-6 and start numbering at 1. The cover stays unnumbered and the five report pages receive labels 1 through 5.",
    },
  ],
  privacy: "local",
});
