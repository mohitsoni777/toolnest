import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-003",
  slug: "image-cropper",
  studio: "image",
  name: "Image Cropper",
  title: "Image Cropper – Crop Photos Free, by Ratio, Circle or Social Size",
  description:
    "Crop images freely or to 1:1, 4:3, 16:9 and circle shapes, straighten with rotation, and use Instagram, YouTube and LinkedIn sizes. Private, in your browser.",
  category: "Crop",
  priority: "P0",
  icon: "Crop",
  keywords: [
    "image cropper",
    "crop image online",
    "crop photo",
    "circle crop image",
    "crop image to square",
    "crop image 16:9",
    "instagram crop size",
    "youtube thumbnail size crop",
  ],
  intro:
    "Image Cropper trims photos and graphics to exactly the part you want. Drag the handles for a free-form crop, or lock the box to a ratio such as 1:1, 4:3, 3:2, 16:9 or 9:16, or a custom ratio you type. Circle mode makes round profile pictures with transparent corners, and social media presets crop and resize to the recommended upload sizes for Instagram, Facebook, X, LinkedIn, YouTube and Pinterest. A rotation slider straightens tilted horizons while a rule-of-thirds grid helps with composition.",
  howTo: [
    "Drop an image into the box, click to choose one, or paste it.",
    "Pick a crop shape (Free, Original, a ratio, Circle) or a social media size.",
    "Drag the photo to position it, zoom with the slider or your mouse wheel, and drag the white handles in Free mode.",
    "Straighten the picture with the rotation slider or turn it 90° with the buttons.",
    "Choose PNG, JPG or WebP and download the crop or copy it to the clipboard.",
  ],
  faq: [
    {
      q: "How do I make a round profile picture?",
      a: "Choose Circle (or the Round profile picture size), position your face inside the circle and save as PNG or WebP. The corners outside the circle are transparent; JPG can't store transparency, so they become white instead.",
    },
    {
      q: "Does cropping reduce image quality?",
      a: "No. The crop keeps the original pixels of the area you select at full resolution. Only resizing to a social media size or saving as JPG/WebP at lower quality changes pixels, and rotating by angles other than 90° resamples the image slightly.",
    },
    {
      q: "Are the social media sizes current?",
      a: "They are the commonly recommended upload sizes, such as 1080 × 1350 for Instagram portrait posts, 1280 × 720 for YouTube thumbnails and 1584 × 396 for LinkedIn banners. Platforms occasionally change them, so check their help pages for critical work.",
    },
    {
      q: "What happens to the corners when I rotate by a small angle?",
      a: "The crop box can include the empty corners outside the rotated photo. Zoom in slightly until the box sits inside the picture to avoid them; in PNG or WebP any uncovered corner is transparent.",
    },
    {
      q: "Is my image uploaded?",
      a: "No. Cropping, rotating and saving all happen in your browser on your device, so your photos are never sent to a server.",
    },
  ],
  examples: [
    {
      title: "Make a square profile image",
      body: "Choose the 1:1 ratio and position the crop around the face. For a circular image with transparent corners, choose Circle and save as PNG.",
    },
  ],
  privacy: "local",
});
