import { ALL_TOOLS, STUDIOS, Tool, Studio } from "./toolsData";
import { CATEGORIES, Category } from "./categories";

export interface SearchResult {
  type: "tool" | "studio" | "category";
  id: string;
  name: string;
  description: string;
  slug: string;
  categorySlug?: string;
  iconName: string;
}

export function searchToolNest(query: string): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: SearchResult[] = [];

  // Search Tools
  ALL_TOOLS.forEach((tool) => {
    const nameMatch = tool.name.toLowerCase().includes(q);
    const descMatch = tool.description.toLowerCase().includes(q);
    const tagMatch = tool.tags.some((tag) => tag.toLowerCase().includes(q));

    if (nameMatch || descMatch || tagMatch) {
      results.push({
        type: "tool",
        id: tool.id,
        name: tool.name,
        description: tool.description,
        slug: `/tools/${tool.slug}`,
        iconName: tool.iconName,
      });
    }
  });

  // Search Studios
  STUDIOS.forEach((studio) => {
    const nameMatch = studio.name.toLowerCase().includes(q);
    const descMatch = studio.description.toLowerCase().includes(q);

    if (nameMatch || descMatch) {
      results.push({
        type: "studio",
        id: studio.id,
        name: studio.name,
        description: studio.description,
        slug: `/studios/${studio.slug}`,
        iconName: studio.iconName,
      });
    }
  });

  // Search Categories
  CATEGORIES.forEach((cat) => {
    const nameMatch = cat.name.toLowerCase().includes(q);
    const descMatch = cat.description.toLowerCase().includes(q);

    if (nameMatch || descMatch) {
      results.push({
        type: "category",
        id: cat.id,
        name: cat.name,
        description: cat.description,
        slug: `/categories/${cat.slug}`,
        iconName: cat.iconName,
      });
    }
  });

  return results;
}
