import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-012",
  slug: "crop-pdf",
  studio: "pdf",
  name: "Crop PDF",
  title: "Crop PDF – Trim Margins on All or Selected Pages",
  description:
    "Crop PDF pages by dragging a box or typing margins in mm. Detect white margins automatically and apply the crop to all pages or only selected ones.",
  category: "Editing",
  priority: "P0",
  icon: "Crop",
  keywords: ["crop pdf", "crop pdf pages", "trim pdf margins", "remove white margins pdf", "crop pdf online", "resize pdf page area", "cut pdf margins"],
  intro:
    "Crop PDF trims the visible area of your pages, for example to remove wide white margins, scanner borders or printer marks, or to focus on part of a slide. Drag the crop box over a page preview or type exact margins in millimetres, let Detect margins find the printed area for you, and apply the same crop to every page or only to the pages you select.",
  howTo: [
    "Drop a PDF into the box.",
    "Drag the blue box or its handles on the page preview, or type the top, bottom, left and right margins.",
    "Click Detect margins to fit the box around the printed content automatically.",
    "Choose All pages or Selected pages, then click Crop and download the result.",
  ],
  faq: [
    {
      q: "Is the cropped-away content deleted?",
      a: "No. Cropping changes the page's visible area (its CropBox and, by default, its page size), so readers and printers no longer show the outside part, but that content is still stored in the file. Don't rely on cropping to hide confidential information.",
    },
    {
      q: "What does “Also change the page size” do?",
      a: "With it on, both the visible area and the page size (MediaBox) are set to the crop box, so every reader and printer uses the new size. With it off, only the CropBox changes; some printing workflows still use the original paper size.",
    },
    {
      q: "How does Detect margins work?",
      a: "It renders the pages, finds the area that contains non-white pixels and places the box around it with a 2 mm border. For several pages it uses the smallest margins found, so no page loses content.",
    },
    {
      q: "Do the margins work on rotated or different-sized pages?",
      a: "Margins are measured on the page as you see it, so top always means the visual top, even on rotated pages. The same margins in millimetres are applied to every chosen page; pages too small for them are reported instead of being cropped.",
    },
  ],
  examples: [
    {
      title: "Trim an oversized margin on a single scan",
      body: "Choose the affected page, drag the crop box inside its white border and check that no text falls outside the box. Apply it to the selected page.",
    },
  ],
  privacy: "local",
});
