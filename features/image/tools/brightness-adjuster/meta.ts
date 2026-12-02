import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-013",
  slug: "brightness-adjuster",
  studio: "image",
  name: "Image Brightness Adjuster",
  title: "Brightness Adjuster – Brighten or Darken Photos Online",
  description:
    "Brighten dark photos or darken bright ones with a live before/after slider and histogram. Choose a natural, linear or even shift, then download or copy. No upload.",
  category: "Adjustments",
  priority: "P0",
  icon: "Sun",
  keywords: [
    "brighten image",
    "brightness adjuster",
    "increase brightness of photo",
    "darken image online",
    "fix dark photo",
    "adjust image brightness",
  ],
  intro:
    "Brightness Adjuster fixes photos that came out too dark or too bright. Drag the slider and compare the result with the original using the before/after divider, while a histogram and tone table show how the brightness spread and the number of pure-black or pure-white pixels change. The Natural method lifts midtones along a gamma curve so highlights don't blow out; Linear multiplies every value like CSS brightness(); Shift adds the same amount of light everywhere. Settings apply to a whole batch, and downloads are processed at full resolution.",
  howTo: [
    "Drop one or more images into the box, or paste one.",
    "Drag the Brightness slider: positive values brighten, negative values darken.",
    "Pick a method; Natural suits most underexposed photos.",
    "Drag across the preview to compare before and after, and check the histogram for clipping.",
    "Download, copy, or download all images as a ZIP. Use Reset adjustments to start over.",
  ],
  faq: [
    {
      q: "What's the difference between the three methods?",
      a: "Natural raises each value to a power (gamma = 2^(−amount/50)), brightening midtones while pure black and white stay put. Linear multiplies every value by 1 + amount/100, exactly like CSS brightness(), so bright areas clip to white first. Shift adds amount × 2.55 to every value, which also turns black into gray.",
    },
    {
      q: "How do I know if I've brightened too much?",
      a: "Look at the tone table under the preview. If the share of pure white pixels jumps, highlight detail such as clouds or skin is being lost. Reduce the amount or switch to the Natural method.",
    },
    {
      q: "Can brightening recover detail in very dark photos?",
      a: "Partly. Brightening reveals shadow detail that was captured, but it also makes noise more visible, and areas that were completely black contain no detail to recover.",
    },
    {
      q: "Are my photos uploaded?",
      a: "No. The adjustment runs in your browser using a lookup table applied to every pixel, so your images stay on your device.",
    },
  ],
  privacy: "local",
});
