import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-002",
  slug: "split-pdf",
  studio: "pdf",
  name: "Split PDF",
  title: "Split PDF – By Page, Range, Every N Pages or File Size",
  description:
    "Split a PDF into separate files: every page, every N pages, custom page ranges or parts under a size limit. Preview the parts, then download a ZIP.",
  category: "Split",
  priority: "P0",
  icon: "Scissors",
  keywords: ["split pdf", "split pdf by pages", "split pdf into multiple files", "separate pdf pages", "split pdf by size", "split pdf every page", "pdf splitter"],
  intro:
    "Split PDF breaks one document into several smaller PDFs. Make one file per page, cut the document every N pages, type your own ranges such as 1-3, 4-10, 11-, or let the tool pack pages into parts that stay under a file-size limit for email or upload portals. Thumbnails show which pages land in which part before you split, and everything runs in your browser.",
  howTo: [
    "Drop a PDF into the box; page thumbnails appear as it loads.",
    "Choose how to split: every page, every N pages, custom ranges or by file size.",
    "For custom ranges, type ranges like 1-3, 4-8, 9- or click a page to start a new part there.",
    "Check the colored part numbers on the thumbnails, then click Split PDF.",
    "Download each part or all of them as one ZIP file.",
  ],
  faq: [
    {
      q: "How does splitting by file size work?",
      a: "The tool fills each part with as many consecutive pages as fit under your limit, measuring the real saved size of each candidate part. A single page that is larger than the limit on its own is saved as its own file and marked in the results.",
    },
    {
      q: "Can the custom ranges overlap or skip pages?",
      a: "Yes. Each comma-separated range becomes one file, so 1-5, 3-8 creates two files that share pages 3 to 5, and pages you leave out are simply not exported. Keywords like odd, even and last also work.",
    },
    {
      q: "Is the quality of the pages reduced?",
      a: "No. Pages are copied exactly as they are, so text stays selectable and images keep their original resolution. Nothing is re-rendered or recompressed.",
    },
    {
      q: "Are bookmarks and form fields kept in the parts?",
      a: "Page content, images, links and annotations are copied. The document's bookmark outline and interactive form structure belong to the whole original file and are not rebuilt in the split parts. The title and author are copied to every part.",
    },
    {
      q: "Are my files uploaded?",
      a: "No. The PDF is read and split by your browser on your own device, so confidential documents never leave your computer.",
    },
  ],
  examples: [
    {
      title: "Email-sized parts",
      body: "A 38 MB scanned report split “By file size” with a 10 MB limit becomes four parts of roughly 9–10 MB each, every one small enough for most email attachments.",
    },
  ],
  privacy: "local",
});
