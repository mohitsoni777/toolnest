import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-011",
  slug: "image-rotator",
  studio: "image",
  name: "Image Rotator",
  title: "Image Rotator – Rotate Photos 90°, 180° or Any Angle Online",
  description:
    "Rotate images by 90°, 180°, 270° or any custom angle, straighten tilted photos, and choose transparent or colored corners. Live preview, batch download, no upload.",
  category: "Transform",
  priority: "P0",
  icon: "RotateCw",
  keywords: [
    "rotate image",
    "image rotator",
    "rotate photo online",
    "rotate picture 90 degrees",
    "straighten photo",
    "rotate image by angle",
    "rotate png transparent",
  ],
  intro:
    "Image Rotator turns pictures that came out sideways or upside down, and straightens photos with a tilted horizon. Use the 90° and 180° buttons for exact pixel turns with no resampling, or drag the angle slider in half-degree steps for any custom rotation. Choose whether the canvas grows to fit the whole picture, crops away the empty corners, or keeps its original size, and whether those corners stay transparent or take a background color. The live preview lets you flip between the result and the original before you download or copy it.",
  howTo: [
    "Drop one or more images into the box, or paste one.",
    "Click 90° left, 90° right or 180°, or drag the Angle slider for a custom angle.",
    "Pick a canvas mode: Fit whole image, Crop corners (best for straightening) or Keep size.",
    "Keep the corners transparent or turn that off and choose a background color.",
    "Switch between Result and Original to compare, then download, copy, or download all as a ZIP.",
  ],
  faq: [
    {
      q: "Does rotating reduce image quality?",
      a: "Turns of 90°, 180° and 270° move every pixel to an exact new position, so a PNG stays pixel-identical (a JPG is re-saved at the quality you choose). Other angles must resample the image, which softens it very slightly; the tool uses the browser's high-quality smoothing.",
    },
    {
      q: "How do I straighten a crooked horizon?",
      a: "Drag the Angle slider by small amounts (it moves in 0.5° steps; arrow keys work too) until the horizon is level in the preview, then choose Crop corners so the result has no empty triangles. A 2° correction on a 4:3 photo keeps roughly 96% of the width.",
    },
    {
      q: "Why are the corners transparent or white?",
      a: "Rotating by an angle that isn't a multiple of 90° leaves empty triangles around the picture. PNG and WebP can keep them transparent; JPG can't store transparency, so it fills them with the background color you choose (white by default).",
    },
    {
      q: "Which way does a positive angle turn?",
      a: "Positive angles turn the image clockwise and negative angles counterclockwise, so 90° and −270° give the same result.",
    },
    {
      q: "Are my images uploaded?",
      a: "No. Rotation happens on a canvas in your browser, so your images stay on your device.",
    },
  ],
  privacy: "local",
});
