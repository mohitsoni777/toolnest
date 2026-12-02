import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-004",
  slug: "delete-pages",
  studio: "pdf",
  name: "Delete PDF Pages",
  title: "Delete Pages from PDF – Remove Pages Online with Undo",
  description:
    "Remove unwanted pages from a PDF: click thumbnails or type ranges to mark pages, undo any change, then download the shorter PDF. No upload needed.",
  category: "Pages",
  priority: "P0",
  icon: "FileMinus",
  keywords: ["delete pages from pdf", "remove pages from pdf", "pdf page remover", "delete blank pages pdf", "remove pdf pages online", "cut pages out of pdf"],
  intro:
    "Delete Pages removes the pages you don't need, such as blank scans, cover sheets or outdated sections, and saves a shorter copy of your PDF. Mark pages by clicking thumbnails or typing ranges, step back with Undo and Redo, and keep the rest of the document intact: bookmarks, links, form fields and document information of the remaining pages are preserved.",
  howTo: [
    "Drop a PDF into the box; thumbnails of every page appear.",
    "Click each page you want to remove (shift-click marks a whole run), or type ranges like 2, 5-7 in the box.",
    "Use Undo and Redo (or Ctrl+Z / Ctrl+Shift+Z) if you mark the wrong page.",
    "Click Delete pages and download the new PDF.",
  ],
  faq: [
    {
      q: "Can I undo a mistake?",
      a: "Yes. Every mark and unmark is recorded, so Undo and Redo (Ctrl+Z and Ctrl+Shift+Z, or Cmd on a Mac) step through your changes. Your original file is never modified, so you can always start over.",
    },
    {
      q: "Is the deleted content really removed from the file?",
      a: "Yes. Removed pages are taken out of the page tree and any objects only they used, such as images and fonts, are dropped from the saved file, which usually makes it smaller.",
    },
    {
      q: "Are bookmarks and form fields kept?",
      a: "The document is edited in place, so bookmarks, links, form fields and metadata of the remaining pages stay. Bookmarks that pointed to a deleted page will no longer lead anywhere.",
    },
    {
      q: "Why can't I delete every page?",
      a: "A PDF must contain at least one page, so the tool asks you to keep at least one. To discard the whole document, simply delete the file.",
    },
  ],
  examples: [
    {
      title: "Remove blank scan pages",
      body: "In a six-page scan with blanks on pages 2 and 5, select those two thumbnails for removal. The saved PDF contains the original pages 1, 3, 4 and 6.",
    },
  ],
  privacy: "local",
});
