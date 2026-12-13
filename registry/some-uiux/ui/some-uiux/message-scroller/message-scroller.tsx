"use client";
/** @registry name="message-scroller" type="ui" title="Message Scroller" description="The scroll plumbing of a chat: follows the newest message while it streams, lets go the moment the reader scrolls up, places a new question at the top with room for its answer, keeps the reader's place when older history loads above, and offers a jump-to-latest button." */
/**
 * Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) packages/react/src/message-scroller (controller, commands, components)
 * and apps/v4/registry/bases/aria/ui/message-scroller.tsx @c666d3c. Vendored and condensed: no @shadcn/react, no
 * render-prop helper, no visibility store; the follow / anchor / prepend behaviour is the same.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { setRefs } from "../use-floating";
import {
  contentBottom,
  firstVisible,
  flexGap,
  itemsOf,
  lastAnchor,
  maxScrollTop,
  newAnchors,
  scrollableOf,
  scrollTopFor,
  viewportTop,
  type Scrollable,
  type ScrollAlign,
} from "./message-scroller-geometry";

export type { Scrollable, ScrollAlign } from "./message-scroller-geometry";

/** Line icon on a 24px grid, 2px stroke, in the current colour. */
const Svg = ({ d, className }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export interface ScrollOptions {
  align?: ScrollAlign;
  behavior?: ScrollBehavior;
  /** Extra room above (or below) the target, px. */
  margin?: number;
}

export interface MessageScrollerApi {
  scrollToEnd: (options?: ScrollOptions) => boolean;
  scrollToStart: (options?: ScrollOptions) => boolean;
  /** Scroll to a row by its messageId. A row that is not mounted yet is scrolled to once it mounts. */
  scrollToMessage: (messageId: string, options?: ScrollOptions) => boolean;
}

export interface MessageScrollerProps extends ComponentProps<"div"> {
  /** Follow the newest message while the reader is at the end. Default true. */
  autoScroll?: boolean;
  /** Where a thread opens: at the end, the start, or the reader's last question (when its answer is too long to fit). Default "end". */
  defaultScrollPosition?: "start" | "end" | "last-anchor";
  /** How close to an edge still counts as at it, px. Default 8. */
  scrollEdgeThreshold?: number;
  /** How much of the previous message stays visible above an anchored one, px. Default 64. */
  scrollPreviousItemPeek?: number;
  /** Room kept above a target, px. Default 0. */
  scrollMargin?: number;
}

type Mode = "following" | "free" | "anchored" | "settling";

const EPS = 0.5;
const AUTOSCROLL_CLEAR_MS = 180;
const USER_KEYS = new Set(["ArrowDown", "ArrowUp", "End", "Home", "PageDown", "PageUp", " "]);
const NONE: Scrollable = { start: false, end: false };

function createStore() {
  let snap = NONE;
  const listeners = new Set<() => void>();
  return {
    get: () => snap,
    set: (next: Scrollable) => {
      if (next.start === snap.start && next.end === snap.end) return;
      snap = next;
      listeners.forEach((l) => l());
    },
    subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}

interface Ctx extends MessageScrollerApi {
  viewport: { current: HTMLDivElement | null };
  setRoot: (el: HTMLDivElement | null) => void;
  setViewport: (el: HTMLDivElement | null) => void;
  setContent: (el: HTMLDivElement | null) => void;
  setSpacer: (el: HTMLDivElement | null) => void;
  register: (id: string, el: HTMLElement | null, prev?: HTMLElement | null) => void;
  contentChanged: () => void;
  resized: () => void;
  scrolled: () => void;
  userIntent: () => void;
  setPreservePrepend: (on: boolean) => void;
  subscribe: (fn: () => void) => () => void;
  snapshot: () => Scrollable;
}

const ScrollerContext = createContext<Ctx | null>(null);

function useCtx(part: string) {
  const ctx = useContext(ScrollerContext);
  if (!ctx) throw new Error(`${part} must be inside <MessageScroller>.`);
  return ctx;
}

function useController({
  autoScroll,
  defaultScrollPosition,
  scrollEdgeThreshold,
  scrollPreviousItemPeek,
  scrollMargin,
}: Required<Pick<MessageScrollerProps, "autoScroll" | "defaultScrollPosition" | "scrollEdgeThreshold" | "scrollPreviousItemPeek" | "scrollMargin">>) {
  const root = useRef<HTMLDivElement | null>(null);
  const viewport = useRef<HTMLDivElement | null>(null);
  const content = useRef<HTMLDivElement | null>(null);
  const spacer = useRef<HTMLDivElement | null>(null);
  const spacerGap = useRef(0);
  const spacerHeight = useRef(0);
  const mode = useRef<Mode>(autoScroll ? "following" : "free");
  const anchored = useRef<HTMLElement | null>(null);
  const handledAnchors = useRef(new WeakSet<HTMLElement>());
  const autoscrolling = useRef(false);
  const autoscrollTimer = useRef<number | null>(null);
  const lastTop = useRef(0);
  const itemCount = useRef(0);
  const firstItem = useRef<HTMLElement | null>(null);
  const lastItem = useRef<HTMLElement | null>(null);
  const prependAnchor = useRef<{ el: HTMLElement; top: number } | null>(null);
  const preservePrepend = useRef(true);
  const defaultApplied = useRef(false);
  const pending = useRef<{ id: string; options?: ScrollOptions } | null>(null);
  const messages = useRef(new Map<string, HTMLElement>());
  const stateFrame = useRef<number | null>(null);
  const pendingFrame = useRef<number | null>(null);
  const opts = useRef({ autoScroll, scrollEdgeThreshold, scrollPreviousItemPeek, scrollMargin });
  useLayoutEffect(() => {
    opts.current = { autoScroll, scrollEdgeThreshold, scrollPreviousItemPeek, scrollMargin };
  });

  // A tiny store for the scrollable state, so only the buttons re-render on scroll.
  const [store] = useState(createStore);

  const writeAttrs = useCallback((s: Scrollable) => {
    const value = [s.start && "start", s.end && "end"].filter(Boolean).join(" ");
    for (const el of [root.current, viewport.current]) {
      if (!el) continue;
      if (value) el.setAttribute("data-scrollable", value);
      else el.removeAttribute("data-scrollable");
      el.toggleAttribute("data-autoscrolling", autoscrolling.current);
    }
  }, []);

  /** Arm following at the end; release it when the reader scrolls up (a scrollbar drag included). */
  const reconcile = useCallback((s: Scrollable) => {
    const top = viewport.current?.scrollTop ?? 0;
    const scrolledUp = top < lastTop.current - EPS;
    lastTop.current = top;
    if (opts.current.autoScroll && !s.end && spacerHeight.current === 0 && mode.current !== "settling" && mode.current !== "anchored") {
      mode.current = "following";
    } else if (mode.current === "following" && s.end && scrolledUp && !autoscrolling.current) {
      mode.current = "free";
    }
  }, []);

  const commit = useCallback(() => {
    const next = scrollableOf(content.current, spacer.current, viewport.current, opts.current.scrollEdgeThreshold);
    reconcile(next);
    // While following, a chunk that just opened a gap is about to be closed: do not flash the button for it.
    const shown = mode.current === "following" ? { ...next, end: false } : next;
    writeAttrs(shown);
    store.set(shown);
  }, [reconcile, store, writeAttrs]);

  const scheduleCommit = useCallback(() => {
    if (stateFrame.current !== null) return;
    stateFrame.current = requestAnimationFrame(() => {
      stateFrame.current = null;
      commit();
    });
  }, [commit]);

  const setAutoscrolling = useCallback(
    (on: boolean) => {
      clearTimeout(autoscrollTimer.current ?? undefined);
      autoscrollTimer.current = null;
      if (autoscrolling.current !== on) {
        autoscrolling.current = on;
        commit();
      }
      if (on) {
        autoscrollTimer.current = window.setTimeout(() => {
          autoscrollTimer.current = null;
          autoscrolling.current = false;
          commit();
        }, AUTOSCROLL_CLEAR_MS);
      }
    },
    [commit],
  );

  /** Room reserved below the last row so an anchored message can sit at the top. */
  const setSpacer = useCallback((h: number) => {
    const el = spacer.current;
    if (!el) return;
    const next = Math.max(0, Math.ceil(h));
    if (spacerHeight.current === next) return;
    spacerHeight.current = next;
    el.hidden = next === 0;
    el.style.height = `${next}px`;
    el.style.marginTop = next > 0 ? `${-spacerGap.current}px` : "";
  }, []);

  const scrollTo = useCallback(
    (top: number, behavior: ScrollBehavior = "auto", auto = false) => {
      const v = viewport.current;
      if (!v) return;
      const next = Math.max(0, top);
      if (Math.abs(v.scrollTop - next) <= EPS) {
        v.scrollTop = next;
        commit();
        return;
      }
      if (auto) setAutoscrolling(true);
      v.scrollTo({ top: next, behavior });
      scheduleCommit();
    },
    [commit, scheduleCommit, setAutoscrolling],
  );

  const scrollToStart = useCallback(
    ({ behavior = "auto" }: ScrollOptions = {}) => {
      if (!viewport.current) return false;
      setSpacer(0);
      anchored.current = null;
      mode.current = "free";
      scrollTo(0, behavior);
      return true;
    },
    [scrollTo, setSpacer],
  );

  const scrollToEnd = useCallback(
    ({ behavior = "auto" }: ScrollOptions = {}) => {
      const v = viewport.current;
      if (!v) return false;
      setSpacer(0);
      anchored.current = null;
      mode.current = opts.current.autoScroll ? "following" : "free";
      scrollTo(maxScrollTop(v), behavior, true);
      return true;
    },
    [scrollTo, setSpacer],
  );

  const scrollToElement = useCallback(
    (el: HTMLElement, { align = "start", behavior = "auto", margin = opts.current.scrollMargin }: ScrollOptions = {}, peek = false) => {
      const c = content.current;
      const v = viewport.current;
      if (!c || !v || !c.contains(el)) return false;
      const top = scrollTopFor(el, v, c, align, peek ? margin + opts.current.scrollPreviousItemPeek : margin);
      setSpacer(top + v.clientHeight - contentBottom(c, spacer.current, v));
      prependAnchor.current = { el, top: viewportTop(el, v) };
      mode.current = peek ? "anchored" : "settling";
      anchored.current = peek ? el : null;
      scrollTo(top, behavior);
      return true;
    },
    [scrollTo, setSpacer],
  );

  const reanchor = useCallback(() => {
    const el = anchored.current;
    if (!el?.isConnected || mode.current !== "anchored") return false;
    return scrollToElement(el, { align: "start" }, true);
  }, [scrollToElement]);

  const scrollToMessage = useCallback(
    (id: string, options?: ScrollOptions) => {
      const el = messages.current.get(id);
      defaultApplied.current = true;
      if (el && scrollToElement(el, options)) {
        pending.current = null;
        return true;
      }
      if (!el && itemCount.current > 0) return false;
      pending.current = { id, options };
      return true;
    },
    [scrollToElement],
  );

  const flushPending = useCallback(() => {
    const p = pending.current;
    const el = p && messages.current.get(p.id);
    if (!p || !el || !scrollToElement(el, p.options)) return false;
    pending.current = null;
    defaultApplied.current = true;
    return true;
  }, [scrollToElement]);

  const capturePrepend = useCallback(() => {
    const c = content.current;
    const v = viewport.current;
    const el = c && v ? firstVisible(c, spacer.current, v) : null;
    prependAnchor.current = el && v ? { el, top: viewportTop(el, v) } : null;
  }, []);

  /** After rows were added above: put the row that was first in view back where it was. A no-op where the browser's own scroll anchoring already did it. */
  const restorePrepend = useCallback(() => {
    const a = prependAnchor.current;
    const v = viewport.current;
    if (!a || !v || !a.el.isConnected) return;
    const delta = viewportTop(a.el, v) - a.top;
    if (Math.abs(delta) <= EPS) return;
    v.scrollTop += delta;
    a.top = viewportTop(a.el, v);
    scheduleCommit();
  }, [scheduleCommit]);

  const applyDefault = useCallback(() => {
    if (defaultApplied.current || itemCount.current === 0) return false;
    const c = content.current;
    const v = viewport.current;
    if (!c || !v) return false;
    let ok: boolean;
    if (defaultScrollPosition === "last-anchor") {
      const a = lastAnchor(itemsOf(c, spacer.current));
      // A short last turn fits below its question: opening at the end shows it whole, with no gap under it.
      const fits = a ? contentBottom(c, spacer.current, v) - (a.getBoundingClientRect().top - v.getBoundingClientRect().top + v.scrollTop) <= v.clientHeight : true;
      ok = a && !fits ? scrollToElement(a, { align: "start" }, true) : scrollToEnd();
    } else ok = defaultScrollPosition === "end" ? scrollToEnd() : scrollToStart();
    if (ok) defaultApplied.current = true;
    return ok;
  }, [defaultScrollPosition, scrollToElement, scrollToEnd, scrollToStart]);

  const contentChanged = useCallback(() => {
    const c = content.current;
    if (!c) return;
    const items = itemsOf(c, spacer.current);
    const prevCount = itemCount.current;
    const prevFirst = firstItem.current;
    const prevLast = lastItem.current;
    itemCount.current = items.length;
    firstItem.current = items[0] ?? null;
    lastItem.current = items[items.length - 1] ?? null;

    const reconcileScroll = () => {
      if (flushPending()) return;
      if (prevCount === 0) {
        if (applyDefault()) return;
        if (items.length && opts.current.autoScroll && scrollToEnd()) return;
        commit();
        return;
      }
      // Rows added above: keep the reader's place.
      // (Also when a fixed first row, such as a Load earlier button, stays on top: the last row did not change.)
      const prepended = (prevFirst && items.indexOf(prevFirst) > 0) || (items.length > prevCount && prevLast !== null && items[items.length - 1] === prevLast);
      if (preservePrepend.current && prepended) {
        restorePrepend();
        return;
      }
      if (items.length > prevCount) {
        const { first, many } = newAnchors(items, prevCount);
        if (first) {
          // Several questions at once while following (a sync, say): keep following instead of jumping back to the first.
          if (opts.current.autoScroll && mode.current === "following" && many) {
            scrollToEnd();
            return;
          }
          scrollToElement(first, { align: "start" }, true);
          handledAnchors.current.add(first);
          return;
        }
      }
      if (mode.current === "following" && opts.current.autoScroll) scrollToEnd();
      else commit();
    };
    reconcileScroll();
    capturePrepend();
  }, [applyDefault, capturePrepend, commit, flushPending, restorePrepend, scrollToElement, scrollToEnd]);

  /**
   * A reader who scrolled away during an anchored turn leaves the reserved room behind. Shrink it as the answer grows
   * or as they reach the real bottom, without moving them; at zero, hand back to following.
   */
  const drainSpacer = useCallback(() => {
    if (!opts.current.autoScroll || spacerHeight.current <= 0 || mode.current !== "free" || autoscrolling.current) return false;
    const v = viewport.current;
    const c = content.current;
    if (!v || !c) return false;
    const bottom = contentBottom(c, spacer.current, v);
    if (v.scrollTop + v.clientHeight - bottom <= 0) return false;
    const next = Math.max(0, bottom + spacerHeight.current - (v.scrollTop + v.clientHeight));
    if (next === 0) {
      scrollToEnd();
      return true;
    }
    setSpacer(next);
    return false;
  }, [scrollToEnd, setSpacer]);

  const resized = useCallback(() => {
    if (mode.current === "following" && opts.current.autoScroll) {
      scrollToEnd();
      return;
    }
    const before = spacerHeight.current;
    if (reanchor()) {
      // The answer filled the reserved room: the reader is at the live edge now, so follow it from here.
      if (opts.current.autoScroll && before > 0 && spacerHeight.current === 0) scrollToEnd();
      return;
    }
    if (drainSpacer()) return;
    scheduleCommit();
  }, [drainSpacer, reanchor, scheduleCommit, scrollToEnd]);

  const scrolled = useCallback(() => {
    drainSpacer();
    commit();
    capturePrepend();
  }, [capturePrepend, commit, drainSpacer]);

  const userIntent = useCallback(() => {
    if (mode.current !== "free") {
      anchored.current = null;
      mode.current = "free";
    }
  }, []);

  const register = useCallback(
    (id: string, el: HTMLElement | null, prev?: HTMLElement | null) => {
      if (el) {
        messages.current.set(id, el);
        if (pending.current?.id === id && pendingFrame.current === null) {
          pendingFrame.current = requestAnimationFrame(() => {
            pendingFrame.current = null;
            if (flushPending()) capturePrepend();
          });
        }
      } else if (prev && messages.current.get(id) === prev) messages.current.delete(id);
    },
    [capturePrepend, flushPending],
  );

  useLayoutEffect(() => {
    defaultApplied.current = false;
    applyDefault();
  }, [applyDefault]);

  useLayoutEffect(() => {
    if (autoScroll && mode.current === "following" && itemCount.current > 0) scrollToEnd();
    else {
      if (!autoScroll && mode.current === "following") mode.current = "free";
      commit();
    }
  }, [autoScroll, commit, scrollToEnd]);

  useEffect(
    () => () => {
      if (stateFrame.current !== null) cancelAnimationFrame(stateFrame.current);
      if (pendingFrame.current !== null) cancelAnimationFrame(pendingFrame.current);
      clearTimeout(autoscrollTimer.current ?? undefined);
      stateFrame.current = pendingFrame.current = autoscrollTimer.current = null;
    },
    [],
  );

  const setSpacerEl = useCallback((el: HTMLDivElement | null) => {
    spacer.current = el;
    spacerGap.current = flexGap(el?.parentElement ?? null);
  }, []);
  const mirror = useCallback(() => writeAttrs(store.get()), [store, writeAttrs]);

  return useMemo<Ctx>(
    () => ({
      viewport,
      setRoot: (el) => {
        root.current = el;
        if (el) mirror();
      },
      setViewport: (el) => {
        viewport.current = el;
        if (el) mirror();
      },
      setContent: (el) => {
        content.current = el;
      },
      setSpacer: setSpacerEl,
      register,
      contentChanged,
      resized,
      scrolled,
      userIntent,
      setPreservePrepend: (on) => {
        preservePrepend.current = on;
      },
      subscribe: store.subscribe,
      snapshot: store.get,
      scrollToEnd,
      scrollToStart,
      scrollToMessage,
    }),
    [contentChanged, mirror, register, resized, scrollToEnd, scrollToMessage, scrollToStart, scrolled, setSpacerEl, store, userIntent],
  );
}

/**
 * The scroller and its state. Put a Viewport inside, a Content inside that, and one Item per message. Mark the
 * reader's own messages with `scrollAnchor` so each new question lands at the top with room for its answer.
 */
export function MessageScroller({
  autoScroll = true,
  defaultScrollPosition = "end",
  scrollEdgeThreshold = 8,
  scrollPreviousItemPeek = 64,
  scrollMargin = 0,
  className,
  ref,
  ...props
}: MessageScrollerProps) {
  const ctx = useController({ autoScroll, defaultScrollPosition, scrollEdgeThreshold, scrollPreviousItemPeek, scrollMargin });
  const { setRoot } = ctx;
  return (
    <ScrollerContext.Provider value={ctx}>
      <div
        ref={(el) => {
          setRoot(el);
          setRefs(el, ref);
        }}
        data-slot="message-scroller"
        className={cn("group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden", className)}
        {...props}
      />
    </ScrollerContext.Provider>
  );
}

export interface MessageScrollerViewportProps extends ComponentProps<"div"> {
  /** Keep the reader's place when rows are added above (older history). Default true. */
  preserveScrollOnPrepend?: boolean;
}

/** The scrolling element. Focusable, so the keyboard can scroll it; named "Messages" unless you name it. */
export function MessageScrollerViewport({ preserveScrollOnPrepend = true, className, ref, onScroll, onWheel, onTouchMove, onKeyDown, ...props }: MessageScrollerViewportProps) {
  const ctx = useCtx("MessageScrollerViewport");
  const { resized, viewport, setPreservePrepend, setViewport, scrolled, userIntent } = ctx;
  useLayoutEffect(() => setPreservePrepend(preserveScrollOnPrepend), [setPreservePrepend, preserveScrollOnPrepend]);

  useEffect(() => {
    const v = viewport.current;
    if (!v || typeof ResizeObserver === "undefined") return;
    // Coalesced into a frame: the handler resizes the spacer inside the observed tree.
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(resized);
    });
    ro.observe(v);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [resized, viewport]);

  return (
    <div
      ref={(el) => {
        setViewport(el);
        setRefs(el, ref);
      }}
      role="region"
      aria-label="Messages"
      tabIndex={0}
      data-slot="message-scroller-viewport"
      onScroll={(e) => {
        scrolled();
        onScroll?.(e);
      }}
      onWheel={(e) => {
        userIntent();
        onWheel?.(e);
      }}
      onTouchMove={(e) => {
        userIntent();
        onTouchMove?.(e);
      }}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (USER_KEYS.has(e.key)) userIntent();
        onKeyDown?.(e);
      }}
      className={cn(
        "su-scroll size-full min-h-0 min-w-0 overflow-y-auto overscroll-contain outline-none [overflow-anchor:auto]",
        "focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]",
        className,
      )}
      {...props}
    />
  );
}

export interface MessageScrollerContentProps extends ComponentProps<"div"> {
  spacerClassName?: string;
}

/** The column of messages: a polite log, so screen readers hear new messages. */
export function MessageScrollerContent({ className, spacerClassName, children, ref, ...props }: MessageScrollerContentProps) {
  const ctx = useCtx("MessageScrollerContent");
  const el = useRef<HTMLDivElement | null>(null);
  const { contentChanged, resized, setContent, setSpacer } = ctx;

  useLayoutEffect(() => {
    const c = el.current;
    if (!c) return;
    contentChanged();
    if (typeof MutationObserver === "undefined") return;
    const mo = new MutationObserver(contentChanged);
    mo.observe(c, { childList: true });
    return () => mo.disconnect();
  }, [contentChanged]);

  useEffect(() => {
    const c = el.current;
    if (!c || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(resized);
    });
    ro.observe(c);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [resized]);

  return (
    <div
      ref={(node) => {
        el.current = node;
        setContent(node);
        setRefs(node, ref);
      }}
      role="log"
      aria-relevant="additions"
      data-slot="message-scroller-content"
      className={cn("flex h-max min-h-full flex-col", className)}
      {...props}
    >
      {children}
      <div ref={setSpacer} aria-hidden data-message-scroller-spacer="" hidden className={cn("shrink-0", spacerClassName)} />
    </div>
  );
}

export interface MessageScrollerItemProps extends ComponentProps<"div"> {
  /** Id for scrollToMessage. */
  messageId?: string;
  /** A message the reader sent: when it is added it is placed at the top, with the previous message peeking above. */
  scrollAnchor?: boolean;
}

/** One row of the thread. */
export function MessageScrollerItem({ messageId, scrollAnchor = false, className, ref, ...props }: MessageScrollerItemProps) {
  const { register } = useCtx("MessageScrollerItem");
  const prev = useRef<HTMLElement | null>(null);
  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      const before = prev.current;
      prev.current = el;
      if (messageId) register(messageId, el, before);
      setRefs(el, ref as Ref<HTMLDivElement> | undefined);
    },
    [messageId, ref, register],
  );
  return (
    <div
      ref={setRef}
      data-slot="message-scroller-item"
      data-message-id={messageId}
      data-scroll-anchor={scrollAnchor ? "true" : "false"}
      className={cn("min-w-0 shrink-0", className)}
      {...props}
    />
  );
}

/** The scroll commands, for your own controls: scrollToEnd, scrollToStart, scrollToMessage. */
export function useMessageScroller(): MessageScrollerApi {
  const { scrollToEnd, scrollToStart, scrollToMessage } = useCtx("useMessageScroller");
  return useMemo(() => ({ scrollToEnd, scrollToStart, scrollToMessage }), [scrollToEnd, scrollToStart, scrollToMessage]);
}

/** Whether there is more to scroll above (start) and below (end). Re-renders only when that changes. */
export function useMessageScrollerScrollable(): Scrollable {
  const { subscribe, snapshot } = useCtx("useMessageScrollerScrollable");
  return useSyncExternalStore(subscribe, snapshot, () => NONE);
}

export interface MessageScrollerButtonProps extends Omit<ComponentProps<"button">, "children"> {
  direction?: "start" | "end";
  behavior?: ScrollBehavior;
  /** Content instead of the arrow. Give the button an aria-label if it is only an icon. */
  children?: ReactNode;
}

/**
 * A round button at the bottom (or top) edge that shows while there is more to scroll that way. After the jump,
 * focus moves to the viewport so the keyboard keeps working where the reader is.
 */
export function MessageScrollerButton({ direction = "end", behavior = "smooth", className, children, onClick, ...props }: MessageScrollerButtonProps) {
  const { scrollToStart, scrollToEnd, viewport } = useCtx("MessageScrollerButton");
  const s = useMessageScrollerScrollable();
  const active = direction === "start" ? s.start : s.end;
  const label = direction === "end" ? "Jump to latest" : "Jump to first";
  return (
    <button
      type="button"
      aria-label={children ? undefined : label}
      aria-hidden={!active || undefined}
      inert={!active}
      tabIndex={active ? undefined : -1}
      data-active={active}
      data-direction={direction}
      onClick={(e: MouseEvent<HTMLButtonElement>) => {
        if (!active) return;
        onClick?.(e);
        if (e.defaultPrevented) return;
        if (direction === "start") scrollToStart({ behavior });
        else scrollToEnd({ behavior });
        viewport.current?.focus({ preventScroll: true });
      }}
      className={cn(
        "absolute left-1/2 z-10 grid h-8 min-w-8 -translate-x-1/2 place-items-center rounded-full border bg-background px-2 text-[12.5px] font-medium text-foreground shadow-[0_4px_12px_-4px_rgb(0_0_0/0.2)] transition-[translate,scale,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent [&_svg]:size-4",
        direction === "end" ? "bottom-4" : "top-4",
        active ? "translate-y-0 scale-100 opacity-100" : cn("pointer-events-none scale-95 opacity-0", direction === "end" ? "translate-y-2" : "-translate-y-2"),
        "motion-reduce:transition-opacity",
        focusRing,
        className,
      )}
      {...props}
    >
      {children ?? <Svg d={direction === "end" ? "M12 5v14m-6-6 6 6 6-6" : "M12 19V5m-6 6 6-6 6 6"} />}
    </button>
  );
}
