import type { Exercise } from "../../_shared/health-p0-1/exercises";

export const ALL = "All";

export interface LibraryFilter {
  q: string;
  /** A muscle group, or "All". */
  group: string;
  /** An equipment type, or "All". */
  equipment: string;
  /** A level, or "All". */
  level: string;
  /** "Compound", "Isolation", "Cardio" or "All". */
  kind: string;
  favoritesOnly: boolean;
  favorites: string[];
}

/** Everything a search should match, lowercased. */
export function searchText(e: Exercise): string {
  return [e.name, e.group, e.equipment, e.level, e.kind, ...e.primary, ...e.secondary].join(" ").toLowerCase();
}

export function filterExercises(list: readonly Exercise[], f: LibraryFilter): Exercise[] {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((e) => {
    if (f.group !== ALL && e.group !== f.group) return false;
    if (f.equipment !== ALL && e.equipment !== f.equipment) return false;
    if (f.level !== ALL && e.level !== f.level) return false;
    if (f.kind !== ALL && e.kind !== f.kind) return false;
    if (f.favoritesOnly && !f.favorites.includes(e.id)) return false;
    if (words.length === 0) return true;
    const text = searchText(e);
    return words.every((w) => text.includes(w));
  });
}

/** Rows for a CSV export of a list of exercises. */
export function exerciseCsvRows(list: readonly Exercise[]): string[][] {
  return [
    ["Exercise", "Muscle group", "Primary muscles", "Equipment", "Level", "Type", "How to", "Tip"],
    ...list.map((e) => [e.name, e.group, e.primary.join("; "), e.equipment, e.level, e.kind, e.steps.map((s, i) => `${i + 1}. ${s}`).join(" "), e.tip]),
  ];
}

/** One line per exercise, for copying into notes. */
export function exerciseList(list: readonly Exercise[]): string {
  return list.map((e) => `${e.name} (${e.group}, ${e.equipment}, ${e.level})`).join("\n");
}

/** Toggles an id in a list of favorites, keeping the rest in order. */
export function toggleFavorite(favorites: readonly string[], id: string): string[] {
  return favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id];
}
