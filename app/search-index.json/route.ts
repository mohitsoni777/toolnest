import { availableStudios, availableTools } from "@/lib/catalog";

export const dynamic = "force-static";

/** Compact search index for the ⌘K modal: { s: studios, t: tools }. */
export function GET() {
  return Response.json({
    s: availableStudios.map((s) => [s.slug, s.name, s.description]),
    t: availableTools.map((t) => [t.studio, t.slug, t.name, t.description, t.keywords.join(" "), t.category]),
  });
}
