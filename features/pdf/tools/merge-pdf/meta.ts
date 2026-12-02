import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-001",
  slug: "merge-pdf",
  studio: "pdf",
  name: "Merge PDF",
  title: "Merge PDF – Combine PDF Files Online, Free & Private",
  description:
    "Combine multiple PDF files into one document in the order you choose. Runs in your browser, so your files are never uploaded. No signup, no watermark.",
  category: "Merge",
  priority: "P0",
  icon: "FilePlus2",
  keywords: ["merge pdf", "combine pdf", "join pdf files", "merge pdf online free", "pdf combiner", "merge pdf without uploading"],
  intro:
    "Merge PDF joins several PDF files into a single document. Add your files, arrange them in the order you want, and download one combined PDF. The merge happens entirely in your browser using pdf-lib, so contracts, statements and other private documents never leave your device.",
  howTo: [
    "Drop two or more PDF files into the box, or click to choose them.",
    "Use the up and down arrows to put the files in the right order.",
    "Optionally change the output file name.",
    "Click Merge PDFs and download your combined file.",
  ],
  faq: [
    {
      q: "Are my PDFs uploaded to a server?",
      a: "No. The files are read and merged by your browser on your own device. Nothing is sent anywhere, which also makes merging fast even for large files.",
    },
    {
      q: "Is there a limit on file size or number of files?",
      a: "There is no fixed limit on the number of files. Each file can be up to 200 MB; very large merges depend on your device's memory.",
    },
    {
      q: "Can I merge password-protected PDFs?",
      a: "Encrypted PDFs must be unlocked first. Use the Unlock PDF tool with the password, then merge the unlocked copy.",
    },
    {
      q: "Will links, forms and bookmarks be kept?",
      a: "Page content, text, images and most links are kept. Interactive form fields and the bookmark outline of the original files may not carry over to the merged document.",
    },
  ],
  examples: [
    {
      title: "Combine a cover letter and a résumé",
      body: "Place cover-letter.pdf first and resume.pdf second. A one-page letter and a two-page résumé produce one three-page PDF in that order.",
    },
  ],
  privacy: "local",
});
