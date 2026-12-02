import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-010",
  slug: "add-watermark",
  studio: "pdf",
  name: "Add a Watermark to PDF",
  title: "Add Watermark to PDF – Text or Image, Opacity and Rotation",
  description:
    "Watermark a PDF with text like CONFIDENTIAL or with your logo. Set size, opacity, rotation and position, tile it, or place it behind the content.",
  category: "Editing",
  priority: "P0",
  icon: "Stamp",
  keywords: ["add watermark to pdf", "pdf watermark", "watermark pdf online free", "confidential watermark pdf", "add logo to pdf", "draft stamp pdf", "image watermark pdf"],
  intro:
    "Add Watermark stamps text or an image onto the pages of a PDF. Use it to mark drafts and confidential copies, or to brand documents with your logo. Choose the size relative to the page, the opacity, the rotation angle and where it goes: centered, in a corner or tiled across the whole page. Put it over the content or behind it, limit it to certain pages, and check the result on a live preview.",
  howTo: [
    "Drop a PDF into the box.",
    "Choose Text and type the words, or choose Image and pick a PNG, JPG, WebP or GIF file.",
    "Adjust size, opacity and rotation, and pick a position or Tiled.",
    "Choose whether it sits over or behind the page content and which pages get it.",
    "Click Add watermark and download the watermarked PDF.",
  ],
  faq: [
    {
      q: "What is the difference between over and behind the content?",
      a: "Over draws the watermark on top of everything, so it is always visible. Behind draws it underneath the text and images, which looks cleaner on text documents but can be hidden by pages that have an opaque background, such as scans.",
    },
    {
      q: "Can someone remove the watermark?",
      a: "The watermark becomes part of each page's content, so it can't simply be switched off like a comment. Anyone with a PDF editor could still edit it out, so treat it as a visible label rather than security. Combine it with Protect PDF to restrict editing.",
    },
    {
      q: "Which fonts and languages work?",
      a: "Helvetica, Times and Courier cover Western European characters. For other scripts such as Cyrillic, Greek, Arabic, Hindi or Chinese, choose “Upload a font” and pick a .ttf or .otf file that contains those characters.",
    },
    {
      q: "Does a watermark make the file much bigger?",
      a: "Text watermarks add only a few kilobytes. An image watermark is stored once and reused on every page, so the size grows by roughly the size of the image file.",
    },
  ],
  examples: [
    {
      title: "Mark a review copy as a draft",
      body: "Enter DRAFT, place it diagonally across the page and lower the opacity until the underlying text is readable. Apply it to all pages of the review copy.",
    },
  ],
  privacy: "local",
});
