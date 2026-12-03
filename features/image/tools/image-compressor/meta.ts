import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-004",
  slug: "image-compressor",
  studio: "image",
  name: "Image Compressor",
  title: "Image Compressor – Compress JPG, PNG or WebP to a Target KB Size",
  description:
    "Compress JPG, PNG, WebP and HEIC images by quality or to a target size in KB, compare before and after, and batch-download as ZIP. Nothing is uploaded.",
  category: "Optimization",
  priority: "P0",
  icon: "FileArchive",
  keywords: [
    "image compressor",
    "compress image",
    "reduce image size",
    "compress jpg",
    "compress png",
    "compress image to 100kb",
    "photo size reducer",
    "bulk image compressor",
  ],
  intro:
    "Image Compressor makes photos and graphics smaller so they upload faster, fit email and form limits, and load quickly on websites. Choose a quality level or a maximum file size in KB, and each image is re-encoded with the best settings that fit. JPG, WebP and AVIF use lossy compression, PNGs are reduced to a 256-color (or smaller) palette, and an optional size limit shrinks oversized photos. A live before/after slider shows the first image at your settings, and the whole batch downloads as a ZIP.",
  howTo: [
    "Drop your images into the box (as many as you like).",
    "Choose Quality and set the slider, or choose Target file size and enter the maximum KB.",
    "Keep the original format or switch to JPG, WebP or PNG, and optionally limit the longest side.",
    "Drag across the preview to compare the original and compressed first image, using 100% for fine detail.",
    "Click Compress images, then download each file or all of them as a ZIP.",
  ],
  faq: [
    {
      q: "How much smaller will my images get?",
      a: "It depends on the content. Re-saving a camera photo as JPG at 75% quality often saves 40–70%, WebP is usually another 25–35% smaller at similar quality, and screenshots or graphics often shrink 50–80% when reduced to 256 colors. The preview shows the exact result for your first image before you compress the batch, and files that are already well compressed are kept as they are rather than made bigger.",
    },
    {
      q: "How does the target file size work?",
      a: "The compressor adjusts quality or image dimensions to try to meet the limit. Check the size shown for each result. If it cannot reach the target, it tells you. When an upload form also requires particular dimensions, check the output width and height before submitting.",
    },
    {
      q: "Is PNG compression lossless?",
      a: "No, the default 256-color mode is lossy: it reduces the palette the way PNG optimizers do, which is invisible for most graphics but can band smooth photo gradients. Choose “Lossless” to keep every color; lossless re-saving rarely makes PNGs much smaller.",
    },
    {
      q: "Does compression remove EXIF data?",
      a: "Yes. Re-encoded images keep the correct orientation but drop camera EXIF metadata such as GPS location, which also saves a little space. Files kept unchanged because they were already optimized still contain their original metadata.",
    },
    {
      q: "Are my images uploaded to a server?",
      a: "No. Decoding, compression and ZIP creation all run in your browser, and the compression library is bundled with the page instead of being loaded from a CDN. Your images never leave your device.",
    },
  ],
  examples: [
    {
      title: "Fit a JPG into a form with a strict 100,000-byte limit",
      body: "Choose Target file size and enter 97 KB. ToolNest uses 1,024 bytes per KB, so this targets 99,328 bytes and leaves a small margin. Check the downloaded file size and dimensions against the form requirements. With several photos, the target applies to each file individually.",
    },
    {
      title: "Fit a photo into a 200 KB upload limit",
      body: "Select Target file size and enter 200 KB. Inspect the preview at full size and check the downloaded size. If text looks blurred, try reducing the pixel dimensions before compressing again.",
    },
  ],
  privacy: "local",
});
