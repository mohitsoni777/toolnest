import type { MetadataRoute } from "next";
import { ALL_TOOLS, TOOLS_BY_STUDIO } from "@/features/catalog.generated";
import { STUDIOS } from "@/lib/studios";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/studios`, changeFrequency: "weekly", priority: 0.8 },
    ...STUDIOS.filter((s) => (TOOLS_BY_STUDIO[s.slug]?.length ?? 0) > 0).map((s) => ({
      url: `${SITE_URL}/${s.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...ALL_TOOLS.map((t) => ({
      url: `${SITE_URL}/${t.studio}/${t.slug}`,
      changeFrequency: "monthly" as const,
      priority: t.priority === "P0" ? 0.7 : 0.5,
    })),
    { url: `${SITE_URL}/about`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
