import * as Lucide from "lucide-react";
import type { LucideIcon } from "lucide-react";

/** Server-side lookup of a Lucide icon by name, with a safe fallback. */
export function getIcon(name: string | undefined, fallback = "Wrench"): LucideIcon {
  const lib = Lucide as unknown as Record<string, LucideIcon | undefined>;
  const icons = Lucide.icons as unknown as Record<string, LucideIcon | undefined>;
  return (name && (lib[name] ?? icons[name])) || lib[fallback] || Lucide.Wrench;
}

export function ToolIcon({ name, className, fallback }: { name?: string; className?: string; fallback?: string }) {
  const Icon = getIcon(name, fallback);
  return <Icon className={className} aria-hidden />;
}
