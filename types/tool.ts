export type Priority = "P0" | "P1" | "P2";

export interface ToolFaq {
  q: string;
  a: string;
}

export interface ToolExample {
  title: string;
  body: string;
}

/**
 * Everything the site needs to know about a tool except its UI.
 * Lives in features/<studio>/tools/<slug>/meta.ts and is server-safe.
 */
export interface ToolMeta {
  /** Spec ID, e.g. "PDF-001". */
  id: string;
  /** URL segment, unique within the studio, e.g. "merge-pdf". */
  slug: string;
  /** Studio slug from lib/studios.ts, e.g. "pdf". */
  studio: string;
  /** Display name, e.g. "Merge PDF". */
  name: string;
  /** Optional SEO title without the site name. Defaults to "<name> – Free Online Tool". */
  title?: string;
  /** Meta description, 120–160 characters, unique per tool. */
  description: string;
  /** Category from the spec; groups tools on the studio page. */
  category: string;
  priority: Priority;
  /** 5–10 search phrases people would type. */
  keywords: string[];
  /** Lucide icon name, e.g. "FilePlus". */
  icon?: string;
  /** 2–4 sentences shown under the tool. */
  intro: string;
  /** 3–6 short steps. */
  howTo: string[];
  /** 3–6 questions with specific, accurate answers. */
  faq: ToolFaq[];
  examples?: ToolExample[];
  /** "local": runs fully in the browser. "network": calls a free public API or downloads a model. */
  privacy: "local" | "network";
  /** Required when privacy is "network": say what is fetched and from where. */
  networkNote?: string;
  /** False while a required service is unconfigured. The direct URL still explains availability. */
  available?: boolean;
}

export function defineTool(meta: ToolMeta): ToolMeta {
  return meta;
}
