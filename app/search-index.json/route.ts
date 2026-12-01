import { ALL_TOOLS } from "@/features/catalog.generated";
import { availableStudios } from "@/lib/catalog";

export const dynamic = "force-static";

/** Compact search index for the ⌘K modal: { s: studios, t: tools }. */
export function GET() {
  return Response.json({
    s: availableStudios.map((s) => [s.slug, s.name, s.description]),
    t: ALL_TOOLS.map((t) => [t.studio, t.slug, t.name, t.description, t.keywords.join(" "), t.category]),
  });
}
