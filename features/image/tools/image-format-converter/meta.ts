import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-005",
  slug: "image-format-converter",
  studio: "image",
  name: "Image Format Converter",
  title: "Image Format Converter – PNG, JPG, WebP, BMP, ICO & HEIC",
  description:
    "Convert images between PNG, JPG, WebP, BMP and ICO (plus AVIF where supported), including HEIC and TIFF photos. Batch convert and download a ZIP, all in your browser.",
  category: "Conversion",
  priority: "P0",
  icon: "Repeat",
  keywords: [
    "image converter",
    "png to jpg",
    "jpg to png",
    "webp to png",
    "png to webp",
    "heic to jpg",
    "png to ico",
    "convert image to bmp",
  ],
  intro:
    "Image Format Converter changes the file type of your pictures without uploading them. Turn PNG into JPG for smaller photos, JPG into PNG for lossless editing, anything into WebP for the web, or a logo into a multi-size ICO favicon. It also reads formats many apps struggle with, such as iPhone HEIC photos, TIFF scans and AVIF, and writes 24- or 32-bit BMP files. Transparent areas are filled with a color you choose when the target format can't store transparency, and whole batches download as one ZIP.",
  howTo: [
    "Drop the images you want to convert (any mix of formats).",
    "Choose the target format: JPG, PNG, WebP, BMP or ICO (AVIF appears when your browser can encode it).",
    "Adjust the quality for JPG/WebP, the fill color for transparency, or the icon sizes for ICO.",
    "Click Convert images and download each file, or all of them as a ZIP.",
  ],
  faq: [
    {
      q: "Why isn't AVIF offered as an output format?",
      a: "Converting to AVIF uses the browser's built-in image encoder, and most browsers can read AVIF but not write it from a web page. The converter checks this when the page loads and only lists AVIF when it works; converting from AVIF works everywhere AVIF images display.",
    },
    {
      q: "What happens to transparency when I convert PNG to JPG?",
      a: "JPG has no transparency, so transparent pixels are blended onto the fill color you pick (white by default). PNG, WebP, ICO and 32-bit BMP keep transparency as it is.",
    },
    {
      q: "Which sizes go into an ICO file?",
      a: "The favicon set contains 16, 32 and 48 px images; the app icon set adds 24, 64, 128 and 256 px. Each size is stored as a PNG inside the ICO container, which Windows Vista and later and all current browsers support. Non-square images are padded or center-cropped to a square.",
    },
    {
      q: "Can I convert HEIC photos from my iPhone?",
      a: "Yes. HEIC/HEIF photos are decoded in your browser with a bundled converter (Safari can decode them natively), then saved in the format you choose. Large photos can take a few seconds each.",
    },
    {
      q: "Are my files uploaded?",
      a: "No. Every conversion runs locally in your browser, so the images never leave your device, and there is no limit on how many you convert apart from your device's memory.",
    },
  ],
  privacy: "local",
});
