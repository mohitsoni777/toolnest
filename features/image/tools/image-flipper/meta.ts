import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-012",
  slug: "image-flipper",
  studio: "image",
  name: "Image Flipper",
  title: "Image Flipper – Mirror or Flip Images Horizontally & Vertically",
  description:
    "Flip images horizontally to mirror them, vertically to turn them upside down, or both at once. Live preview, batch flip with ZIP download, and nothing is uploaded.",
  category: "Transform",
  priority: "P0",
  icon: "FlipHorizontal2",
  keywords: ["flip image", "mirror image", "flip image horizontally", "flip image vertically", "mirror selfie", "reverse image online", "flip photo"],
  intro:
    "Image Flipper mirrors a picture left to right, turns it upside down, or does both. It's the quick fix for front-camera selfies with reversed text, for making a product shot face the other way in a layout, or for creating symmetric designs. Flipping moves whole pixels, so the result is an exact mirror image with no blur, and you can flip a whole batch with the same setting and download them together as a ZIP.",
  howTo: [
    "Drop one or more images into the box, or paste one.",
    "Choose Horizontal, Vertical or Both.",
    "Switch between Result and Original to check the preview.",
    "Pick PNG, JPG or WebP and download, copy, or download all images as a ZIP.",
  ],
  faq: [
    {
      q: "What's the difference between flipping and rotating?",
      a: "Flipping creates a mirror image: text reads backwards after a horizontal flip. Rotating turns the picture without mirroring it. Flipping both horizontally and vertically happens to equal a 180° rotation.",
    },
    {
      q: "How do I fix a mirrored selfie?",
      a: "Front cameras often save the mirrored preview, so writing appears reversed. Choose Horizontal to flip it back to how the scene really looked.",
    },
    {
      q: "Does flipping lose quality?",
      a: "No. Each pixel moves to its mirrored position without any resampling, so a PNG result is an exact mirror image. JPG and WebP output are re-compressed at the quality you choose, so pick 90% or higher to keep fine detail.",
    },
    {
      q: "Are my images uploaded?",
      a: "No. Images are flipped by your browser on your device and never sent to a server.",
    },
  ],
  privacy: "local",
});
