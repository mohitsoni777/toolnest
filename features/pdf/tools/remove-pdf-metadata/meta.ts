import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-016",
  slug: "remove-pdf-metadata",
  studio: "pdf",
  name: "Remove PDF Metadata",
  title: "Remove PDF Metadata – Clear Author, Dates, XMP & Custom Fields",
  description:
    "Strip hidden metadata from a PDF before sharing: author, creator, producer, dates, custom fields, XMP and app data. Remove all, or keep and edit chosen fields.",
  category: "Privacy",
  priority: "P0",
  icon: "Eraser",
  keywords: ["remove pdf metadata", "delete pdf author", "clean pdf metadata", "strip pdf properties", "pdf metadata remover", "anonymize pdf", "remove xmp metadata"],
  intro:
    "PDFs often carry hidden details such as the author's name, the company, the software used, creation and editing dates, custom fields added by document systems, and an XMP block that repeats them. Remove PDF Metadata shows every field it finds and lets you remove everything in one click, or keep and edit chosen fields such as the title. Unused objects left behind are dropped, and the result is checked so you can see exactly what remains.",
  howTo: [
    "Drop a PDF into the box; every metadata field found is listed.",
    "Leave “Remove” ticked for fields to delete, or untick it to keep a field and edit its value.",
    "Add your own custom field if needed, and choose whether to remove XMP metadata, application data and page thumbnails.",
    "Click Remove metadata, check the list of what remains, and download the cleaned PDF.",
  ],
  faq: [
    {
      q: "What metadata does a PDF contain?",
      a: "The document information dictionary (title, author, subject, keywords, creator application, producer, creation and modification dates, plus any custom fields), an optional XMP metadata block in XML, and sometimes application-private data (PieceInfo) and page thumbnails.",
    },
    {
      q: "Why remove the XMP metadata too?",
      a: "XMP often repeats the author, title and editing history. If you only clear the document information, many readers will still show the old values from XMP, so removing both is the safe choice for privacy.",
    },
    {
      q: "Does removing metadata change the pages?",
      a: "No. Page content, text, images, links and form fields stay exactly the same; only descriptive information about the file is removed. The page content itself can still reveal information, so check the document too.",
    },
    {
      q: "Is any trace of the old values left in the file?",
      a: "The edited file is written fresh: removed fields and the old XMP stream are not just unlinked but dropped, along with other unused objects. The file's internal ID number is kept, as it contains no personal information.",
    },
  ],
  examples: [
    {
      title: "Check a document before sharing it",
      body: "If the Author field contains a personal name, select that field and review the XMP settings. Download the cleaned copy and inspect its properties again. Text printed on the pages still needs a separate check.",
    },
  ],
  privacy: "local",
});
