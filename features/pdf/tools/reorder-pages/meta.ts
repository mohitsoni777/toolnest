import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-006",
  slug: "reorder-pages",
  studio: "pdf",
  name: "Reorder PDF Pages",
  title: "Reorder PDF Pages – Drag and Drop to Rearrange, with Undo",
  description:
    "Rearrange PDF pages by dragging thumbnails. Move several selected pages at once, reverse or collate duplex scans, undo any step, then save.",
  category: "Pages",
  priority: "P0",
  icon: "ArrowDownUp",
  keywords: ["reorder pdf pages", "rearrange pdf pages", "change page order pdf", "move pages in pdf", "sort pdf pages", "drag and drop pdf pages", "collate scanned pages"],
  intro:
    "Reorder Pages lets you put a PDF's pages in the order you want. Drag thumbnails to new positions, select several pages and move them together, or use one-click orders: reverse the document, put odd pages before even ones, or collate a two-sided scan that came out as all fronts followed by all backs. Every step can be undone, and the saved file keeps its bookmarks, links and form fields.",
  howTo: [
    "Drop a PDF into the box and wait for the page thumbnails.",
    "Drag a thumbnail to its new position (on touch screens, press and hold first).",
    "To move several pages together, click them to select, then drag one of them or use Move to start / end.",
    "Use Undo, Redo or Original order if needed, then click Save new order.",
  ],
  faq: [
    {
      q: "Can I move several pages at once?",
      a: "Yes. Select pages by clicking them (shift-click selects a run), then drag any selected page: all selected pages move together and keep their order. The Earlier, Later, Move to start and Move to end buttons work on the selection too.",
    },
    {
      q: "How do I fix a two-sided scan?",
      a: "If your scanner produced all front sides first and then all back sides, use “Collate duplex scan”. It interleaves the first and second half; the back sides are usually in reverse order when the stack was flipped, which this option accounts for. “Interleave halves” keeps the backs in order.",
    },
    {
      q: "Can I use the keyboard?",
      a: "Yes. Tab to a page's move handle, press Space or Enter to pick it up, move it with the arrow keys and press Space or Enter to drop it. Ctrl+Z and Ctrl+Shift+Z undo and redo.",
    },
    {
      q: "Does reordering change anything else?",
      a: "No. Only the page order changes. Page content, bookmarks, links, form fields and document information are kept, because the pages are rearranged inside the original document rather than copied.",
    },
  ],
  examples: [
    {
      title: "Put a scanned cover back at the front",
      body: "If a five-page scan has the cover at the end, drag the fifth thumbnail ahead of the first. The saved order is 5, 1, 2, 3, 4.",
    },
  ],
  privacy: "local",
});
