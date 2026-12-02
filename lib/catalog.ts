import { TOOLS_BY_STUDIO as catalog } from "@/features/catalog.generated";
import { STUDIOS } from "@/lib/studios";

export const toolsByStudio = Object.fromEntries(
  Object.entries(catalog).map(([studio, tools]) => [studio, tools.filter((tool) => tool.available !== false)] as const),
);
export const availableTools = Object.values(toolsByStudio).flat();
export const availableStudios = STUDIOS.filter((studio) => toolsByStudio[studio.slug]?.length);
