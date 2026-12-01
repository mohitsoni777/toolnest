export const SITE_NAME = "ToolNest";

// Use one public origin for canonicals, structured data, robots.txt and the sitemap.
const productionOrigin = "https://toolnest-lemon.vercel.app";
const configuredOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || productionOrigin);
const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(configuredOrigin.hostname);
export const SITE_URL = process.env.NODE_ENV === "production" && isLoopback
  ? productionOrigin
  : configuredOrigin.origin;

export function toolPath(studio: string, slug: string): string {
  return `/${studio}/${slug}`;
}

export function studioPath(studio: string): string {
  return `/${studio}`;
}
