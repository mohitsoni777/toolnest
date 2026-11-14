import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-022",
  slug: "html-minifier",
  studio: "developer",
  name: "HTML Minifier",
  title: "HTML Minifier – Compress HTML, CSS and JS Online",
  description: "Minify HTML by removing comments and extra whitespace, and compress the inline CSS and JavaScript too. See the exact bytes saved. Runs in your browser.",
  category: "HTML Tools",
  priority: "P0",
  icon: "Minimize2",
  keywords: ["html minifier", "minify html", "compress html", "html minify online", "remove html comments", "html whitespace remover", "minify inline css js"],
  intro:
    "HTML Minifier makes a page smaller by removing comments, collapsing whitespace and shortening markup, using the html-minifier-terser library inside your browser. Inline CSS in style tags and JavaScript in script tags are compressed as well, and the original size, the minified size and the percentage saved are shown right away. Safe options are on by default; riskier ones, such as removing optional tags or attribute quotes, are off until you choose them. Nothing is uploaded.",
  howTo: [
    "Paste your HTML into the left box, drop a .html file onto it, or press Upload. Sample loads an example page.",
    "Leave the default options on, or switch individual ones: remove comments, collapse whitespace, compress inline CSS and JavaScript.",
    "Open More savings for options that shrink the page further but are less forgiving, such as removing optional tags.",
    "Check the size savings under the editors and read the minified HTML on the right.",
    "Copy the result or download it as a .html file. If the HTML cannot be parsed, the message shows where.",
  ],
  faq: [
    {
      q: "Is it safe to minify HTML?",
      a: "With the default options, yes for almost all pages: only comments and redundant whitespace are removed and inline CSS and JavaScript are compressed. Whitespace between inline elements can matter visually, so turn on Keep one space between inline elements if text runs together after minifying. Always test the result on a copy of your page.",
    },
    {
      q: "What do the extra options do?",
      a: "Collapse boolean attributes turns disabled=\"disabled\" into disabled. Remove redundant attributes drops values that equal the browser default, such as type=\"text\" on an input. Remove attribute quotes writes class=a instead of class=\"a\" when allowed. Remove optional tags leaves out end tags such as </li> and </p>, which HTML permits. These are valid HTML but can confuse other tools that read your markup.",
    },
    {
      q: "Does it minify the CSS and JavaScript inside the page?",
      a: "Yes. Style elements are compressed with clean-css and script elements with Terser, both bundled with the library. Linked files (script src, link href) are not fetched, so minify those separately. JavaScript that cannot be parsed is left unchanged.",
    },
    {
      q: "How much smaller will my page get?",
      a: "Pages written with indentation and comments usually lose 10 to 30 percent of their bytes. The exact numbers for your HTML are shown under the editors. Gzip or Brotli compression on your server shrinks the file further and works together with minifying.",
    },
    {
      q: "Why does it say the HTML could not be parsed?",
      a: "The minifier stops when a tag is cut off, for example a final <a with no closing bracket. The message shows the text near the problem with its line and column. Most other mistakes, such as an extra closing tag, are passed through unchanged.",
    },
    {
      q: "Is my HTML uploaded?",
      a: "No. The minifier loads into your browser the first time you use it and everything runs locally. Your text is not stored. Only your option choices are remembered on this device.",
    },
  ],
  examples: [
    {
      title: "Whitespace and comments",
      body: '<div>\n  <!-- note -->\n  <p>  Hello   world  </p>\n</div>\n\nBecomes:\n<div><p>Hello world</p></div>',
    },
  ],
  privacy: "local",
});
