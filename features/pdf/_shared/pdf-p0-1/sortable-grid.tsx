"use client";

import { useState, type KeyboardEventHandler, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/cn";
import { GRID_CLASS } from "./page-grid";
import { moveGroup } from "./page-ops";

function SortableItem({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  // Mouse/touch dragging works anywhere on the card; keyboard dragging starts from the handle.
  const { onKeyDown, ...pointerListeners } = listeners ?? {};
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative select-none touch-manipulation", isDragging && "z-10 opacity-40")}
      {...pointerListeners}
    >
      {children}
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        onKeyDown={onKeyDown as KeyboardEventHandler<HTMLButtonElement> | undefined}
        aria-label={`Move ${label}. Press space, then use the arrow keys.`}
        title="Drag to move"
        className="absolute bottom-7 right-2.5 flex size-7 cursor-grab items-center justify-center rounded-md bg-white/90 text-zinc-600 shadow-sm ring-1 ring-black/5 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 active:cursor-grabbing dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:bg-zinc-900"
      >
        <GripVertical className="size-4" aria-hidden />
      </button>
    </li>
  );
}

export interface SortablePageGridProps {
  ids: string[];
  selected: ReadonlySet<string>;
  onReorder: (next: string[]) => void;
  /** Card content for an item at a 0-based position. */
  renderItem: (id: string, position: number) => ReactNode;
  /** What is shown under the pointer while dragging. */
  renderOverlay: (id: string) => ReactNode;
  /** Spoken/visible name, e.g. "page 3". */
  itemLabel: (id: string) => string;
  className?: string;
}

/**
 * Drag-and-drop grid of pages. Dragging a selected page moves every selected
 * page together. Works with mouse, touch (press and hold) and keyboard.
 */
export function SortablePageGrid({ ids, selected, onReorder, renderItem, renderOverlay, itemLabel, className }: SortablePageGridProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const pos = (id: UniqueIdentifier) => ids.indexOf(String(id)) + 1;
  const groupNote = (id: UniqueIdentifier) => (selected.has(String(id)) && selected.size > 1 ? ` with ${selected.size - 1} other selected page${selected.size === 2 ? "" : "s"}` : "");
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${itemLabel(String(active.id))}${groupNote(active.id)}, position ${pos(active.id)} of ${ids.length}.`,
    onDragOver: ({ active, over }) => (over ? `${itemLabel(String(active.id))} is over position ${pos(over.id)} of ${ids.length}.` : `${itemLabel(String(active.id))} is no longer over a position.`),
    onDragEnd: ({ active, over }) => (over ? `Dropped ${itemLabel(String(active.id))} at position ${pos(over.id)} of ${ids.length}.` : `Dropped ${itemLabel(String(active.id))}.`),
    onDragCancel: ({ active }) => `Moving ${itemLabel(String(active.id))} was cancelled.`,
  };
  const dragCount = activeId && selected.has(activeId) ? selected.size : 1;

  return (
    <div className={cn("max-h-[min(72vh,760px)] overflow-y-auto overscroll-contain rounded-xl border border-zinc-200 bg-zinc-50/60 p-2 dark:border-zinc-800 dark:bg-zinc-950/40", className)}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={{ announcements, screenReaderInstructions: { draggable: "To move a page, press space or enter, use the arrow keys to choose a new position, then press space or enter again. Press escape to cancel." } }}
        onDragStart={(e) => setActiveId(String(e.active.id))}
        onDragCancel={() => setActiveId(null)}
        onDragEnd={(e) => {
          setActiveId(null);
          if (e.over && e.over.id !== e.active.id) onReorder(moveGroup(ids, selected, String(e.active.id), String(e.over.id)));
        }}
      >
        <SortableContext items={ids} strategy={rectSortingStrategy}>
          <ul className={GRID_CLASS} aria-label="Pages in order">
            {ids.map((id, i) => (
              <SortableItem key={id} id={id} label={itemLabel(id)}>
                {renderItem(id, i)}
              </SortableItem>
            ))}
          </ul>
        </SortableContext>
        <DragOverlay>
          {activeId ? (
            <div className="relative rotate-2 cursor-grabbing opacity-95 shadow-xl">
              {renderOverlay(activeId)}
              {dragCount > 1 && (
                <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white shadow">
                  {dragCount}
                </span>
              )}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
