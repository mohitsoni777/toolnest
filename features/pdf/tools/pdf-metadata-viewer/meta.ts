import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-015",
  slug: "pdf-metadata-viewer",
  studio: "pdf",
  name: "PDF Metadata Viewer",
  title: "PDF Metadata Viewer – See Author, Title, Producer, Fonts & XMP",
  description:
    "See a PDF's hidden details: title, author, subject, keywords, creator, producer, dates, XMP, fonts, page sizes, security and permissions. Export as JSON.",
  category: "Analysis",
  priority: "P0",
  icon: "FileSearch",
  keywords: ["pdf metadata viewer", "view pdf properties", "pdf author check", "pdf producer", "check pdf fonts", "pdf xmp metadata", "pdf document properties online"],
  intro:
    "PDF Metadata Viewer shows the information stored inside a PDF that readers usually hide: the document title, author, subject and keywords, the application and library that created it, creation and modification dates, any custom fields and the full XMP metadata. It also lists the PDF version, page sizes, fonts and whether they are embedded, images, forms, bookmarks, attachments, encryption and permissions, which helps with privacy checks, prepress and troubleshooting.",
  howTo: [
    "Drop a PDF into the box (enter the password if it asks for one).",
    "Read the document information, properties, page sizes, fonts and XMP sections.",
    "Copy the report as text or download it as JSON; download the raw XMP if present.",
    "Use Remove PDF Metadata if you find personal details you don't want to share.",
  ],
  faq: [
    {
      q: "What is the difference between Creator and Producer?",
      a: "Creator is the application the document was written in, such as Microsoft Word or InDesign. Producer is the software that turned it into a PDF, such as a PDF printer driver or library. Both can reveal which programs and versions were used.",
    },
    {
      q: "What is XMP metadata?",
      a: "XMP is an XML block embedded in the PDF that can repeat the title and author and add more, such as editing history IDs, PDF/A conformance and rights information. Some readers show XMP values instead of the classic document information.",
    },
    {
      q: "Why does a font show as not embedded?",
      a: "The PDF only names the font and expects the reader to supply it. If the font is missing on another computer, a substitute is used and the layout can change. Printers and PDF/A usually require all fonts to be embedded; the 14 standard PDF fonts are the exception.",
    },
    {
      q: "Can I open password-protected PDFs?",
      a: "Yes. If the file needs a password to open, enter it and the details are read in your browser. Files that only restrict printing or copying open without a password, and their permissions are listed.",
    },
  ],
  privacy: "local",
});
