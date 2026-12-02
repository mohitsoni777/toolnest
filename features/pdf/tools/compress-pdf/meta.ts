import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-014",
  slug: "compress-pdf",
  studio: "pdf",
  name: "Compress PDF",
  title: "Compress PDF – Reduce PDF File Size Without Uploading",
  description:
    "Shrink PDF files three ways: lossless clean-up, re-encoding large images, or strong page-to-JPEG compression. Compare quality before you download.",
  category: "Optimization",
  priority: "P0",
  icon: "Minimize2",
  keywords: ["compress pdf", "reduce pdf size", "pdf compressor", "make pdf smaller", "compress pdf for email", "shrink scanned pdf", "compress pdf offline"],
  intro:
    "Compress PDF makes documents smaller for email, upload limits and storage. Lossless mode removes unused objects and compresses uncompressed data without changing anything you see. Balanced mode also re-encodes large photos as JPEG and limits their resolution while text stays sharp and selectable. Strong mode turns every page into a JPEG at the resolution you choose, which shrinks scans the most. You see the size before and after and can compare a page side by side.",
  howTo: [
    "Drop a PDF into the box.",
    "Choose Lossless, Balanced or Strong; adjust image quality, resolution or grayscale if you like.",
    "Click Compress PDF and wait while pages and images are processed in your browser.",
    "Check the new size and the side-by-side comparison, then download the smaller file.",
  ],
  faq: [
    {
      q: "Which level should I use?",
      a: "Start with Balanced: it usually saves the most on documents with photos while keeping text crisp and searchable. Use Lossless when nothing may change visually, and Strong for scanned documents or when you need the smallest possible file.",
    },
    {
      q: "Why is the text not selectable after Strong compression?",
      a: "Strong mode re-renders each page as a single JPEG image, so text, links and form fields become part of the picture. Use it for scans or when size matters more than searchability; Lossless and Balanced keep text as text.",
    },
    {
      q: "What if the compressed file is not smaller?",
      a: "Some PDFs are already well optimized. If the result would be the same size or larger, the tool tells you and offers your original file unchanged instead of a bigger one.",
    },
    {
      q: "Which images does Balanced mode change?",
      a: "Large RGB and grayscale photos stored as JPEG or uncompressed pixels are re-encoded at the chosen quality and capped at the maximum resolution. Small images, transparency masks, CMYK and indexed-color images are left exactly as they are, and an image is only replaced when that saves at least 10%.",
    },
    {
      q: "Are my files uploaded to a server?",
      a: "No. All compression runs in your browser on your device, so even very large or confidential PDFs are never sent anywhere.",
    },
  ],
  examples: [
    {
      title: "Prepare a searchable PDF for email",
      body: "For a report with selectable text and large photos, start with Balanced. Compare the chart labels at full size, then check the resulting file size against the email limit.",
    },
  ],
  privacy: "local",
});
