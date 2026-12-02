import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-002",
  slug: "image-resizer",
  studio: "image",
  name: "Image Resizer",
  title: "Image Resizer – Resize JPG, PNG & WebP Online Without Uploading",
  description:
    "Resize images by pixels or percentage, keep the aspect ratio, and batch-resize many photos at once. Runs in your browser — no uploads, no watermark.",
  category: "Resize",
  priority: "P0",
  icon: "Scaling",
  keywords: ["image resizer", "resize image", "resize photo online", "resize jpg", "resize png", "batch resize images", "change image size"],
  intro:
    "Image Resizer changes the pixel dimensions of your photos and graphics. Set an exact width or height, scale by percentage, or fit images inside a box while keeping their proportions. It uses high-quality step-down scaling for sharp results and can resize a whole batch with the same settings, then save them as JPG, PNG or WebP.",
  howTo: [
    "Drop one or more images into the box (you can also paste an image).",
    "Choose Pixels or Percentage and enter the new size.",
    "Keep aspect ratio on to avoid stretching; the preview updates live.",
    "Pick an output format and quality, then download one image or all of them as a ZIP.",
  ],
  faq: [
    {
      q: "Will resizing reduce image quality?",
      a: "Making an image smaller keeps it sharp because the tool scales down in steps with high-quality smoothing. Making an image much larger cannot add detail, so enlarged photos look softer.",
    },
    {
      q: "What does “keep aspect ratio” do when I enter both width and height?",
      a: "The image is scaled to fit inside that width × height box without being stretched, so one side may end up smaller than the number you entered.",
    },
    {
      q: "Are my photos uploaded?",
      a: "No. Images are decoded and resized by your browser on your device. Nothing is sent to a server.",
    },
    {
      q: "Which format should I choose?",
      a: "Use JPG or WebP for photos to keep files small, and PNG for screenshots, logos or images that need a transparent background. WebP gives the smallest files in modern browsers.",
    },
  ],
  examples: [
    {
      title: "Resize a landscape photo without stretching it",
      body: "A 4000 × 3000 photo has a 4:3 aspect ratio. With proportions locked, setting the width to 1200 pixels produces a 1200 × 900 image.",
    },
  ],
  privacy: "local",
});
