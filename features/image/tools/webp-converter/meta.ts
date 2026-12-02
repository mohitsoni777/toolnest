import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-007",
  slug: "webp-converter",
  studio: "image",
  name: "WEBP Converter",
  title: "WebP Converter – Convert JPG/PNG to WebP and WebP to PNG or JPG",
  description:
    "Convert JPG, PNG, GIF and HEIC images to WebP with a quality slider, or turn WebP files back into PNG or JPG. Batch convert to a ZIP, privately in your browser.",
  category: "Conversion",
  priority: "P0",
  icon: "FileImage",
  keywords: [
    "webp converter",
    "convert to webp",
    "jpg to webp",
    "png to webp",
    "webp to png",
    "webp to jpg",
    "batch webp converter",
  ],
  intro:
    "WebP is a modern image format that stores photos and graphics in noticeably smaller files than JPG or PNG while supporting transparency. This converter encodes any image your browser can open into WebP with an adjustable quality, and decodes WebP files back into PNG (lossless) or JPG for apps and sites that don't accept WebP. Each result shows the size change, the file list tells you whether a WebP is lossy, lossless, transparent or animated, and a whole batch downloads as one ZIP.",
  howTo: [
    "Choose Images → WebP or WebP → PNG or JPG.",
    "Drop the files you want to convert; WebP files show whether they are lossy, lossless or animated.",
    "Set the WebP quality, or pick PNG or JPG (with quality and a fill color for transparency).",
    "Click Convert and download each file or all of them as a ZIP.",
  ],
  faq: [
    {
      q: "How much smaller are WebP files?",
      a: "Google's comparison found lossy WebP files 25–34% smaller than JPGs of similar quality, and lossless WebP about 26% smaller than PNG. Results depend on the picture, so each converted file shows its exact size change.",
    },
    {
      q: "Why can't I convert to WebP in Safari?",
      a: "Safari displays WebP images but its canvas can't encode them, so converting to WebP needs Chrome, Edge or Firefox. Converting WebP to PNG or JPG works in every current browser, including Safari.",
    },
    {
      q: "Is WebP to PNG lossless?",
      a: "Yes. PNG stores the decoded pixels exactly, including transparency, so nothing is lost beyond what the WebP already discarded. The PNG is usually larger than the WebP because PNG compression is less efficient.",
    },
    {
      q: "What about animated WebP or GIF files?",
      a: "Browsers decode only the first frame onto a canvas, so animated files convert to a still image of their first frame. The file list marks animated WebPs so you know before converting.",
    },
    {
      q: "Are my images uploaded?",
      a: "No. Encoding and decoding use your browser's built-in image codecs on your device, and nothing is sent to a server.",
    },
  ],
  examples: [
    {
      title: "Keep the transparent background of a logo",
      body: "For a WebP logo that needs to open in a PNG-only editor, choose WebP to PNG. Transparent pixels stay transparent, and the resulting file may be larger.",
    },
  ],
  privacy: "local",
});
