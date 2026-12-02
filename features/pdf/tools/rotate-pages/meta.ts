import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-005",
  slug: "rotate-pages",
  studio: "pdf",
  name: "Rotate PDF Pages",
  title: "Rotate PDF Pages – 90°, 180°, 270° or Any Custom Angle",
  description:
    "Rotate all or selected PDF pages by 90°, 180° or 270°, or straighten scans with a custom angle. See every change on the thumbnails before saving.",
  category: "Pages",
  priority: "P0",
  icon: "RotateCw",
  keywords: ["rotate pdf", "rotate pdf pages", "rotate pdf 90 degrees", "turn pdf page", "rotate single page in pdf", "straighten scanned pdf", "rotate pdf permanently"],
  intro:
    "Rotate Pages fixes sideways and upside-down pages. Turn every page or only the ones you select by 90°, 180° or 270° and the change is saved permanently in the PDF, so it opens the right way in every reader. For slightly crooked scans you can also enter a custom angle such as 2.5°; those pages are redrawn at the new angle, either scaled to fit the original page size or on a larger page.",
  howTo: [
    "Drop a PDF into the box and wait for the thumbnails.",
    "Use the ↺ and ↻ buttons on a thumbnail to turn that page, or select pages and use the toolbar.",
    "For crooked scans, enter a custom angle and apply it to the selected pages.",
    "Check the thumbnails (Undo and Redo are available), then click Save rotated PDF.",
  ],
  faq: [
    {
      q: "Is the rotation permanent?",
      a: "Yes. Right-angle turns are written into each page's rotation setting, which every PDF reader respects, so the pages open the right way everywhere. The page content itself is not re-rendered, so quality is unchanged.",
    },
    {
      q: "How do custom angles work?",
      a: "PDF pages can only be turned in 90° steps, so a page with a custom angle is redrawn onto a new page. Text and vector graphics stay sharp and selectable; choose whether the content shrinks to fit the original page size or the page grows to fit the rotated content.",
    },
    {
      q: "What happens to links on custom-angle pages?",
      a: "Because those pages are redrawn, their clickable links, comments and form fields are not carried over. Pages turned by 90°, 180° or 270° keep everything.",
    },
    {
      q: "Can I rotate only some pages?",
      a: "Yes. Click thumbnails to select pages (shift-click for a run), or type ranges like 2-4, 7 or keywords such as even, then rotate just those. With nothing selected, the toolbar rotates all pages.",
    },
  ],
  examples: [
    {
      title: "Fix one sideways page",
      body: "If page 3 of a report is sideways, select that page and rotate it 90° in the direction that makes the text upright. Check the thumbnail before saving.",
    },
  ],
  privacy: "local",
});
