export interface Tool {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  studioId: string;
  tags: string[];
  popular?: boolean;
  iconName: string;
  faq?: { question: string; answer: string }[];
}

export interface Studio {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  iconName: string;
  badge?: string;
  tools: Tool[];
}

// Complete 100 PDF Tools Catalog (PDF-001 to PDF-100)
const PDF_TOOLS: Tool[] = [
  // 1. Merge & Page Organization
  { id: "pdf-merge", slug: "pdf-merge", name: "Merge PDF Documents", description: "Combine multiple PDF files into one document in custom order.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "merge", "combine"], popular: true, iconName: "FilePlus" },
  { id: "pdf-split", slug: "pdf-split", name: "Split PDF Pages", description: "Split PDF pages into separate files or extract custom page ranges.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "split", "extract"], popular: true, iconName: "Scissors" },
  { id: "pdf-extract-pages", slug: "pdf-extract-pages", name: "Extract Pages", description: "Select and extract specific pages into a new PDF document.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "extract", "pages"], popular: true, iconName: "FileText" },
  { id: "pdf-delete-pages", slug: "pdf-delete-pages", name: "Delete PDF Pages", description: "Remove unwanted or blank pages from any PDF document.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "delete", "remove"], popular: true, iconName: "Trash2" },
  { id: "pdf-rotate", slug: "pdf-rotate", name: "Rotate PDF Pages", description: "Rotate PDF pages clockwise or counter-clockwise (90°, 180°, 270°).", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "rotate", "turn"], popular: true, iconName: "RotateCw" },
  { id: "pdf-reorder-pages", slug: "pdf-reorder-pages", name: "Reorder PDF Pages", description: "Drag and reorder pages within a PDF file.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "reorder", "organize"], iconName: "Layers" },
  { id: "pdf-duplicate-pages", slug: "pdf-duplicate-pages", name: "Duplicate PDF Pages", description: "Duplicate selected pages inside a PDF document.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "duplicate", "copy"], iconName: "Copy" },
  { id: "pdf-insert-blank", slug: "pdf-insert-blank", name: "Insert Blank Pages", description: "Insert empty pages before or after any page.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "insert", "blank"], iconName: "PlusCircle" },
  { id: "pdf-page-numbers", slug: "pdf-page-numbers", name: "Add Page Numbers", description: "Insert customizable header/footer page numbers (Page X of Y).", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "page-numbers", "numbering"], popular: true, iconName: "Hash" },
  { id: "pdf-watermark", slug: "pdf-watermark", name: "Add Text Watermark", description: "Overlay custom text watermarks, stamps, or copyright notices onto PDF pages.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "watermark", "stamp"], popular: true, iconName: "Stamp" },

  // 2. Editing & Optimization
  { id: "pdf-remove-watermark", slug: "pdf-remove-watermark", name: "Remove Watermark", description: "Clean up background watermarks and overlays.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "remove-watermark"], iconName: "Eraser" },
  { id: "pdf-crop", slug: "pdf-crop", name: "Crop PDF Margins", description: "Crop PDF margins and select printable areas.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "crop", "margins"], iconName: "Crop" },
  { id: "pdf-resize", slug: "pdf-resize", name: "Resize PDF Page Dimensions", description: "Change paper sizes to A4, Letter, Legal, or custom dimensions.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "resize", "a4"], iconName: "Maximize2" },
  { id: "pdf-compress", slug: "pdf-compress", name: "Compress PDF File Size", description: "Shrink PDF byte size for fast email sending.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "compress", "shrink"], popular: true, iconName: "Minimize2" },
  { id: "pdf-metadata", slug: "pdf-metadata", name: "PDF Metadata Editor", description: "View and edit PDF title, author, subject, and keyword tags.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "metadata", "tags"], iconName: "FileText" },
  { id: "pdf-remove-metadata", slug: "pdf-remove-metadata", name: "Remove PDF Metadata", description: "Strip hidden author and software metadata for privacy.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "privacy", "clean"], iconName: "ShieldAlert" },
  { id: "pdf-unlock", slug: "pdf-unlock", name: "Unlock Protected PDF", description: "Remove password restrictions from PDFs.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "unlock", "password"], popular: true, iconName: "Unlock" },
  { id: "pdf-protect", slug: "pdf-protect", name: "Protect PDF with Password", description: "Encrypt PDF files with passwords and permissions.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "protect", "encrypt"], popular: true, iconName: "Lock" },
  { id: "pdf-viewer", slug: "pdf-viewer", name: "PDF Thumbnail Viewer", description: "Inspect page thumbnails and layout grids.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "view", "thumbnails"], iconName: "Eye" },
  { id: "pdf-workspace", slug: "pdf-workspace", name: "PDF Page Workspace", description: "All-in-one page organizer and layout tool.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "workspace"], iconName: "Layout" },

  // 3. Conversions (PDF-021 to PDF-040)
  { id: "pdf-to-jpg", slug: "pdf-to-jpg", name: "PDF → JPG Converter", description: "Convert PDF document pages into high-res JPG images.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "jpg", "convert"], popular: true, iconName: "Image" },
  { id: "pdf-to-png", slug: "pdf-to-png", name: "PDF → PNG Converter", description: "Extract transparent PNG images from PDF pages.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "png", "convert"], popular: true, iconName: "Image" },
  { id: "pdf-from-images", slug: "pdf-from-images", name: "Images → PDF Converter", description: "Combine JPG, PNG, WebP images into a formatted PDF.", category: "pdf", studioId: "pdf-studio", tags: ["pdf", "images", "convert"], popular: true, iconName: "FileImage" },
  { id: "pdf-from-svg", slug: "pdf-from-svg", name: "SVG → PDF Converter", description: "Vector SVG graphics to PDF conversion.", category: "pdf", studioId: "pdf-studio", tags: ["svg", "pdf"], iconName: "Code" },
  { id: "pdf-from-html", slug: "pdf-from-html", name: "HTML → PDF Converter", description: "Convert web HTML markup into printable PDF documents.", category: "pdf", studioId: "pdf-studio", tags: ["html", "pdf"], popular: true, iconName: "Code2" },
  { id: "pdf-from-markdown", slug: "pdf-from-markdown", name: "Markdown → PDF Converter", description: "Render GFM markdown into formatted PDF files.", category: "pdf", studioId: "pdf-studio", tags: ["markdown", "pdf"], iconName: "Edit3" },
  { id: "pdf-from-txt", slug: "pdf-from-txt", name: "TXT → PDF Converter", description: "Convert plain text files into clean PDFs.", category: "pdf", studioId: "pdf-studio", tags: ["txt", "pdf"], iconName: "FileText" },
  { id: "pdf-from-json", slug: "pdf-from-json", name: "JSON → PDF Converter", description: "Format raw JSON data into PDF reports.", category: "pdf", studioId: "pdf-studio", tags: ["json", "pdf"], iconName: "FileJson" },
  { id: "pdf-from-csv", slug: "pdf-from-csv", name: "CSV → PDF Converter", description: "Render CSV tables into PDF documents.", category: "pdf", studioId: "pdf-studio", tags: ["csv", "pdf"], iconName: "Table" },
  { id: "pdf-from-excel", slug: "pdf-from-excel", name: "Excel → PDF Converter", description: "Export XLSX spreadsheets to PDF.", category: "pdf", studioId: "pdf-studio", tags: ["excel", "pdf"], iconName: "FileSpreadsheet" },
  { id: "pdf-from-word", slug: "pdf-from-word", name: "Word → PDF Converter", description: "Convert DOCX documents to PDF format.", category: "pdf", studioId: "pdf-studio", tags: ["word", "pdf"], popular: true, iconName: "FileText" },
  { id: "pdf-from-pptx", slug: "pdf-from-pptx", name: "PowerPoint → PDF", description: "Convert PPTX slide decks into PDF.", category: "pdf", studioId: "pdf-studio", tags: ["powerpoint", "pdf"], iconName: "Presentation" },
  { id: "pdf-from-url", slug: "pdf-from-url", name: "Web Page → PDF", description: "Save full websites as PDF documents.", category: "pdf", studioId: "pdf-studio", tags: ["url", "pdf"], iconName: "Globe" },
  { id: "pdf-qr-generator", slug: "pdf-qr-generator", name: "QR Code → PDF Generator", description: "Generate printable QR code PDFs.", category: "pdf", studioId: "pdf-studio", tags: ["qr", "pdf"], iconName: "QrCode" },
  { id: "pdf-barcode-generator", slug: "pdf-barcode-generator", name: "Barcode → PDF Generator", description: "Generate barcode sheets for products.", category: "pdf", studioId: "pdf-studio", tags: ["barcode", "pdf"], iconName: "Barcode" },
  { id: "pdf-photo-album", slug: "pdf-photo-album", name: "Photo Album PDF", description: "Create printable photo albums.", category: "pdf", studioId: "pdf-studio", tags: ["photo", "album"], iconName: "Camera" },
  { id: "pdf-contact-sheet", slug: "pdf-contact-sheet", name: "Contact Sheet PDF", description: "Generate thumbnail image contact sheets.", category: "pdf", studioId: "pdf-studio", tags: ["contact-sheet"], iconName: "Grid" },
  { id: "pdf-print-layout", slug: "pdf-print-layout", name: "Print Layout Creator", description: "Arrange images for professional printing with bleed.", category: "pdf", studioId: "pdf-studio", tags: ["print", "layout"], iconName: "Printer" },
  { id: "pdf-batch-converter", slug: "pdf-batch-converter", name: "Batch PDF Converter", description: "Batch convert multiple documents at once.", category: "pdf", studioId: "pdf-studio", tags: ["batch", "convert"], iconName: "Repeat" },
  { id: "pdf-universal-converter", slug: "pdf-universal-converter", name: "Universal PDF Converter", description: "Single hub for all document conversions.", category: "pdf", studioId: "pdf-studio", tags: ["universal", "convert"], iconName: "RefreshCw" },

  // 4. Forms, Markup & Editing (PDF-041 to PDF-060)
  { id: "pdf-fill-forms", slug: "pdf-fill-forms", name: "Fill PDF Forms", description: "Fill interactive form fields inside PDFs.", category: "pdf", studioId: "pdf-studio", tags: ["forms", "fill"], popular: true, iconName: "CheckSquare" },
  { id: "pdf-create-fillable", slug: "pdf-create-fillable", name: "Create Fillable PDF", description: "Insert text fields and checkboxes into PDFs.", category: "pdf", studioId: "pdf-studio", tags: ["forms", "create"], iconName: "Edit" },
  { id: "pdf-text-editor", slug: "pdf-text-editor", name: "PDF Text Editor", description: "Edit existing text content directly on PDF pages.", category: "pdf", studioId: "pdf-studio", tags: ["editor", "text"], popular: true, iconName: "Type" },
  { id: "pdf-add-images", slug: "pdf-add-images", name: "Add Images to PDF", description: "Insert floating images onto PDF pages.", category: "pdf", studioId: "pdf-studio", tags: ["images", "insert"], iconName: "Image" },
  { id: "pdf-draw", slug: "pdf-draw", name: "Draw on PDF", description: "Freehand pen, marker, and eraser drawing tool.", category: "pdf", studioId: "pdf-studio", tags: ["draw", "pen"], iconName: "PenTool" },
  { id: "pdf-highlight", slug: "pdf-highlight", name: "Highlight PDF Text", description: "Highlight text with translucent markers.", category: "pdf", studioId: "pdf-studio", tags: ["highlight", "markup"], popular: true, iconName: "Highlighter" },
  { id: "pdf-underline", slug: "pdf-underline", name: "Underline Text", description: "Add underline annotations to text.", category: "pdf", studioId: "pdf-studio", tags: ["underline"], iconName: "Underline" },
  { id: "pdf-strikeout", slug: "pdf-strikeout", name: "Strikeout Text", description: "Cross out text lines in PDF documents.", category: "pdf", studioId: "pdf-studio", tags: ["strikeout"], iconName: "Strikethrough" },
  { id: "pdf-sticky-notes", slug: "pdf-sticky-notes", name: "Add Sticky Notes", description: "Attach comment notes onto PDF pages.", category: "pdf", studioId: "pdf-studio", tags: ["comments", "sticky-notes"], iconName: "MessageSquare" },
  { id: "pdf-signature", slug: "pdf-signature", name: "Freehand PDF Signature", description: "Sign PDFs with mouse, stylus, or typed signatures.", category: "pdf", studioId: "pdf-studio", tags: ["signature", "sign"], popular: true, iconName: "Pen" },
  { id: "pdf-digital-signature", slug: "pdf-digital-signature", name: "Digital Signature Box", description: "Insert signature placeholder boxes.", category: "pdf", studioId: "pdf-studio", tags: ["digital-signature"], iconName: "CheckCircle2" },
  { id: "pdf-stamp", slug: "pdf-stamp", name: "Stamp PDF Document", description: "Add Approved, Draft, Paid, or Confidential stamps.", category: "pdf", studioId: "pdf-studio", tags: ["stamp", "seal"], iconName: "Stamp" },
  { id: "pdf-add-shapes", slug: "pdf-add-shapes", name: "Add Vector Shapes", description: "Insert rectangles, circles, arrows, and lines.", category: "pdf", studioId: "pdf-studio", tags: ["shapes", "vector"], iconName: "Square" },
  { id: "pdf-add-links", slug: "pdf-add-links", name: "Add Hyperlinks", description: "Make text or regions linkable to URLs.", category: "pdf", studioId: "pdf-studio", tags: ["links", "url"], iconName: "Link" },
  { id: "pdf-bookmarks", slug: "pdf-bookmarks", name: "Bookmark Manager", description: "Create and organize PDF navigation bookmarks.", category: "pdf", studioId: "pdf-studio", tags: ["bookmarks", "nav"], iconName: "Bookmark" },
  { id: "pdf-search", slug: "pdf-search", name: "Search PDF Text", description: "Search for words across all PDF pages.", category: "pdf", studioId: "pdf-studio", tags: ["search", "find"], iconName: "Search" },
  { id: "pdf-replace-text", slug: "pdf-replace-text", name: "Find & Replace Text", description: "Find and replace text strings across pages.", category: "pdf", studioId: "pdf-studio", tags: ["replace", "find"], iconName: "RefreshCw" },
  { id: "pdf-compare", slug: "pdf-compare", name: "Compare Two PDFs", description: "Visual and text difference comparison.", category: "pdf", studioId: "pdf-studio", tags: ["compare", "diff"], iconName: "GitCompare" },
  { id: "pdf-redaction", slug: "pdf-redaction", name: "PDF Redaction Tool", description: "Permanently black out sensitive text.", category: "pdf", studioId: "pdf-studio", tags: ["redaction", "blackout"], popular: true, iconName: "EyeOff" },
  { id: "pdf-smart-editor", slug: "pdf-smart-editor", name: "Smart PDF Editor", description: "All-in-one PDF markup and editing environment.", category: "pdf", studioId: "pdf-studio", tags: ["editor", "smart"], iconName: "Sliders" },

  // 5. Analysis & Extraction (PDF-061 to PDF-080)
  { id: "pdf-statistics", slug: "pdf-statistics", name: "PDF Statistics", description: "Analyze page count, word count, images, and fonts.", category: "pdf", studioId: "pdf-studio", tags: ["stats", "analysis"], popular: true, iconName: "BarChart" },
  { id: "pdf-extract-images", slug: "pdf-extract-images", name: "Extract Embedded Images", description: "Extract all full-res images from PDF as ZIP.", category: "pdf", studioId: "pdf-studio", tags: ["images", "extract"], popular: true, iconName: "Download" },
  { id: "pdf-to-text", slug: "pdf-to-text", name: "Extract Text Content", description: "Extract selectable text to TXT or Markdown.", category: "pdf", studioId: "pdf-studio", tags: ["text", "extract"], popular: true, iconName: "FileCode" },
  { id: "pdf-extract-fonts", slug: "pdf-extract-fonts", name: "Inspect PDF Fonts", description: "List all embedded typography font families.", category: "pdf", studioId: "pdf-studio", tags: ["fonts", "inspect"], iconName: "Type" },
  { id: "pdf-extract-links", slug: "pdf-extract-links", name: "Extract Hyperlinks", description: "Extract external URLs and links from PDF.", category: "pdf", studioId: "pdf-studio", tags: ["links", "extract"], iconName: "Link2" },
  { id: "pdf-blank-detector", slug: "pdf-blank-detector", name: "Blank Page Detector", description: "Detect and remove empty blank pages.", category: "pdf", studioId: "pdf-studio", tags: ["blank", "detect"], iconName: "FileX" },
  { id: "pdf-duplicate-finder", slug: "pdf-duplicate-finder", name: "Duplicate Page Finder", description: "Find duplicate pages in a document.", category: "pdf", studioId: "pdf-studio", tags: ["duplicates", "finder"], iconName: "Copy" },
  { id: "pdf-deskew", slug: "pdf-deskew", name: "Deskew Scanned PDF", description: "Straighten tilted scanned pages automatically.", category: "pdf", studioId: "pdf-studio", tags: ["deskew", "scan"], iconName: "RotateCw" },
  { id: "pdf-auto-rotate", slug: "pdf-auto-rotate", name: "Auto Rotate Pages", description: "Auto-detect and fix landscape/portrait orientations.", category: "pdf", studioId: "pdf-studio", tags: ["autorotate"], iconName: "Compass" },
  { id: "pdf-flatten", slug: "pdf-flatten", name: "Flatten PDF Forms & Comments", description: "Merge form fields and annotations into static page stream.", category: "pdf", studioId: "pdf-studio", tags: ["flatten", "forms"], iconName: "Layers" },
  { id: "pdf-optimize-images", slug: "pdf-optimize-images", name: "Optimize Images in PDF", description: "Downscale heavy images to reduce file size.", category: "pdf", studioId: "pdf-studio", tags: ["optimize", "images"], iconName: "Image" },
  { id: "pdf-optimize-fonts", slug: "pdf-optimize-fonts", name: "Optimize PDF Fonts", description: "Subset embedded fonts for lighter files.", category: "pdf", studioId: "pdf-studio", tags: ["fonts", "optimize"], iconName: "Type" },
  { id: "pdf-accessibility", slug: "pdf-accessibility", name: "Accessibility Checker", description: "Check screen-reader tags and title metadata.", category: "pdf", studioId: "pdf-studio", tags: ["accessibility", "a11y"], iconName: "CheckCircle" },
  { id: "pdf-reading-time", slug: "pdf-reading-time", name: "Reading Time Estimator", description: "Calculate reading time based on word count.", category: "pdf", studioId: "pdf-studio", tags: ["reading-time"], iconName: "Clock" },
  { id: "pdf-outline-generator", slug: "pdf-outline-generator", name: "Outline Generator", description: "Auto-generate table of contents bookmarks.", category: "pdf", studioId: "pdf-studio", tags: ["outline", "toc"], iconName: "List" },
  { id: "pdf-table-extractor", slug: "pdf-table-extractor", name: "Table Extractor", description: "Extract tables into CSV or Excel format.", category: "pdf", studioId: "pdf-studio", tags: ["table", "csv"], iconName: "Table" },
  { id: "pdf-batch-optimizer", slug: "pdf-batch-optimizer", name: "Batch PDF Optimizer", description: "Optimize multiple PDFs simultaneously.", category: "pdf", studioId: "pdf-studio", tags: ["batch", "optimize"], iconName: "Zap" },
  { id: "pdf-batch-security", slug: "pdf-batch-security", name: "Batch Security Manager", description: "Apply passwords to multiple PDFs.", category: "pdf", studioId: "pdf-studio", tags: ["batch", "security"], iconName: "Lock" },
  { id: "pdf-batch-reports", slug: "pdf-batch-reports", name: "Batch Report Generator", description: "Generate CSV reports for PDF metadata.", category: "pdf", studioId: "pdf-studio", tags: ["batch", "report"], iconName: "FileSpreadsheet" },
  { id: "pdf-analysis-workspace", slug: "pdf-analysis-workspace", name: "PDF Analysis Workspace", description: "Central dashboard for document diagnostics.", category: "pdf", studioId: "pdf-studio", tags: ["analysis", "dashboard"], iconName: "Activity" },

  // 6. Templates & Scanning (PDF-081 to PDF-100)
  { id: "pdf-doc-scanner", slug: "pdf-doc-scanner", name: "Document Scanner", description: "Capture camera photos and convert to PDF.", category: "pdf", studioId: "pdf-studio", tags: ["scanner", "camera"], popular: true, iconName: "Camera" },
  { id: "pdf-scan-cleanup", slug: "pdf-scan-cleanup", name: "Scan Cleanup", description: "Remove scan background noise and increase contrast.", category: "pdf", studioId: "pdf-studio", tags: ["scan", "cleanup"], iconName: "Sun" },
  { id: "pdf-doc-enhancer", slug: "pdf-doc-enhancer", name: "Document Enhancer", description: "White balance and background cleanup for scans.", category: "pdf", studioId: "pdf-studio", tags: ["enhancer"], iconName: "Sparkles" },
  { id: "pdf-ocr-plugin", slug: "pdf-ocr-plugin", name: "OCR Plugin Architecture", description: "Extract text from scanned PDFs.", category: "pdf", studioId: "pdf-studio", tags: ["ocr", "scan"], popular: true, iconName: "Cpu" },
  { id: "pdf-portfolio", slug: "pdf-portfolio", name: "PDF Portfolio Creator", description: "Package multiple PDFs into a binder.", category: "pdf", studioId: "pdf-studio", tags: ["portfolio"], iconName: "Briefcase" },
  { id: "pdf-booklet", slug: "pdf-booklet", name: "Booklet Creator", description: "Arrange pages for saddle-stitch booklet printing.", category: "pdf", studioId: "pdf-studio", tags: ["booklet", "print"], iconName: "BookOpen" },
  { id: "pdf-print-settings", slug: "pdf-print-settings", name: "Print Settings Studio", description: "Configure crop marks, bleed, and margins.", category: "pdf", studioId: "pdf-studio", tags: ["print", "settings"], iconName: "Printer" },
  { id: "pdf-certificate", slug: "pdf-certificate", name: "Certificate Generator", description: "Design printable achievement certificates.", category: "pdf", studioId: "pdf-studio", tags: ["certificate", "template"], popular: true, iconName: "Award" },
  { id: "pdf-invoice-generator", slug: "pdf-invoice-generator", name: "Invoice Generator", description: "Create professional business invoices.", category: "pdf", studioId: "pdf-studio", tags: ["invoice", "template"], popular: true, iconName: "DollarSign" },
  { id: "pdf-resume-builder", slug: "pdf-resume-builder", name: "Resume Builder", description: "Build ATS-friendly PDF resumes.", category: "pdf", studioId: "pdf-studio", tags: ["resume", "template"], popular: true, iconName: "UserCheck" },
  { id: "pdf-cover-letter", slug: "pdf-cover-letter", name: "Cover Letter Builder", description: "Create matching PDF cover letters.", category: "pdf", studioId: "pdf-studio", tags: ["cover-letter"], iconName: "FileText" },
  { id: "pdf-quotation", slug: "pdf-quotation", name: "Quotation Generator", description: "Generate business price quotes as PDF.", category: "pdf", studioId: "pdf-studio", tags: ["quote", "business"], iconName: "FileCode" },
  { id: "pdf-receipt-generator", slug: "pdf-receipt-generator", name: "Receipt Generator", description: "Generate printable payment receipts.", category: "pdf", studioId: "pdf-studio", tags: ["receipt"], iconName: "Receipt" },
  { id: "pdf-business-card", slug: "pdf-business-card", name: "Business Card Generator", description: "Design printable business cards.", category: "pdf", studioId: "pdf-studio", tags: ["business-card"], iconName: "CreditCard" },
  { id: "pdf-smart-doc-builder", slug: "pdf-smart-doc-builder", name: "Smart Document Builder", description: "Create custom invoices, resumes, and certificates.", category: "pdf", studioId: "pdf-studio", tags: ["builder"], iconName: "Box" },
  { id: "pdf-template-library", slug: "pdf-template-library", name: "PDF Template Library", description: "Collection of document templates.", category: "pdf", studioId: "pdf-studio", tags: ["templates"], iconName: "Grid" },
  { id: "pdf-plugin-manager", slug: "pdf-plugin-manager", name: "Plugin Manager", description: "Manage local PDF Studio browser extensions.", category: "pdf", studioId: "pdf-studio", tags: ["plugins"], iconName: "Settings" },
  { id: "pdf-workspace-settings", slug: "pdf-workspace-settings", name: "Workspace Settings", description: "Customize export defaults and shortcuts.", category: "pdf", studioId: "pdf-studio", tags: ["settings"], iconName: "Sliders" },
  { id: "pdf-universal-workspace", slug: "pdf-universal-workspace", name: "Universal PDF Workspace", description: "Unified dashboard for all PDF workflows.", category: "pdf", studioId: "pdf-studio", tags: ["workspace", "universal"], iconName: "Layout" },
  { id: "pdf-studio-pro", slug: "pdf-studio-pro", name: "PDF Studio Pro Environment", description: "Complete browser PDF productivity platform.", category: "pdf", studioId: "pdf-studio", tags: ["pro", "studio"], popular: true, iconName: "Zap" },
];

export const STUDIOS: Studio[] = [
  {
    id: "pdf-studio",
    slug: "pdf-studio",
    name: "PDF Studio",
    description: "Complete browser PDF workspace for merging, splitting, compressing, rotating, watermarking, protecting, and converting PDFs.",
    category: "pdf",
    iconName: "FileSpreadsheet",
    badge: "100 PDF Tools",
    tools: PDF_TOOLS,
  },
  {
    id: "developer-studio",
    slug: "developer-studio",
    name: "Developer Studio",
    description: "Complete developer workspace for JSON, Base64, Hashing, UUIDs, JWTs, Regex, URL Encoding, and Text Diffs.",
    category: "developer",
    iconName: "Code2",
    badge: "Most Popular",
    tools: [
      {
        id: "json-formatter",
        slug: "json-formatter",
        name: "JSON Formatter & Validator",
        description: "Format, beautify, validate, minify, and analyze JSON objects with syntax error highlighting.",
        category: "developer",
        studioId: "developer-studio",
        tags: ["json", "format", "validate", "beautify", "minify", "developer"],
        popular: true,
        iconName: "FileJson",
        faq: [
          {
            question: "Is my JSON data uploaded to any server?",
            answer: "No. All formatting and validation happens 100% locally in your web browser. Your data never leaves your device."
          },
          {
            question: "Does it support minifying JSON?",
            answer: "Yes, you can toggle between formatted tree view, beautified indentations (2 or 4 spaces), and minified JSON."
          }
        ]
      },
      {
        id: "base64-encoder",
        slug: "base64-encoder",
        name: "Base64 Encoder & Decoder",
        description: "Encode text to Base64 format or decode Base64 strings back to plain text instantly.",
        category: "developer",
        studioId: "developer-studio",
        tags: ["base64", "encode", "decode", "string", "binary", "developer"],
        popular: true,
        iconName: "Binary",
      },
      {
        id: "hash-generator",
        slug: "hash-generator",
        name: "Hash Generator",
        description: "Compute cryptographic hashes including MD5, SHA-1, SHA-256, and SHA-512 for any input text.",
        category: "developer",
        studioId: "developer-studio",
        tags: ["hash", "md5", "sha256", "sha512", "crypto", "security"],
        popular: true,
        iconName: "Hash",
      },
      {
        id: "uuid-generator",
        slug: "uuid-generator",
        name: "UUID / GUID Generator",
        description: "Generate random Version 4 UUIDs in bulk with options for uppercase, hyphens, and custom counts.",
        category: "developer",
        studioId: "developer-studio",
        tags: ["uuid", "guid", "generator", "v4", "random", "developer"],
        popular: true,
        iconName: "Fingerprint",
      },
      {
        id: "jwt-decoder",
        slug: "jwt-decoder",
        name: "JWT Decoder",
        description: "Decode JSON Web Token (JWT) headers and payloads without sending token keys across the network.",
        category: "developer",
        studioId: "developer-studio",
        tags: ["jwt", "auth", "token", "decode", "bearer", "security"],
        popular: true,
        iconName: "KeyRound",
      },
      {
        id: "regex-tester",
        slug: "regex-tester",
        name: "Regex Tester & Matcher",
        description: "Test regular expressions against target text with real-time match highlighting and flag controls.",
        category: "developer",
        studioId: "developer-studio",
        tags: ["regex", "regexp", "pattern", "match", "tester"],
        popular: false,
        iconName: "Regex",
      },
      {
        id: "url-encoder",
        slug: "url-encoder",
        name: "URL Encoder & Decoder",
        description: "Safely encode special characters for URLs or decode URI components back to readable text.",
        category: "developer",
        studioId: "developer-studio",
        tags: ["url", "encode", "decode", "uri", "web"],
        popular: false,
        iconName: "Link2",
      },
      {
        id: "text-diff",
        slug: "text-diff",
        name: "Text Diff Checker",
        description: "Compare two text snippets side-by-side to highlight added, removed, or modified lines.",
        category: "developer",
        studioId: "developer-studio",
        tags: ["diff", "compare", "git", "text", "lines"],
        popular: true,
        iconName: "GitCompare",
      }
    ]
  },
  {
    id: "text-studio",
    slug: "text-studio",
    name: "Text & Writing Studio",
    description: "All-in-one suite for word counts, case transformations, live markdown previews, and SEO slug creation.",
    category: "text",
    iconName: "FileText",
    badge: "Writing Suite",
    tools: [
      {
        id: "word-counter",
        slug: "word-counter",
        name: "Word & Character Counter",
        description: "Count words, characters, sentences, paragraphs, and estimate reading time with instant stats.",
        category: "text",
        studioId: "text-studio",
        tags: ["word", "count", "character", "reading-time", "writing"],
        popular: true,
        iconName: "FileText",
      },
      {
        id: "case-converter",
        slug: "case-converter",
        name: "Case Converter",
        description: "Convert text between UPPERCASE, lowercase, Title Case, camelCase, kebab-case, and snake_case.",
        category: "text",
        studioId: "text-studio",
        tags: ["case", "uppercase", "lowercase", "camelcase", "kebabcase"],
        popular: true,
        iconName: "Type",
      },
      {
        id: "markdown-editor",
        slug: "markdown-editor",
        name: "Markdown Live Editor",
        description: "Write and preview Github-flavored Markdown side-by-side with instant HTML rendering.",
        category: "text",
        studioId: "text-studio",
        tags: ["markdown", "editor", "preview", "gfm", "docs"],
        popular: true,
        iconName: "Edit3",
      },
      {
        id: "slug-generator",
        slug: "slug-generator",
        name: "URL Slug Generator",
        description: "Transform titles and text strings into clean, SEO-friendly URL slugs.",
        category: "text",
        studioId: "text-studio",
        tags: ["slug", "url", "seo", "text", "permalink"],
        popular: false,
        iconName: "Globe",
      }
    ]
  },
  {
    id: "color-css-studio",
    slug: "color-css-studio",
    name: "Color & CSS Studio",
    description: "Visual design studio for color pickers, color palettes, CSS gradients, and box-shadow builders.",
    category: "color-css",
    iconName: "Palette",
    badge: "Design Tools",
    tools: [
      {
        id: "color-picker",
        slug: "color-picker",
        name: "Color Picker & Palette Generator",
        description: "Pick custom colors, generate harmonious color palettes (HEX, RGB, HSL), and test contrast ratios.",
        category: "color-css",
        studioId: "color-css-studio",
        tags: ["color", "picker", "hex", "rgb", "hsl", "palette"],
        popular: true,
        iconName: "Palette",
      },
      {
        id: "css-gradient",
        slug: "css-gradient",
        name: "CSS Gradient Generator",
        description: "Design custom linear and radial gradients with interactive color stops and instant CSS code output.",
        category: "color-css",
        studioId: "color-css-studio",
        tags: ["css", "gradient", "linear", "radial", "design", "code"],
        popular: true,
        iconName: "Sparkles",
      },
      {
        id: "box-shadow-generator",
        slug: "box-shadow-generator",
        name: "CSS Box Shadow Generator",
        description: "Interactively design smooth CSS box shadows with blur, spread, offset controls, and instant code generation.",
        category: "color-css",
        studioId: "color-css-studio",
        tags: ["css", "shadow", "box-shadow", "ui", "design"],
        popular: true,
        iconName: "Layers",
      }
    ]
  },
  {
    id: "converter-studio",
    slug: "converter-studio",
    name: "Converters & Calculators",
    description: "Calculators and unit converters for length, weight, storage, temperature, and loan repayment.",
    category: "converters",
    iconName: "Calculator",
    badge: "Utilities",
    tools: [
      {
        id: "unit-converter",
        slug: "unit-converter",
        name: "Unit Converter",
        description: "Convert length, weight, temperature, area, and digital storage units instantly.",
        category: "converters",
        studioId: "converter-studio",
        tags: ["unit", "converter", "length", "weight", "temperature", "metric"],
        popular: true,
        iconName: "Repeat",
      },
      {
        id: "loan-calculator",
        slug: "loan-calculator",
        name: "Loan & Mortgage Calculator",
        description: "Calculate monthly payments, total interest costs, and repayment schedules for loans or mortgages.",
        category: "converters",
        studioId: "converter-studio",
        tags: ["loan", "mortgage", "finance", "calculator", "interest", "payment"],
        popular: true,
        iconName: "DollarSign",
      }
    ]
  }
];

export const ALL_TOOLS: Tool[] = STUDIOS.flatMap((studio) => studio.tools);
