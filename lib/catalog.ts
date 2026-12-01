import { TOOLS_BY_STUDIO } from "@/features/catalog.generated";
import { STUDIOS } from "@/lib/studios";

export const availableStudios = STUDIOS.filter((studio) => TOOLS_BY_STUDIO[studio.slug]?.length);
