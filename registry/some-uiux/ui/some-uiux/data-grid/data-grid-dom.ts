/** @registry part-of="data-grid" */
// Original some-uiux design: small DOM and React helpers the data grid needs (stand-ins for the
// @base-ui/utils helpers the upstream grid imports; adapted for sadmann7/tablecn (MIT, © 2024 Sadman Sakib) @95bb8b1).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type Ref, type RefCallback } from "react";

export const EMPTY_ARRAY: never[] = Object.freeze([]) as never[];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function ownerDocument(node: Node | null | undefined): Document {
  return node?.ownerDocument ?? document;
}

export function ownerWindow(node: Node | null | undefined): Window & typeof globalThis {
  return (ownerDocument(node).defaultView ?? window) as Window & typeof globalThis;
}

/** The focused element, descending into open shadow roots. */
export function activeElement(doc: Document): Element | null {
  let el = doc.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

/** `parent.contains(child)`, also across shadow boundaries. */
export function contains(parent: Node | null | undefined, child: Node | null | undefined): boolean {
  if (!parent || !child) return false;
  if (parent.contains(child)) return true;
  const root = child.getRootNode?.();
  if (root && root instanceof ShadowRoot) {
    let next: Node | null = child;
    while (next) {
      if (parent === next) return true;
      next = next.parentNode ?? (next instanceof ShadowRoot ? next.host : null);
    }
  }
  return false;
}

/** The event's real target (composed path first, so shadow DOM targets resolve). */
export function getTarget(event: Event): EventTarget | null {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  return (path[0] as EventTarget | undefined) ?? event.target;
}

function userAgent() {
  return typeof navigator === "undefined" ? "" : navigator.userAgent;
}

export const platform = {
  get isGecko() {
    return /firefox\//i.test(userAgent());
  },
  get isMac() {
    if (typeof navigator === "undefined") return false;
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform ?? navigator.platform ?? userAgent());
  },
};

export const useIsoLayoutEffect = typeof document !== "undefined" ? useLayoutEffect : useEffect;

const noopSubscribe = () => () => {};
/** False during SSR and hydration, true afterwards (hydration-safe client checks). */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

/** One ref callback that writes two refs; stable while both refs are. */
export function useMergedRefs<T>(a: Ref<T> | undefined, b: Ref<T> | undefined): RefCallback<T> {
  return useCallback(
    (value: T | null) => {
      setRef(a, value);
      setRef(b, value);
    },
    [a, b],
  );
}

/** A ref that always holds the latest value (written in a layout effect). */
export function useValueAsRef<T>(value: T): { current: T } {
  const ref = useRef(value);
  useIsoLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** A stable function identity that always calls the latest callback. */
export function useStableCallback<T extends (...args: never[]) => unknown>(callback: T): T {
  const ref = useValueAsRef(callback);
  const stable = useCallback((...args: Parameters<T>) => ref.current(...args), [ref]);
  return stable as unknown as T;
}

export interface TimeoutHandle {
  start: (delay: number, fn: () => void) => void;
  clear: () => void;
  isStarted: () => boolean;
}

/** One restartable timeout, cleared on unmount. */
export function useTimeout(): TimeoutHandle {
  const id = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handle = useMemo<TimeoutHandle>(
    () => ({
      start(delay, fn) {
        clearTimeout(id.current ?? undefined);
        id.current = setTimeout(() => {
          id.current = null;
          fn();
        }, delay);
      },
      clear() {
        clearTimeout(id.current ?? undefined);
        id.current = null;
      },
      isStarted: () => id.current !== null,
    }),
    [],
  );
  useEffect(() => handle.clear, [handle]);
  return handle;
}
