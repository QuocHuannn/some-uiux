"use client";
/** @registry part-of="data-grid" */
// Original some-uiux design: which grid a keyboard shortcut belongs to, so ⌘/Ctrl+F, ⌘/Ctrl+Z and the menu shortcuts act
// on the grid the person is working in (and leave the browser's own shortcuts alone everywhere else on the page).

import { useCallback, useRef } from "react";
import { gridKey } from "./data-grid-notify";

interface Scope {
  roots: Set<Element>;
}

const scopes = new Map<object, Scope>();
/** The grid whose area last held focus; popups (menus, dialogs, editors) opened from it count as its area. */
let lastScopeKey: object | null = null;
let listening = false;

const POPUP = "[data-su-menu], [data-su-dialog], [data-grid-popover], [data-grid-cell-editor], [role='dialog'], [popover]";

function findScopeKey(target: Element): object | null {
  for (const [key, scope] of scopes) {
    for (const root of scope.roots) if (root.contains(target)) return key;
    const toolbar = target.closest("[role='toolbar']");
    if (toolbar) for (const root of scope.roots) if (toolbar.contains(root)) return key;
  }
  return null;
}

function onFocusIn(event: FocusEvent) {
  if (!(event.target instanceof Element)) return;
  const key = findScopeKey(event.target);
  if (key) lastScopeKey = key;
  else if (!event.target.closest(POPUP)) lastScopeKey = null;
}

/**
 * Marks `element` as part of a grid's area: the grid itself, a toolbar control, a menu trigger. A toolbar
 * (role=toolbar) that holds one of them belongs to the grid too. Returns the cleanup.
 */
export function registerGridScope(table: object, element: Element): () => void {
  const key = gridKey(table);
  let scope = scopes.get(key);
  if (!scope) scopes.set(key, (scope = { roots: new Set() }));
  scope.roots.add(element);
  if (!listening && typeof document !== "undefined") {
    listening = true;
    document.addEventListener("focusin", onFocusIn, true);
  }
  return () => {
    scope.roots.delete(element);
    if (scope.roots.size === 0) {
      scopes.delete(key);
      if (lastScopeKey === key) lastScopeKey = null;
    }
  };
}

/** True when `target` is inside this grid's area, or inside a popup opened while this grid's area held focus. */
export function getIsInGridScope(table: object, target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const key = gridKey(table);
  const owner = findScopeKey(target);
  if (owner) return owner === key;
  return lastScopeKey === key && target.closest(POPUP) !== null;
}

/** A callback ref that registers its element as part of the grid's area while mounted. */
export function useGridScopeRef(table: object): (element: Element | null) => void {
  const cleanup = useRef<(() => void) | null>(null);
  return useCallback(
    (element: Element | null) => {
      cleanup.current?.();
      cleanup.current = element ? registerGridScope(table, element) : null;
    },
    [table],
  );
}
