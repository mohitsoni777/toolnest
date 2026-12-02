import { apiBase } from "./logic";
import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CONV-901",
  slug: "publisher-to-powerpoint",
  studio: "converter",
  name: "Publisher to PowerPoint Converter",
  title: "Publisher (.pub) to PowerPoint Converter – Editable, Free",
  description:
    "Convert Microsoft Publisher .pub files to editable PowerPoint (.pptx) or PDF, now that Publisher is retired. Open the result in PowerPoint, Google Slides or Canva.",
  category: "Document Converter",
  priority: "P0",
  icon: "Presentation",
  keywords: [
    "publisher to powerpoint",
    "pub to pptx",
    "convert pub file",
    "open publisher file without publisher",
    "publisher to canva",
    "pub to pdf",
    "microsoft publisher retired alternative",
  ],
  intro:
    "Microsoft retired Publisher on 1 October 2026, so many people are left with flyers, newsletters, menus and cards saved as .pub files they can no longer open. Most converters only turn them into PDF or pictures. This tool converts each page of a Publisher file into an editable PowerPoint slide: text stays as text boxes you can retype, and pictures and shapes stay separate objects you can move. You can open the .pptx in PowerPoint, Google Slides or Keynote, or import it into Canva and keep designing. A PDF option is included for printing or sharing. Several files can be converted at once.",
  howTo: [
    "Choose PowerPoint (.pptx) for an editable copy, or PDF.",
    "Drop one or more .pub files into the box, or click to pick them.",
    "Press Convert and wait — the first conversion can take up to a minute while the server wakes up.",
    "Download each file, or all of them as a ZIP. To edit in Canva, upload the .pptx on the Canva home page.",
  ],
  faq: [
    {
      q: "Will my publication stay editable?",
      a: "Yes, that is the point of the PowerPoint option. Each Publisher page becomes a slide with real text boxes, pictures and shapes. Complex layouts can shift slightly, and fonts you do not have installed are replaced with similar ones, so check each page after converting.",
    },
    {
      q: "How do I get a Publisher file into Canva?",
      a: "Convert it to PowerPoint (.pptx) here, then in Canva click Upload (or drag the file onto the Canva home page). Canva imports PowerPoint files as editable designs.",
    },
    {
      q: "Is my file uploaded?",
      a: "Yes. .pub files can only be read by a converter running on a server, so your file is sent over an encrypted connection to our conversion server. It is processed in a temporary folder and deleted as soon as the result is sent back; nothing is stored or logged.",
    },
    {
      q: "Which Publisher versions work?",
      a: "Files from Publisher 98 up to Microsoft 365 are supported through the open-source libmspub library used by LibreOffice. Very old or damaged files may not open; you will see a message if a file cannot be read.",
    },
    {
      q: "Is there a size limit?",
      a: "Each file can be up to 40 MB. Files are converted one at a time, so a batch of several files takes a little longer.",
    },
  ],
  available: Boolean(apiBase(process.env.NEXT_PUBLIC_PUB_API)),
  privacy: "network",
  networkNote: "Your .pub file is sent to the ToolNest conversion server, converted, and deleted immediately. Nothing is stored.",
});
