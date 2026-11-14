import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-020",
  slug: "xml-formatter",
  studio: "developer",
  name: "XML Formatter",
  title: "XML Formatter & Beautifier – Indent XML Online",
  description: "Format and indent XML in your browser. Colored code with line numbers, collapsible nodes, word wrap and exact line and column errors for malformed XML.",
  category: "XML Tools",
  priority: "P0",
  icon: "FileCode",
  keywords: ["xml formatter", "format xml online", "xml beautifier", "xml pretty print", "indent xml", "xml validator", "prettify xml"],
  intro:
    "XML Formatter re-indents XML so that nested elements are easy to read. It checks that the document is well-formed first and, if not, points to the exact line and column with an explanation, such as a closing tag that does not match the one that was opened. Comments, CDATA sections, processing instructions, the XML declaration, DOCTYPE, attribute order and entities are kept exactly as written, and text mixed with elements is left alone so the meaning of the document does not change. Everything runs in your browser.",
  howTo: [
    "Paste XML into the left box, drop a file onto it, or press Upload. Sample loads an example.",
    "Choose an indent (2 or 4 spaces, or a tab) and any extra options, such as writing empty elements as <a/>.",
    "Read the formatted XML on the right, with line numbers. Use Wrap for long lines.",
    "Fold elements with the arrows in the gutter, or use Collapse all and Expand all.",
    "If the XML is malformed, read the line, column and message; the line is highlighted in your input.",
    "Copy the result or download it as a .xml file.",
  ],
  faq: [
    {
      q: "Does formatting change my XML?",
      a: "Only whitespace between elements changes. Element and attribute names, attribute order and quote style, comments, CDATA, entities and the declaration are kept. Text that sits next to child elements (mixed content, as in <p>Hello <b>world</b></p>) is left exactly as written. By default spaces around text inside an element are trimmed; turn that off to keep them.",
    },
    {
      q: "What errors does it detect?",
      a: "It checks well-formedness: mismatched or unclosed tags, more than one root element, text outside the root, unquoted or duplicate attributes, a bare ampersand or less-than sign, and unterminated comments, CDATA or DOCTYPE. A second check with the fast-xml-parser library adds a warning if it finds anything else. It does not validate against a DTD or XSD schema.",
    },
    {
      q: "Why are empty elements written as <a></a>?",
      a: "Elements are written the way you wrote them: <a/> stays <a/> and <a></a> stays <a></a>. Turn on the option to write every empty element as <a/> if you prefer the short form.",
    },
    {
      q: "How do I collapse and expand nodes?",
      a: "Every line that starts a block shows an arrow in the gutter. Click it to hide the lines inside, or use Collapse all and Expand all in the header. Folding only changes what you see, not the text you copy or download.",
    },
    {
      q: "Can it format SVG, RSS, SOAP or Android layout files?",
      a: "Yes. They are all XML. Namespaces such as xmlns:xsi are kept as written. HTML pages are not always well-formed XML, so use the HTML Formatter for those.",
    },
    {
      q: "Is my XML uploaded anywhere?",
      a: "No. Parsing and formatting happen in your browser, and your text is not stored. Only your option choices are remembered on this device.",
    },
  ],
  examples: [
    {
      title: "One line in, readable out",
      body: '<note><to>Tove</to><from>Jani</from><body>Remember me</body></note>\n\nBecomes:\n<note>\n  <to>Tove</to>\n  <from>Jani</from>\n  <body>Remember me</body>\n</note>',
    },
  ],
  privacy: "local",
});
