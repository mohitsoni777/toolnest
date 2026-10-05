"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ChevronsLeftRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { fitScale } from "./formats";
import { useElementSize } from "./hooks";

export type CompareMode = "split" | "after" | "before";

export interface CompareStageProps {
  /** Pixel size of the result layer. */
  width: number;
  height: number;
  /** Pixel size of the original layer when it differs (used in "before" mode). */
  beforeWidth?: number;
  beforeHeight?: number;
  mode: CompareMode;
  /** The original, e.g. a <canvas> or <img>. It is stretched to fill the stage. */
  before: ReactNode;
  after: ReactNode;
  /** Show pixels 1:1 inside a scrolling box instead of fitting the stage. */
  actualSize?: boolean;
  maxHeight?: number;
  beforeLabel?: string;
  afterLabel?: string;
  className?: string;
}

const tag = "pointer-events-none absolute top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white";

/** Result and original stacked on top of each other, with a draggable before/after divider. */
export function CompareStage({
  width,
  height,
  beforeWidth = width,
  beforeHeight = height,
  mode,
  before,
  after,
  actualSize = false,
  maxHeight = 560,
  beforeLabel = "Before",
  afterLabel = "After",
  className,
}: CompareStageProps) {
  const [boxRef, box] = useElementSize<HTMLDivElement>();
  const [pos, setPos] = useState(50);
  const dragging = useRef(false);
  const showW = mode === "before" ? beforeWidth : width;
  const showH = mode === "before" ? beforeHeight : height;
  const scale = actualSize ? 1 : fitScale(showW, showH, box.width || showW, maxHeight);
  const dw = Math.max(1, Math.round(showW * scale));
  const dh = Math.max(1, Math.round(showH * scale));
  const split = mode === "split";

  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width > 0) setPos(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)));
  };

  return (
    <div className={cn("flex w-full flex-col items-center gap-2", className)}>
      <div ref={boxRef} className={cn("w-full", actualSize && "overflow-auto overscroll-contain")} style={actualSize ? { maxHeight } : undefined}>
        <div
          className={cn("relative mx-auto select-none", split && "cursor-ew-resize touch-none")}
          style={{ width: dw, height: dh }}
          onPointerDown={
            split
              ? (e) => {
                  dragging.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  follow(e);
                }
              : undefined
          }
          onPointerMove={split ? (e) => dragging.current && follow(e) : undefined}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        >
          <div className={cn("absolute inset-0 *:block *:h-full *:w-full", mode === "before" && "invisible")}>{after}</div>
          <div
            className={cn("absolute inset-0 *:block *:h-full *:w-full", mode === "after" && "invisible")}
            style={split ? { clipPath: `inset(0 ${100 - pos}% 0 0)` } : undefined}
          >
            {before}
          </div>
          {split && (
            <>
              <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.3)]" style={{ left: `${pos}%` }}>
                <span className="absolute left-1/2 top-1/2 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-zinc-700 shadow-md">
                  <ChevronsLeftRight className="size-4" />
                </span>
              </div>
              {pos > 12 && <span className={cn(tag, "left-2")}>{beforeLabel}</span>}
              {pos < 88 && <span className={cn(tag, "right-2")}>{afterLabel}</span>}
            </>
          )}
        </div>
      </div>
      {split && (
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(pos)}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Before and after divider position"
          className="h-2 w-full max-w-xs cursor-pointer accent-zinc-900 dark:accent-white"
        />
      )}
    </div>
  );
}
