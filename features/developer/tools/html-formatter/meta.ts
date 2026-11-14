import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-021",
  slug: "html-formatter",
  studio: "developer",
  name: "HTML Formatter",
  title: "HTML Formatter & Beautifier – Indent HTML Online",
  description: "Format and indent HTML, with its inline CSS and JavaScript, using Prettier in your browser. Line numbers, collapsible tags, wrap and a check for unclosed tags.",
  category: "HTML Tools",
  priority: "P0",
  icon: "FileCode2",
  keywords: ["html formatter", "html beautifier", "format html online", "html pretty print", "indent html", "html code formatter", "html validator"],
  intro:
    "HTML Formatter cleans up messy or minified HTML with Prettier, the same formatter many teams run on their code. Tags are indented, long attribute lists are wrapped, and the CSS inside style tags and the JavaScript inside script tags are formatted too. A separate structure check reports unclosed or unexpected tags, duplicate attributes and ids, images without alt text and obsolete elements, each with its line and column. Everything runs in your browser and nothing is uploaded.",
  howTo: [
    "Paste HTML into the left box, drop a .html file onto it, or press Upload. Sample loads an example.",
    "Pick the indent, the line width and how whitespace is treated. Turn off Format inline CSS and JavaScript if you only want the tags indented.",
    "Read the formatted HTML on the right with line numbers. Use Wrap for long lines.",
    "Collapse a tag with the arrow in the gutter, or use Collapse all and Expand all.",
    "Check the problems list under the editors for unclosed tags, duplicate ids and missing alt text.",
    "Copy the result or download it as an .html file.",
  ],
  faq: [
    {
      q: "Which formatter does it use?",
      a: "It uses Prettier (its HTML, CSS and JavaScript formatters) loaded in your browser the first time you format something. The result matches what you would get from running Prettier on the same HTML with the same options.",
    },
    {
      q: "What does the whitespace setting do?",
      a: "In HTML, spaces between inline elements such as <span> or <a> can change how a page looks. CSS (the default) respects that for inline elements. Strict never adds or removes whitespace around tags that could change rendering. Ignore treats all whitespace as insignificant, which gives tidier output but can add or remove a visible space.",
    },
    {
      q: "What problems does the checker find?",
      a: "Unclosed tags, closing tags with no opening tag, tags closed in the wrong order, duplicate attributes, duplicate ids, images without an alt attribute and obsolete tags such as <font> and <center>. It knows that tags like <p>, <li> and <td> may legally omit their end tag. It is a quick structure check, not a full HTML validator.",
    },
    {
      q: "Why did formatting fail?",
      a: "Prettier stops on a closing tag that cannot match, such as </div> when a <span> is still open. The message shows the line and column. Fix that spot and the output appears. The checker list often explains what was left open.",
    },
    {
      q: "Does it change what my page does?",
      a: "It only changes whitespace and line breaks in tags, and layout of the CSS and JavaScript inside the page. Code inside a <pre> or <textarea> is left alone. If you need to be sure, keep Whitespace on Strict.",
    },
    {
      q: "Is my HTML sent to a server?",
      a: "No. Formatting and checking happen in your browser and your text is not stored. Only your option choices are remembered on this device.",
    },
  ],
  examples: [
    {
      title: "Minified in, readable out",
      body: '<ul><li>One<li>Two</ul>\n\nBecomes:\n<ul>\n  <li>One</li>\n  <li>Two</li>\n</ul>',
    },
  ],
  privacy: "local",
});
