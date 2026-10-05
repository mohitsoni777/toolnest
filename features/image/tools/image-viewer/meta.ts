import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-001",
  slug: "image-viewer",
  studio: "image",
  name: "Image Viewer",
  title: "Image Viewer – Zoom, Pan, Rotate & Inspect Pixels Online",
  description:
    "Open JPG, PNG, WebP, HEIC, TIFF and SVG images in your browser. Zoom to the pixel grid, pan, rotate, read pixel colors and see file and camera details.",
  category: "Viewer",
  priority: "P0",
  icon: "ScanSearch",
  keywords: [
    "online image viewer",
    "view image online",
    "photo viewer",
    "heic viewer",
    "tiff viewer online",
    "zoom image online",
    "pixel color picker from image",
    "image dimensions checker",
  ],
  intro:
    "Image Viewer opens photos and graphics straight from your device and lets you inspect them closely. Zoom from a full-window fit down to individual pixels with a pixel grid, drag to pan, rotate in 90° steps, switch the background to check transparency, and point at any pixel to read its exact color. A side panel lists the file format, size, dimensions, aspect ratio and camera details such as exposure and date taken. It also opens HEIC and TIFF files that most browsers can't show on their own.",
  howTo: [
    "Drop one or more images into the box, click to choose them, or paste an image.",
    "Scroll, pinch or use the + and − buttons to zoom; drag to pan; press Fit or 1:1 to reset.",
    "Rotate with the arrow buttons and switch the background between grid, light and dark.",
    "Zoom to 600% or more to see the pixel grid, and click a pixel to pick and copy its hex color.",
    "Copy the image to the clipboard or download it (rotated, if you turned it).",
  ],
  faq: [
    {
      q: "Which image formats can it open?",
      a: "Anything your browser can display, such as JPG, PNG, WebP, AVIF, GIF, BMP, ICO and SVG, plus HEIC/HEIF photos from iPhones and TIFF files, which are converted in your browser for viewing. Animated GIFs and WebPs show their first frame.",
    },
    {
      q: "How do I see individual pixels?",
      a: "Zoom to 600% or more (or press 1 for actual size and keep zooming). Smoothing switches off above 200% so pixels stay crisp, and the pixel grid outlines each pixel. Point at a pixel to see its coordinates, hex code and RGB values.",
    },
    {
      q: "Does rotating change my original file?",
      a: "No. Rotation only changes the view until you choose “Download rotated”, which saves a new copy in the same format (PNG for formats the browser can't write). The original file on your device is never modified.",
    },
    {
      q: "Are my images uploaded?",
      a: "No. Images are decoded and displayed by your browser on your own device. Nothing is sent to a server, which is why the viewer also works offline once the page has loaded.",
    },
    {
      q: "What keyboard shortcuts are there?",
      a: "Click the image first, then use + and − to zoom, 0 to fit, 1 for actual size, the arrow keys to pan, R and Shift+R to rotate, G for the pixel grid, F for fullscreen and [ ] to move between several images.",
    },
  ],
  privacy: "local",
});
