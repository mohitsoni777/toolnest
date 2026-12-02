import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-018",
  slug: "sharpen-tool",
  studio: "image",
  name: "Sharpen an Image",
  title: "Sharpen Image Online – Unsharp Mask with Amount, Radius & Threshold",
  description:
    "Sharpen soft photos with an adjustable unsharp mask (amount, radius, threshold) or a classic 3×3 kernel, add detail enhancement, and check results at 100%. No upload.",
  category: "Effects",
  priority: "P0",
  icon: "Focus",
  keywords: ["sharpen image", "unsharp mask online", "sharpen photo", "make image clearer", "fix blurry photo", "image clarity", "sharpen jpg"],
  intro:
    "Sharpen Tool makes soft photos crisper by boosting contrast along edges. The unsharp mask gives full control: Amount sets the strength, Radius the width of the edges affected, and Threshold leaves smooth areas such as skin and sky untouched so noise isn't exaggerated. Detail enhancement adds a wide, gentle local-contrast boost for extra punch, and a classic 3×3 convolution kernel is available for a quick fixed sharpen. A 100% view processes a full-resolution crop so you can judge fine detail before downloading.",
  howTo: [
    "Drop one or more images into the box, or paste one.",
    "Choose Unsharp mask (recommended) or the 3×3 kernel.",
    "Set Amount, Radius and Threshold, and add Detail enhancement if the photo looks flat.",
    "Switch the preview to 100% and drag on the thumbnail to inspect different areas.",
    "Compare before and after, then download or copy. Use Reset adjustments to start over.",
  ],
  faq: [
    {
      q: "How does an unsharp mask work?",
      a: "It blurs a copy of the image with a Gaussian of the chosen radius, subtracts it to find the edges, and adds that difference back: sharpened = original + amount × (original − blurred). Pixels whose difference is below the threshold are skipped.",
    },
    {
      q: "What does the 3×3 kernel do?",
      a: "It convolves each pixel with the kernel [0 −a 0; −a 1+4a −a; 0 −a 0], where a is the amount (100% gives the classic [0 −1 0; −1 5 −1; 0 −1 0]). It always works on the nearest neighbours, so its effect is fixed in width.",
    },
    {
      q: "What settings should I start with?",
      a: "For photos viewed on screen, try amount 60–120%, radius 0.8–1.5 px and threshold 2–5. Use a higher threshold for portraits to keep skin smooth, and check the result at 100% for bright halos along edges, which mean the amount or radius is too high.",
    },
    {
      q: "Can sharpening fix an out-of-focus or blurry photo?",
      a: "It can make slightly soft images look crisper, but it can't recover detail that was never captured. Strong motion blur or missed focus can't be undone by sharpening; too much just adds halos and noise.",
    },
    {
      q: "Are my images uploaded?",
      a: "No. Sharpening runs in your browser on your device; downloads are processed at full resolution locally.",
    },
  ],
  privacy: "local",
});
