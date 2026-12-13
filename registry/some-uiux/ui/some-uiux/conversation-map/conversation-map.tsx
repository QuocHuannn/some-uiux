"use client";
/** @registry name="conversation-map" type="ui" title="Conversation Map" description="A minimap rail for a long thread: a tick per turn, the visible and current turns marked, a preview card on hover or focus, and a hook that tracks the scroll." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/conversation-map.tsx @37792a4. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { FLOAT_FADE, FLOAT_SURFACE, useFloating } from "@/components/ui/some-uiux/use-floating";
import { cn } from "@/lib/some-uiux/utils";

export interface ConversationMapEntry {
  id: string;
  /** One line about the turn: the question, or the answer's gist. */
  title: string;
  /** A little more, shown in the card. */
  preview?: string;
  /** User turns draw a short tick, assistant turns a long one. Default "assistant". */
  role?: "user" | "assistant";
}

export interface ConversationMapProps {
  entries: ConversationMapEntry[];
  /** The turn being read (the rail marks it and starts Tab there). */
  activeId?: string;
  /** Turns on screen now; their ticks are darker. */
  visibleIds?: readonly string[];
  /** A tick was chosen: scroll that turn into view. */
  onSelect?: (id: string) => void;
  /** Where the card opens. Default "left", for a rail on the right edge. */
  side?: "left" | "right";
  "aria-label"?: string;
  className?: string;
}

/**
 * Tracks which turns of a scrolling thread are on screen and which one is being read. Mark each turn with
 * `data-turn="<id>"` inside the scroll container. `scrollTo` scrolls a turn to the top and moves focus to it.
 */
export function useConversationMap(scrollRef: RefObject<HTMLElement | null>, ids: readonly string[]) {
  const [activeId, setActiveId] = useState<string | undefined>(ids[0]);
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const key = ids.join("\u0000");

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    let frame = 0;
    const measure = () => {
      const box = root.getBoundingClientRect();
      // The turn whose top passed a third of the way down is the one being read; at the very top the first, at the
      // very bottom the last.
      const line = box.top + box.height / 3;
      const atEnd = root.scrollTop + root.clientHeight >= root.scrollHeight - 2;
      const seen: string[] = [];
      let current: string | undefined;
      for (const id of ids) {
        const el = root.querySelector<HTMLElement>(`[data-turn="${CSS.escape(id)}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom > box.top + 1 && r.top < box.bottom - 1) seen.push(id);
        if (r.top <= line) current = id;
      }
      if (root.scrollTop <= 2 && seen.length) current = seen[0];
      else if (atEnd && seen.length) current = seen[seen.length - 1];
      setVisibleIds((v) => (v.join("\u0000") === seen.join("\u0000") ? v : seen));
      setActiveId(current ?? ids[0]);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    root.addEventListener("scroll", onScroll, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onScroll);
    ro?.observe(root);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("scroll", onScroll);
      ro?.disconnect();
    };
    // ids are compared by value through key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollRef, key]);

  const scrollTo = useCallback(
    (id: string) => {
      const root = scrollRef.current;
      const el = root?.querySelector<HTMLElement>(`[data-turn="${CSS.escape(id)}"]`);
      if (!root || !el) return;
      const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const top = root.scrollTop + el.getBoundingClientRect().top - root.getBoundingClientRect().top - 12;
      root.scrollTo({ top, behavior: still ? "auto" : "smooth" });
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    },
    [scrollRef],
  );

  return { activeId, visibleIds, scrollTo };
}

/** The card for the tick under the pointer or focus, beside the rail. */
function TurnCard({ anchor, entry, index, side }: { anchor: HTMLElement | null; entry: ConversationMapEntry | null; index: number; side: "left" | "right" }) {
  const open = Boolean(anchor && entry);
  const { triggerRef, floatingRef, style, placement, portalHost, closing, update } = useFloating<HTMLElement, HTMLDivElement>({ open, side, align: "center", offset: 6 });
  useLayoutEffect(() => {
    if (!anchor) return;
    triggerRef.current = anchor;
    update();
  }, [anchor, triggerRef, update]);
  const last = useRef<{ entry: ConversationMapEntry; index: number } | null>(null);
  if (entry) last.current = { entry, index };
  const shown = last.current;
  if (!portalHost || !shown) return null;
  return createPortal(
    <div ref={floatingRef} aria-hidden="true" data-side={placement} data-state={closing ? "closed" : "open"} style={style} className={cn("pointer-events-none z-[60] w-60 max-w-[calc(100vw-1rem)] p-3", FLOAT_SURFACE, FLOAT_FADE)}>
      <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
        <span>{shown.entry.role === "user" ? "You" : "Assistant"}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">Turn {shown.index + 1}</span>
      </p>
      <p className="mt-1 line-clamp-2 text-[13px] leading-snug font-medium">{shown.entry.title}</p>
      {shown.entry.preview && <p className="mt-1 line-clamp-3 text-[12.5px] leading-relaxed text-muted-foreground">{shown.entry.preview}</p>}
    </div>,
    portalHost,
  );
}

/**
 * A minimap of a long thread: one tick per turn, darker for the ones on screen, strongest for the one being read.
 * Hover or focus a tick to preview the turn; click it to go there. Arrow keys move along the rail.
 */
export function ConversationMap({ entries, activeId, visibleIds, onSelect, side = "left", "aria-label": label = "Conversation map", className }: ConversationMapProps) {
  const railRef = useRef<HTMLElement>(null);
  const ticks = useRef(new Map<string, HTMLButtonElement>());
  const [hover, setHover] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [rovingId, setRovingId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const inView = new Set(visibleIds);
  const activeIndex = entries.findIndex((e) => e.id === activeId);
  const tabId = (rovingId && entries.some((e) => e.id === rovingId) ? rovingId : null) ?? entries[Math.max(0, activeIndex)]?.id;
  const cardId = hover ?? focused;
  const cardIndex = entries.findIndex((e) => e.id === cardId);
  const cardEntry = cardIndex >= 0 ? entries[cardIndex]! : null;

  useEffect(() => {
    if (!cardId) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setHover(null);
      setFocused(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [cardId]);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const at = entries.findIndex((x) => ticks.current.get(x.id) === e.target);
    if (at < 0) return;
    const next = { ArrowUp: at - 1, ArrowLeft: at - 1, ArrowDown: at + 1, ArrowRight: at + 1, Home: 0, End: entries.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const target = entries[Math.min(Math.max(next, 0), entries.length - 1)];
    if (target) ticks.current.get(target.id)?.focus();
  };

  return (
    <nav ref={railRef} aria-label={label} data-slot="conversation-map" onKeyDown={onKeyDown} className={cn("group/rail flex h-full w-7 flex-col justify-center py-2", className)}>
      <ol className="flex max-h-full min-h-0 flex-col">
        {entries.map((entry, index) => {
          const current = index === activeIndex;
          const onScreen = current || inView.has(entry.id);
          const pointed = cardId === entry.id;
          const user = entry.role === "user";
          return (
            <li key={entry.id} className="flex min-h-1.5 flex-1 basis-6">
              <button
                ref={(el) => {
                  if (el) ticks.current.set(entry.id, el);
                  else ticks.current.delete(entry.id);
                }}
                type="button"
                tabIndex={entry.id === tabId ? 0 : -1}
                aria-label={`Turn ${index + 1}, ${user ? "you" : "assistant"}: ${entry.title}`}
                aria-current={current ? "location" : undefined}
                onPointerEnter={(e) => {
                  if (e.pointerType === "touch") return;
                  clearTimeout(timer.current);
                  // The first card waits a moment; moving along the rail while one is open does not.
                  if (hover) setHover(entry.id);
                  else timer.current = setTimeout(() => setHover(entry.id), 120);
                }}
                onPointerLeave={() => {
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => setHover(null), 80);
                }}
                onFocus={(e) => {
                  setRovingId(entry.id);
                  if (e.currentTarget.matches(":focus-visible")) setFocused(entry.id);
                }}
                onBlur={() => setFocused((f) => (f === entry.id ? null : f))}
                onClick={() => {
                  setHover(null);
                  onSelect?.(entry.id);
                }}
                className={cn(
                  "group flex max-h-6 w-full flex-1 items-center rounded-[4px] outline-none focus-visible:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring",
                  side === "left" ? "justify-end" : "justify-start",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    // One fixed bar, lengthened and thickened with scale only.
                    "mx-1 h-[3px] w-5 rounded-full transition-[scale,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                    side === "left" ? "origin-right" : "origin-left",
                    current ? "bg-foreground/90" : "scale-y-[0.67]",
                    !current && (onScreen ? "bg-foreground/50" : "bg-foreground/22"),
                    pointed ? "scale-x-100 bg-foreground/85" : user ? "scale-x-[0.4] group-hover/rail:scale-x-[0.6]" : "scale-x-[0.7] group-hover/rail:scale-x-[0.8]",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ol>
      <TurnCard anchor={cardEntry ? (ticks.current.get(cardEntry.id) ?? null) : null} entry={cardEntry} index={cardIndex} side={side} />
    </nav>
  );
}

export default ConversationMap;
