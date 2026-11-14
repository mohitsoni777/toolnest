import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-025",
  slug: "css-formatter",
  studio: "developer",
  name: "CSS Formatter",
  title: "CSS Formatter & Beautifier – SCSS and Less Too",
  description: "Beautify CSS, SCSS or Less with Prettier in your browser. Colored code with line numbers, collapsible rules, tab or space indent and line-level syntax errors.",
  category: "CSS Tools",
  priority: "P0",
  icon: "Paintbrush",
  keywords: ["css formatter", "css beautifier", "format css online", "css pretty print", "scss formatter", "less formatter", "unminify css"],
  intro:
    "CSS Formatter turns minified or untidy stylesheets into clean, consistently indented CSS using Prettier. It also formats SCSS and Less, including nesting and variables. If the stylesheet has a syntax error, such as an unclosed block, the message shows the line and column. For plain CSS a second check lists the parts a browser would skip, such as a stray closing brace or a declaration with no property name. Everything runs in your browser and nothing is uploaded.",
  howTo: [
    "Paste your stylesheet into the left box, drop a .css, .scss or .less file onto it, or press Upload. Sample loads an example.",
    "Choose the language (CSS, SCSS or Less), the indent (2 spaces, 4 spaces or a tab) and the quote style.",
    "Read the formatted code on the right with line numbers. Use Wrap for long selectors.",
    "Fold a rule with the arrow in the gutter, or use Collapse all and Expand all to see just the selectors.",
    "Copy the result or download it with the right file extension.",
  ],
  faq: [
    {
      q: "Which formatter does it use?",
      a: "It uses Prettier's CSS, SCSS and Less formatters, loaded in your browser the first time you format something. The output matches what you get from running Prettier on the same file with the same options.",
    },
    {
      q: "Does formatting change how my CSS works?",
      a: "No. Only whitespace, line breaks, the case of hex colors and units, and the quote style change. Selectors, properties, values and the order of rules stay the same, so the cascade is unaffected.",
    },
    {
      q: "What errors does it find?",
      a: "Prettier stops on real syntax errors, such as an unclosed block or string, and the message shows the line and column. For plain CSS, a forgiving parser then lists any parts a browser would silently ignore, for example a closing brace with no opening rule or a property with no name. These are shown as warnings and the formatted output is still produced.",
    },
    {
      q: "Can it format SCSS and Less?",
      a: "Yes, choose SCSS or Less in the Language option. Nesting, variables, mixins and comments written with // are handled by those parsers. The extra browser-skip check only runs for plain CSS.",
    },
    {
      q: "What is the difference between this and the CSS Minifier?",
      a: "The formatter adds whitespace so a person can read the code. The CSS Minifier removes it, along with comments and redundant rules, to make files smaller for production.",
    },
    {
      q: "Is my CSS sent to a server?",
      a: "No. Formatting and checking happen in your browser and your text is not stored. Only your option choices are remembered on this device.",
    },
  ],
  examples: [
    {
      title: "Minified in, readable out",
      body: "a{color:red;margin:0 auto}\n\nBecomes:\na {\n  color: red;\n  margin: 0 auto;\n}",
    },
  ],
  privacy: "local",
});
