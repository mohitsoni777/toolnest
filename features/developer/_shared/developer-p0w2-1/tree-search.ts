import type { JNode } from "./json-core";
import { pathKey } from "./json-core";

export interface TreeMatch {
  path: string;
}

function primitiveText(n: JNode): string {
  return n.kind === "string" ? n.value : n.kind === "number" || n.kind === "literal" ? n.raw : "";
}

/** Paths of nodes whose key or value contains `term` (case-insensitive), in document order. */
export function findMatches(root: JNode, term: string, limit = 2000): { matches: string[]; open: Set<string> } {
  const t = term.toLowerCase();
  const matches: string[] = [];
  const open = new Set<string>();
  if (!t) return { matches, open };
  const walk = (n: JNode, path: string, key: string | null, ancestors: string[]): void => {
    if (matches.length >= limit) return;
    const keyHit = key !== null && key.toLowerCase().includes(t);
    const valHit = (n.kind === "string" || n.kind === "number" || n.kind === "literal") && primitiveText(n).toLowerCase().includes(t);
    if (keyHit || valHit) {
      matches.push(path);
      for (const a of ancestors) open.add(a);
    }
    if (n.kind === "object") for (const m of n.members) walk(m.value, pathKey(path, m.key), m.key, [...ancestors, path]);
    else if (n.kind === "array") n.items.forEach((x, i) => walk(x, `${path}[${i}]`, String(i), [...ancestors, path]));
  };
  walk(root, "$", null, []);
  return { matches, open };
}

export function describeNode(n: JNode): string {
  switch (n.kind) {
    case "object":
      return `object with ${n.members.length} ${n.members.length === 1 ? "key" : "keys"}`;
    case "array":
      return `array with ${n.items.length} ${n.items.length === 1 ? "item" : "items"}`;
    case "string":
      return `string, ${n.value.length} characters`;
    case "number":
      return "number";
    case "literal":
      return n.raw === "null" ? "null" : "boolean";
  }
}
