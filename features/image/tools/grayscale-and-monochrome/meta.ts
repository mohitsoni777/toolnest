import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-019",
  slug: "grayscale-and-monochrome",
  studio: "image",
  name: "Grayscale and Black-and-White Image Converter",
  title: "Grayscale & Black and White Converter – Film Filters, Dithering",
  description:
    "Convert photos to grayscale, pure black and white (with Otsu threshold and dithering) or a film look with grain and toning. Live before/after, batch, no upload.",
  category: "Effects",
  priority: "P0",
  icon: "Contrast",
  keywords: [
    "grayscale image",
    "black and white photo converter",
    "convert image to grayscale",
    "monochrome image",
    "black and white filter",
    "dither image",
    "film grain effect",
  ],
  intro:
    "Grayscale & Monochrome turns color pictures into black-and-white images three ways. Grayscale keeps every shade, using perceptual luminance or classic black-and-white film filters (red for dramatic skies, yellow for natural ones, green for foliage, plus an infrared look). Black & white reduces the image to pure black and white with a manual or automatic (Otsu) threshold and optional Floyd–Steinberg or ordered dithering, which is ideal for printing, stencils, e-ink and retro graphics. Film adds a gentle S-curve, realistic grain and warm or cool toning. A contrast slider and before/after histogram help fine-tune the result.",
  howTo: [
    "Drop one or more images into the box, or paste one.",
    "Choose Grayscale, Black & white or Film.",
    "Pick a conversion: Luminance for natural results, or a color filter to change how colors translate to gray.",
    "Adjust contrast; for black and white set the threshold (or use Otsu) and dithering, for film set grain and toning.",
    "Compare before and after (use 100% to see dots and grain), then download or copy.",
  ],
  faq: [
    {
      q: "Which grayscale conversion is most accurate?",
      a: "Luminance uses the Rec. 709 weights (0.2126 R + 0.7152 G + 0.0722 B) that match how bright colors look to us. Rec. 601 luma (0.299, 0.587, 0.114) is the older TV and JPEG standard. A plain average makes blues look too bright and greens too dark.",
    },
    {
      q: "What do the color filters do?",
      a: "They mix the color channels the way colored lens filters affected black-and-white film: red (100% red channel) darkens blue skies and makes clouds pop, yellow (34% red, 66% green) is subtler, green lightens foliage, blue gives a hazy, moody look, and the infrared mix makes leaves glow white.",
    },
    {
      q: "How does the automatic threshold work?",
      a: "It uses Otsu's method: it tries every gray level and picks the one that best separates the image into two groups of dark and light pixels (maximizing the variance between them). It works well for documents, signatures and high-contrast scenes.",
    },
    {
      q: "What is dithering?",
      a: "With only black and white available, dithering simulates gray shades with patterns of dots. Floyd–Steinberg spreads each pixel's rounding error to its neighbours for a natural, grainy look; ordered dithering uses a repeating 4×4 Bayer pattern for a regular, retro look.",
    },
    {
      q: "Are my images uploaded?",
      a: "No. The conversion runs on your device in the browser; downloads are processed at full resolution locally.",
    },
  ],
  privacy: "local",
});
