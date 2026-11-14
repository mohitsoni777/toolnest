import { defineTool } from "@/types/tool";

export default defineTool({
  id: "DEV-026",
  slug: "css-minifier",
  studio: "developer",
  name: "CSS Minifier",
  title: "CSS Minifier – Compress CSS and See the Size Saved",
  description: "Minify CSS by removing comments and whitespace, shortening values and merging rules with csso. See the exact bytes saved. Runs in your browser.",
  category: "CSS Tools",
  priority: "P0",
  icon: "Minimize2",
  keywords: ["css minifier", "minify css", "compress css", "css minify online", "remove css comments", "css compressor", "reduce css size"],
  intro:
    "CSS Minifier shrinks a stylesheet for production by removing comments and whitespace, shortening values such as #ff0000 to red and 0px to 0, and, if you allow it, merging duplicate rules with the csso optimizer. It shows the original size, the minified size and the percentage saved. Parts of the CSS that a browser would ignore anyway are listed with their line and column so you can see what was left out. Everything runs in your browser and nothing is uploaded.",
  howTo: [
    "Paste your CSS into the left box, drop a .css file onto it, or press Upload. Sample loads an example.",
    "Choose whether to remove all comments or keep license comments that start with /*!.",
    "Leave Merge and reorder rules on for the smallest output, or turn it off to keep rules in their original order.",
    "Read the minified CSS on the right and the bytes saved underneath.",
    "Copy the result or download it as a .css file.",
  ],
  faq: [
    {
      q: "What does the minifier change?",
      a: "It removes comments, line breaks and spaces, drops the last semicolon in each block, shortens colors and lengths (#ff0000 becomes red, 0px becomes 0, margin:0 0 0 0 becomes margin:0) and removes empty rules and duplicate declarations. The page renders the same.",
    },
    {
      q: "What does Merge and reorder rules do?",
      a: "It lets csso restructure the stylesheet: rules with identical declarations are merged into one selector list, and duplicates are removed. This gives the smallest files and is safe for most CSS. In rare cases, rules that depend on their exact order for the cascade can behave differently, so turn it off if something looks wrong.",
    },
    {
      q: "How are comments handled?",
      a: "By default every comment is removed. Choose Keep license comments to preserve comments that start with /*!, which is the convention for copyright notices that must stay in distributed files.",
    },
    {
      q: "Why does it list parts that were left out?",
      a: "The minifier reads CSS the way a browser does, and a browser skips anything it cannot parse, such as a closing brace with no rule or a declaration with no property name. Those parts are dropped from the output and listed with their line and column so you can fix the source.",
    },
    {
      q: "Does it minify SCSS or Less?",
      a: "No. It works on plain CSS only. Compile SCSS or Less to CSS first, then minify the result. To tidy SCSS or Less source, use the CSS Formatter.",
    },
    {
      q: "Is my CSS uploaded anywhere?",
      a: "No. Minifying happens in your browser and your text is not stored. Only your option choices are remembered on this device.",
    },
  ],
  examples: [
    {
      title: "Shorter values and no whitespace",
      body: "a {\n  color: #ff0000;\n  margin: 0px 0px 0px 0px;\n}\n\nBecomes:\na{color:red;margin:0}",
    },
  ],
  privacy: "local",
});
