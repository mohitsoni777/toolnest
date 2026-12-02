import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-014",
  slug: "contrast-adjuster",
  studio: "image",
  name: "Image Contrast Adjuster",
  title: "Contrast Adjuster – Increase or Reduce Image Contrast Online",
  description:
    "Increase or reduce image contrast with a live before/after slider and histogram, plus an auto-levels stretch for flat, hazy photos. Private and free in your browser.",
  category: "Adjustments",
  priority: "P0",
  icon: "Contrast",
  keywords: [
    "contrast adjuster",
    "increase contrast of image",
    "image contrast online",
    "reduce contrast photo",
    "auto levels online",
    "fix washed out photo",
  ],
  intro:
    "Contrast Adjuster makes flat, hazy pictures punchier or softens harsh ones. Drag the slider to spread tones apart or pull them together, centered on middle gray or on the photo's own average tone so its overall brightness stays the same. For washed-out scans and foggy shots, the auto-levels option first stretches the darkest and brightest tones to full black and white. A live histogram compares the original with the result and reports average brightness, contrast (standard deviation) and how many pixels are clipped to pure black or white.",
  howTo: [
    "Drop one or more images into the box, or paste one.",
    "Drag the Contrast slider: positive values add contrast, negative values reduce it.",
    "Choose whether contrast is centered on middle gray or on the image's average tone.",
    "Turn on auto levels for flat or hazy photos, and watch the histogram widen.",
    "Compare before and after, then download or copy. Use Reset adjustments to start over.",
  ],
  faq: [
    {
      q: "How is contrast calculated?",
      a: "Each color value v becomes (v − pivot) × (1 + amount ÷ 100) + pivot, the same linear formula as CSS contrast(). The pivot is middle gray (127.5) or the image's average tone, so +25 spreads tones 25% further from that center.",
    },
    {
      q: "What does auto levels do?",
      a: "It finds the darkest and brightest tones, ignoring the most extreme 0.5% of pixels at each end, and stretches that range to full black and white. It uses brightness rather than separate color channels, so colors don't shift.",
    },
    {
      q: "How do I read the histogram?",
      a: "It shows how many pixels have each brightness, from shadows on the left to highlights on the right. The gray area is the original and the blue line the result; more contrast spreads the shape wider, less contrast squeezes it toward the middle.",
    },
    {
      q: "Are my photos uploaded?",
      a: "No. Contrast is adjusted on your device with a lookup table applied to every pixel, and nothing is sent anywhere.",
    },
  ],
  privacy: "local",
});
