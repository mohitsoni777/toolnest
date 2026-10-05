export const SITE_NAME = "ToolNest";

/** Set NEXT_PUBLIC_SITE_URL in production, e.g. https://toolnest.app */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export function toolPath(studio: string, slug: string): string {
  return `/${studio}/${slug}`;
}

export function studioPath(studio: string): string {
  return `/${studio}`;
}
