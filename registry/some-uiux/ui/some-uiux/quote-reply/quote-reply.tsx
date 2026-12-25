"use client";
/** @registry name="quote-reply" type="ui" title="Quote Reply" description="Select a passage in a message for a toolbar with Quote, Explain and Rewrite; the passage lands above the composer as a removable quote." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/quote-reply.tsx @37792a4. */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface QuoteAction {
  id: string;
  label: string;
  /** One of the built-in glyphs, or your own node. */
  icon?: "quote" | "explain" | "rewrite" | ReactNode;
}

export interface QuoteReplyProps {
  /** The message the reader selects from. */
  children: ReactNode;
  /** The buttons over a selection. Default Quote, Explain and Rewrite. */
  actions?: QuoteAction[];
  /** An action on the selected text. The selection is cleared afterwards. */
  onAction: (action: string, text: string) => void;
  /** Shortest selection, in characters, that shows the toolbar. Default 2. */
  minLength?: number;
  className?: string;
}

export const DEFAULT_QUOTE_ACTIONS: QuoteAction[] = [
  { id: "quote", label: "Quote", icon: "quote" },
  { id: "explain", label: "Explain", icon: "explain" },
  { id: "rewrite", label: "Rewrite", icon: "rewrite" },
];

function ActionGlyph({ icon }: { icon: QuoteAction["icon"] }) {
  if (icon !== "quote" && icon !== "explain" && icon !== "rewrite") return <>{icon}</>;
  const p = { "aria-hidden": true, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, className: "size-3.5 flex-none" };
  if (icon === "quote")
    return (
      <svg {...p}>
        <path d="M3 8.5h3v3.75H3V8.5Zm0 0c0-2.25.75-3.75 2.75-4.75M9.5 8.5h3v3.75h-3V8.5Zm0 0c0-2.25.75-3.75 2.75-4.75" />
      </svg>
    );
  if (icon === "explain")
    return (
      <svg {...p}>
        <path d="M8 2.25 9.1 5.6a2 2 0 0 0 1.3 1.3L13.75 8l-3.35 1.1a2 2 0 0 0-1.3 1.3L8 13.75 6.9 10.4a2 2 0 0 0-1.3-1.3L2.25 8 5.6 6.9a2 2 0 0 0 1.3-1.3L8 2.25Z" />
      </svg>
    );
  return (
    <svg {...p}>
      <path d="M10.5 3.25 12.75 5.5 6 12.25H3.75V10L10.5 3.25ZM9 13h4" />
    </svg>
  );
}

type Spot = { x: number; y: number; below: boolean; text: string };

/**
 * Select text in a message and a small toolbar offers Quote, Explain and Rewrite for that passage. It works with
 * the mouse, touch, and the keyboard (select with Shift and the arrow keys under caret browsing, then Tab to the
 * toolbar). Escape puts it away.
 */
export function QuoteReply({ children, actions = DEFAULT_QUOTE_ACTIONS, onAction, minLength = 2, className }: QuoteReplyProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  /** The toolbar's size and the width of the message's box. */
  const [fit, setFit] = useState<{ w: number; h: number; room: number } | null>(null);
  const dismissed = useRef<string | null>(null);
  const id = useId();

  const read = useCallback(() => {
    const root = rootRef.current;
    const content = contentRef.current;
    const sel = typeof window === "undefined" ? null : window.getSelection();
    if (!root || !content || !sel || sel.rangeCount === 0 || sel.isCollapsed) return setSpot(null);
    const range = sel.getRangeAt(0);
    if (!content.contains(range.commonAncestorContainer)) return setSpot(null);
    const text = sel.toString().replace(/\s+/g, " ").trim();
    if (text.length < minLength) return setSpot(null);
    if (dismissed.current === text) return;
    dismissed.current = null;
    const rects = [...range.getClientRects()].filter((r) => r.width > 0);
    const first = rects[0] ?? range.getBoundingClientRect();
    const last = rects[rects.length - 1] ?? first;
    const box = root.getBoundingClientRect();
    // On a touch screen the system's own selection menu sits above the selection, so the toolbar goes below it.
    const coarse = window.matchMedia?.("(pointer: coarse)").matches;
    const below = coarse || first.top - box.top < 48;
    const anchor = below ? last : first;
    setSpot({ x: anchor.left + anchor.width / 2 - box.left, y: below ? last.bottom - box.top + 8 : first.top - box.top - 8, below, text });
  }, [minLength]);

  useEffect(() => {
    let frame = 0;
    const onChange = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    document.addEventListener("selectionchange", onChange);
    window.addEventListener("resize", onChange);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", onChange);
      window.removeEventListener("resize", onChange);
    };
  }, [read]);

  // Measure the toolbar so it can be kept inside the message's box.
  useLayoutEffect(() => {
    const el = barRef.current;
    const root = rootRef.current;
    if (!spot || !el || !root) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const room = root.clientWidth;
      setFit((s) => (s && s.w === w && s.h === h && s.room === room ? s : { w, h, room }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [spot]);

  // Where focus was before it entered the toolbar, to give it back when the toolbar goes away.
  const focusBefore = useRef<HTMLElement | null>(null);
  const close = (clear: boolean) => {
    // Only if focus is still in the toolbar: an action that moved it (to the composer) keeps its choice.
    if (barRef.current?.contains(document.activeElement)) {
      const back = focusBefore.current?.isConnected ? focusBefore.current : contentRef.current;
      back?.focus({ preventScroll: true });
    }
    if (clear) window.getSelection()?.removeAllRanges();
    else if (spot) dismissed.current = spot.text;
    setSpot(null);
  };

  const run = (action: string) => {
    if (!spot) return;
    onAction(action, spot.text);
    close(true);
  };

  const onBarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const buttons = [...(barRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step !== undefined) {
      e.preventDefault();
      buttons[(at + step + buttons.length) % buttons.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      buttons[e.key === "Home" ? 0 : buttons.length - 1]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      close(false);
    }
  };

  useEffect(() => {
    if (!spot) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && close(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const left = spot && fit ? Math.min(Math.max(spot.x - fit.w / 2, 0), Math.max(0, fit.room - fit.w)) : 0;
  const top = spot && fit ? (spot.below ? spot.y : spot.y - fit.h) : 0;

  return (
    <div ref={rootRef} data-slot="quote-reply" className={cn("relative", className)}>
      <div ref={contentRef} tabIndex={-1} aria-describedby={`${id}-hint`} className="rounded-md focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring selection:bg-[color-mix(in_srgb,var(--su-accent,var(--color-indigo-500))_22%,transparent)]">
        {children}
      </div>
      <span id={`${id}-hint`} className="sr-only">
        Select text to quote it, ask about it or have it rewritten.
      </span>
      {spot && (
        <div
          ref={barRef}
          role="toolbar"
          aria-label="Selected text"
          onKeyDown={onBarKey}
          onFocus={(e) => {
            const from = e.relatedTarget as HTMLElement | null;
            if (!barRef.current?.contains(from)) focusBefore.current = from;
          }}
          // Keep the selection: a press on the toolbar must not collapse it.
          onMouseDown={(e) => e.preventDefault()}
          style={{ left, top, visibility: fit ? undefined : "hidden" }}
          className={cn(
            "absolute z-20 flex items-center gap-0.5 rounded-xl bg-popover p-1 text-popover-foreground",
            "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_rgb(0_0_0/0.06)]",
            "motion-safe:animate-[su-pop_var(--su-dur-fast)_var(--su-ease-out)_both]",
          )}
        >
          {actions.map((a, i) => (
            <button
              key={a.id}
              type="button"
              tabIndex={i === 0 ? 0 : -1}
              onClick={() => run(a.id)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium whitespace-nowrap text-foreground/80 transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground pointer-coarse:h-9",
                focusRing,
                "focus-visible:outline-offset-0",
              )}
            >
              <ActionGlyph icon={a.icon} />
              {a.label}
            </button>
          ))}
        </div>
      )}
      <span aria-live="polite" className="sr-only">
        {spot ? `${actions.length} actions for the selected text: press Tab to reach them.` : ""}
      </span>
    </div>
  );
}

export interface QuotedReplyProps {
  /** The quoted passage. */
  text: string;
  /** What the reply asks of it, e.g. "Explain". Default "Replying to". */
  label?: string;
  /** Adds a remove button. */
  onRemove?: () => void;
  className?: string;
}

/** The quoted passage above the composer, with a remove button. */
export function QuotedReply({ text, label = "Replying to", onRemove, className }: QuotedReplyProps) {
  return (
    <figure data-slot="quoted-reply" className={cn("flex items-start gap-2 rounded-lg bg-muted/60 py-2 pr-1.5 pl-3 shadow-[inset_2px_0_0_color-mix(in_srgb,var(--su-accent,var(--color-indigo-500))_65%,transparent)]", className)}>
      <div className="min-w-0 flex-1">
        <figcaption className="text-[12px] font-medium text-muted-foreground">{label}</figcaption>
        <blockquote className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-foreground/85">{text}</blockquote>
      </div>
      {onRemove && (
        <button
          type="button"
          aria-label="Remove the quote"
          onClick={onRemove}
          className={cn("relative grid size-6 flex-none place-items-center rounded-md text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-2", focusRing)}
        >
          <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3">
            <path d="m3 3 6 6M9 3 3 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </figure>
  );
}

export default QuoteReply;
