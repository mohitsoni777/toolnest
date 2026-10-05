import { defineTool } from "@/types/tool";

export default defineTool({
  id: "IMG-010",
  slug: "image-metadata-viewer",
  studio: "image",
  name: "Image Metadata Viewer",
  title: "Image Metadata Viewer – View & Remove EXIF, GPS and XMP Data",
  description:
    "See a photo's EXIF data: camera, lens, ISO, aperture, date taken, GPS location and color profile, then download a copy with the metadata removed. Nothing is uploaded.",
  category: "Inspection",
  priority: "P0",
  icon: "FileSearch",
  keywords: [
    "exif viewer",
    "image metadata viewer",
    "photo metadata",
    "remove exif data",
    "check photo gps location",
    "view exif online",
    "remove metadata from photo",
    "png text chunk viewer",
  ],
  intro:
    "Photos carry hidden details: the camera and lens, exposure settings, the date and time, the software used and often the exact GPS location where they were taken. This viewer reads EXIF, GPS, XMP, IPTC and ICC color profile data from JPG, HEIC, PNG, WebP, AVIF and TIFF files, shows the key facts in plain language, lists every tag with a search box, and reveals PNG text such as AI generation parameters. When you want to share a picture safely, it removes the metadata from JPG, PNG and WebP files without re-compressing them.",
  howTo: [
    "Drop a photo into the box, click to choose one, or paste it.",
    "Read the summary for the camera, exposure, date taken, resolution and color profile; a warning appears if GPS location is present.",
    "Filter the full tag list, open the location on a map, or copy and download all metadata as JSON.",
    "Click Remove metadata, check what was removed, and download the clean copy.",
  ],
  faq: [
    {
      q: "Does removing metadata reduce image quality?",
      a: "Not for JPG, PNG and WebP. The tool deletes the metadata blocks from the file and leaves the compressed picture data untouched, so the pixels are identical. HEIC, AVIF, TIFF and GIF files are re-encoded instead (JPG at 92% for photos, PNG otherwise), which you'll see noted before you download.",
    },
    {
      q: "Will my photo be rotated after removing EXIF?",
      a: "No. Phones often store sideways photos with an orientation tag. When that tag isn't “normal”, the clean copy keeps a tiny EXIF block containing only the orientation, so the photo stays upright and nothing else is kept.",
    },
    {
      q: "What exactly is removed?",
      a: "EXIF (camera, dates, GPS, serial numbers, thumbnails), XMP (editing history, ratings, descriptions), IPTC captions and credits, comments, PNG text chunks and extra data after the image. The color profile is kept by default because it affects how colors display and contains no personal data.",
    },
    {
      q: "Why don't I see any GPS data?",
      a: "Many apps and social networks strip location when saving or uploading, and phones only record it when location access is allowed for the camera. Screenshots and edited exports often have no camera metadata at all.",
    },
    {
      q: "Is my photo uploaded to read the metadata?",
      a: "No. The file is read with the exifr library inside your browser. Nothing is uploaded; only clicking a map link sends the coordinates to the map website you choose.",
    },
  ],
  privacy: "local",
});
