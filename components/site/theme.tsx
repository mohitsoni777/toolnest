"use client";

import type { ReactNode } from "react";
import { ThemeProvider as NextThemes, useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { useIsClient } from "@/hooks/useClient";

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemes attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemes>
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const client = useIsClient();
  const next = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  const Icon = !client ? Monitor : theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Theme: ${client ? theme : "system"}. Switch to ${next}.`}
      title={`Theme: ${client ? theme : "system"}`}
      className="inline-flex size-9 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
    >
      <Icon className="size-4" />
    </button>
  );
}
