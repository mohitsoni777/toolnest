// The package ships a ready-made browser bundle that needs no Node modules. It has no types of its own.
declare module "html-minifier-terser/dist/htmlminifier.esm.bundle" {
  export { minify } from "html-minifier-terser";
  export type { Options } from "html-minifier-terser";
}
