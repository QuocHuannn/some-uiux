import type { ReactNode } from "react";

/** One saved view. `data` is whatever your table or board needs to restore (filters, sort, columns). */
export interface SavedView<T = unknown> {
  id: string;
  name: string;
  isDefault?: boolean;
  /** Shared views people may switch to but not change: no rename, save or delete. */
  isLocked?: boolean;
  icon?: ReactNode;
  data?: T;
}

/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/saved-views-utils.ts @e12e427: unique copy names, delete with the next active view, restore at an index, default view, deep equality for dirty tracking. Reworded and trimmed; name validation added. */

/** A fresh id. Called from event handlers only (never during render). */
export function newViewId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? `view-${crypto.randomUUID().slice(0, 8)}` : `view-${Math.random().toString(36).slice(2, 10)}`;
}

/** `base`, or "base (copy)", "base (copy 2)" … whichever no view uses yet (case-insensitive). */
export function uniqueViewName(base: string, views: readonly Pick<SavedView, "name">[]): string {
  const taken = new Set(views.map((v) => v.name.trim().toLowerCase()));
  const name = base.trim() || "Untitled view";
  if (!taken.has(name.toLowerCase())) return name;
  const m = /^(.*?) \(copy(?: (\d+))?\)$/.exec(name);
  const stem = m ? m[1]! : name;
  for (let n = m?.[2] ? Number(m[2]) + 1 : 1; ; n++) {
    const candidate = n === 1 ? `${stem} (copy)` : `${stem} (copy ${n})`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
}

/** The next free "View N" name. */
export function nextViewName(views: readonly Pick<SavedView, "name">[]): string {
  const taken = new Set(views.map((v) => v.name.trim().toLowerCase()));
  for (let n = views.length + 1; ; n++) if (!taken.has(`view ${n}`)) return `View ${n}`;
}

/** Why a name can't be used, or null: empty, too long, or another view's name. */
export function viewNameProblem(name: string, views: readonly Pick<SavedView, "id" | "name">[], selfId?: string, maxLength = 40): string | null {
  const t = name.trim();
  if (!t) return "A view needs a name.";
  if (t.length > maxLength) return `Keep it under ${maxLength} characters (${t.length} now).`;
  const clash = views.find((v) => v.id !== selfId && v.name.trim().toLowerCase() === t.toLowerCase());
  return clash ? `“${clash.name}” is already a view.` : null;
}

/** A copy of `view` with a unique name and deep-copied data; never the default. */
export function duplicateView<T>(view: SavedView<T>, views: readonly SavedView<T>[]): SavedView<T> {
  const data = view.data !== undefined && typeof view.data === "object" && view.data !== null ? structuredClone(view.data) : view.data;
  return { id: newViewId(), name: uniqueViewName(/ \(copy(?: \d+)?\)$/.test(view.name) ? view.name : `${view.name} (copy)`, views), ...(view.icon ? { icon: view.icon } : {}), ...(data !== undefined ? { data } : {}) };
}

/** The view to show for `activeId`: it, else the default, else the first. */
export function activeView<T>(views: readonly SavedView<T>[], activeId?: string | null): SavedView<T> | undefined {
  return (activeId ? views.find((v) => v.id === activeId) : undefined) ?? views.find((v) => v.isDefault) ?? views[0];
}

/** Views without `id`, and which view to show next when it was the active one (the default, else the neighbour). */
export function removeView<T>(views: readonly SavedView<T>[], id: string, activeId?: string | null): { views: SavedView<T>[]; activeId: string | null; index: number } {
  const index = views.findIndex((v) => v.id === id);
  if (index === -1) return { views: [...views], activeId: activeId ?? null, index };
  const rest = views.filter((v) => v.id !== id);
  if (activeId !== id) return { views: rest, activeId: activeId ?? null, index };
  const next = rest.find((v) => v.isDefault) ?? rest[Math.min(index, rest.length - 1)];
  return { views: rest, activeId: next?.id ?? null, index };
}

/** Puts a removed view back at `index` (it loses the default mark if another view took it meanwhile). */
export function restoreView<T>(views: readonly SavedView<T>[], view: SavedView<T>, index: number): SavedView<T>[] {
  if (views.some((v) => v.id === view.id)) return [...views];
  const back = view.isDefault && views.some((v) => v.isDefault) ? { ...view, isDefault: false } : view;
  const at = Math.min(Math.max(index, 0), views.length);
  return [...views.slice(0, at), back, ...views.slice(at)];
}

/** Every view with only `id` marked default. */
export const withDefault = <T,>(views: readonly SavedView<T>[], id: string): SavedView<T>[] => views.map((v) => ({ ...v, isDefault: v.id === id }));

/** Deep equality for plain data: objects, arrays, Dates, Maps, Sets; undefined keys ignored. */
export function sameViewData(a: unknown, b: unknown, seen = new WeakMap<object, WeakSet<object>>()): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (seen.get(a)?.has(b)) return true;
  const pairs = seen.get(a) ?? new WeakSet<object>();
  seen.set(a, pairs.add(b));
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof Map && b instanceof Map) return a.size === b.size && [...a].every(([k, v]) => b.has(k) && sameViewData(v, b.get(k), seen));
  if (a instanceof Set && b instanceof Set) return a.size === b.size && [...a].every((v) => b.has(v) || [...b].some((w) => sameViewData(v, w, seen)));
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => sameViewData(v, b[i], seen));
  const ka = Object.keys(a).filter((k) => (a as Record<string, unknown>)[k] !== undefined);
  const kb = Object.keys(b).filter((k) => (b as Record<string, unknown>)[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => sameViewData((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], seen));
}

/** Whether the current data differs from what the view saved. False when either is missing. */
export function isViewDirty<T>(view: SavedView<T> | undefined, current: T | undefined, equal: (saved: T, current: T) => boolean = sameViewData): boolean {
  return view?.data !== undefined && current !== undefined && !equal(view.data, current);
}
