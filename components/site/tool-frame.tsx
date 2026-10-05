"use client";

import { Component, useEffect, useRef, useState, type ErrorInfo, type ReactNode } from "react";
import { Maximize2, Minimize2, Share2, Star } from "lucide-react";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";

export interface SavedTool {
  studio: string;
  slug: string;
  name: string;
}

class ToolErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Tool crashed:", error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          <p className="font-medium">This tool hit an unexpected error.</p>
          <p className="opacity-80">{this.state.error.message}</p>
          <button type="button" className="rounded-[10px] bg-red-600 px-3 py-1.5 text-white" onClick={() => this.setState({ error: null })}>
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function ToolFrame({ tool, children }: { tool: SavedTool; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [favorites, setFavorites] = useLocalStorageState<SavedTool[]>("favorites", []);
  const [, setRecent] = useLocalStorageState<SavedTool[]>("recent", []);
  const [full, setFull] = useState(false);
  const [shared, setShared] = useState(false);
  const isFav = favorites.some((f) => f.studio === tool.studio && f.slug === tool.slug);

  useEffect(() => {
    setRecent((r) => [tool, ...r.filter((x) => !(x.studio === tool.studio && x.slug === tool.slug))].slice(0, 12));
    const onFs = () => setFull(document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, [tool, setRecent]);

  const iconBtn =
    "inline-flex size-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 [&_svg]:size-4";

  return (
    <div
      ref={ref}
      className={cn(
        "rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950",
        full && "overflow-auto p-4 sm:p-8",
      )}
    >
      <div className="flex items-center justify-end gap-1 border-b border-zinc-100 px-3 py-1.5 dark:border-zinc-800/70">
        <button
          type="button"
          className={iconBtn}
          aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
          title={isFav ? "Remove from favorites" : "Add to favorites"}
          onClick={() =>
            setFavorites((f) => (isFav ? f.filter((x) => !(x.studio === tool.studio && x.slug === tool.slug)) : [tool, ...f].slice(0, 50)))
          }
        >
          <Star className={cn(isFav && "fill-amber-400 text-amber-500")} />
        </button>
        <button
          type="button"
          className={iconBtn}
          aria-label="Share this tool"
          title={shared ? "Link copied" : "Share"}
          onClick={async () => {
            const url = window.location.href;
            if (navigator.share) {
              try {
                await navigator.share({ title: tool.name, url });
                return;
              } catch {
                // user cancelled or share failed; fall back to copying
              }
            }
            if (await copyText(url)) {
              setShared(true);
              setTimeout(() => setShared(false), 1500);
            }
          }}
        >
          <Share2 />
        </button>
        <button
          type="button"
          className={iconBtn}
          aria-label={full ? "Exit full screen" : "Full screen"}
          title={full ? "Exit full screen" : "Full screen"}
          onClick={() => {
            if (document.fullscreenElement) document.exitFullscreen();
            else ref.current?.requestFullscreen?.();
          }}
        >
          {full ? <Minimize2 /> : <Maximize2 />}
        </button>
        {shared && <span className="ml-1 text-xs text-emerald-600">Link copied</span>}
      </div>
      <div className="p-4 sm:p-6">
        <ToolErrorBoundary>{children}</ToolErrorBoundary>
      </div>
    </div>
  );
}
