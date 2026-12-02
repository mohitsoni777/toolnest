import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-017",
  slug: "blur-tool",
  studio: "image",
  name: "Blur an Image",
  title: "Blur Image Online – Gaussian & Box Blur with Live Preview",
  description:
    "Blur a whole image with a Gaussian or box blur, set the radius in pixels, and compare before and after live. Batch blur and download as PNG, JPG or WebP. No upload.",
  category: "Effects",
  priority: "P0",
  icon: "Droplets",
  keywords: ["blur image", "gaussian blur online", "box blur", "blur photo background", "soften image", "blur picture online"],
  intro:
    "Blur Tool softens an entire picture, which is useful for background images behind text, soft-focus effects, hiding fine detail, or preparing placeholders. Choose a Gaussian blur for smooth, natural softness or a box blur that averages a square of neighbouring pixels, then set the radius in pixels of the original image. The before/after slider shows the effect live on a preview, while downloads are blurred at full resolution with the same strength, so what you see is what you get.",
  howTo: [
    "Drop one or more images into the box, or paste one.",
    "Choose Gaussian or Box blur.",
    "Drag the Blur radius slider; larger values blur more.",
    "Drag across the preview to compare the original and blurred image.",
    "Download, copy, or download every image as a ZIP.",
  ],
  faq: [
    {
      q: "What's the difference between Gaussian and box blur?",
      a: "A Gaussian blur weights nearby pixels more than distant ones, giving a smooth, lens-like softness. A box blur gives every pixel in a (2 × radius + 1)-wide square the same weight, which looks flatter and can show faint blocky edges at large radii; at the same radius it blurs less than a Gaussian.",
    },
    {
      q: "What does the radius mean?",
      a: "For Gaussian blur, the radius is the standard deviation in pixels, the same meaning as CSS blur(). Large radii use three successive box blurs, a standard approximation within a few percent of a true Gaussian that runs equally fast for any radius.",
    },
    {
      q: "Can I blur only part of the image, like a face or a license plate?",
      a: "No, this tool blurs the whole picture evenly. To hide one region such as a face or license plate, use an image editor with selections or a redaction feature; if you only need part of the picture, crop it first with the Image Cropper.",
    },
    {
      q: "Is the blur applied to my original file?",
      a: "No. Your file is never changed or uploaded; the blurred copy is created in your browser when you download or copy it.",
    },
  ],
  privacy: "local",
});
