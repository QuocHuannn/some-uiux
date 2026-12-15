"use client";
/** @registry name="stretch-refresh" type="ui" title="Stretch Refresh" description="A scrolling list with pull-to-refresh. Drag it down from the top with a finger or the mouse and a line in the opening gap grows from the centre; at full width it turns to the primary colour, which means letting go will refresh. The line then runs while the work happens and gives way to the result, and new rows slide in at the top. A footer button does the same from the keyboard." */

/*
 * Stretch Refresh. The pull never re-renders the list: one function writes the offset of the rows and the width of
 * the line straight to the DOM, and React only hears about crossing the release point. Touch uses native non-passive
 * listeners that take over only when the list is scrolled to the top and the finger moves down, so normal scrolling
 * is untouched; a mouse drag starting at the top does the same through pointer events. The offset follows the kit
 * rubber band, so the list gets heavier the further it goes.
 */

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { RowShell, rubberBand, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";

export interface StretchRefreshProps<T> {
  /** Heading of the panel; also names the scrolling region. */
  title: string;
  /** One line under the heading, e.g. when it last updated. A new value rises in. */
  subtitle?: string;
  items: readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Runs on a release past the line or a press of the footer button. Update items before it settles; resolve with a short result ("2 new readings"). */
  onRefresh: () => Promise<string | void>;
  /** Pull in px (after resistance) at which the line is full and letting go refreshes. Default 64. */
  threshold?: number;
  /** Shown when there are no items. */
  empty?: ReactNode;
  /** Footer button text. Default "Check for updates". */
  refreshLabel?: string;
  /** Result when onRefresh resolves without one. Default "Nothing new". */
  doneLabel?: string;
  /** Result when onRefresh rejects. Default "Couldn't refresh". */
  errorLabel?: string;
  /** Footer hint at rest. Default "Pull the list down to refresh". */
  pullHint?: string;
  /** Footer hint once letting go would refresh. Default "Release to refresh". */
  releaseHint?: string;
  /** Footer text while refreshing, also announced. Default "Refreshing…". */
  refreshingLabel?: string;
  className?: string;
}

type Phase = "idle" | "pulling" | "refreshing" | "result";

const HOLD = 44; // where the rows wait while refreshing and while the result shows
const LIMIT = 140; // rubber band limit
const RESULT_MS = 1400;
const SNAP = "transform 360ms cubic-bezier(.22,1,.36,1)";

export function StretchRefresh<T>({ title, subtitle, items, getKey, renderItem, onRefresh, threshold = 64, empty, refreshLabel = "Check for updates", doneLabel = "Nothing new", errorLabel = "Couldn't refresh", pullHint = "Pull the list down to refresh", releaseHint = "Release to refresh", refreshingLabel = "Refreshing…", className }: StretchRefreshProps<T>) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [armed, setArmed] = useState(false);
  const [result, setResult] = useState<{ text: string; failed: boolean } | null>(null);
  const [announce, setAnnounce] = useState("");
  const titleId = useId();
  const rows = useMotionList([...items], getKey);

  const scrollRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const gapRef = useRef<HTMLDivElement>(null);
  const offset = useRef(0);
  const busy = useRef(false);
  const armedRef = useRef(false);
  const alive = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ onRefresh, doneLabel, errorLabel, threshold, refreshingLabel });
  useEffect(() => {
    latest.current = { onRefresh, doneLabel, errorLabel, threshold, refreshingLabel };
  });
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  /** Writes the pull to the DOM. `snap` glides there instead of following the hand. */
  const place = useCallback((px: number, snap: boolean) => {
    offset.current = px;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const list = listRef.current;
    if (list) {
      list.style.transition = snap && !reduce ? SNAP : "none";
      list.style.transform = px ? `translateY(${px.toFixed(1)}px)` : "";
    }
    if (gapRef.current) {
      gapRef.current.style.transition = snap && !reduce ? "opacity 240ms ease-out" : "none";
      gapRef.current.style.opacity = String(Math.min(1, px / 20));
    }
    if (lineRef.current && !busy.current) lineRef.current.style.transform = `scaleX(${Math.min(1, px / latest.current.threshold).toFixed(3)})`;
    const next = !busy.current && px >= latest.current.threshold;
    if (next !== armedRef.current) {
      armedRef.current = next;
      setArmed(next);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    clearTimeout(timer.current);
    armedRef.current = false;
    setArmed(false);
    setResult(null);
    setPhase("refreshing");
    setAnnounce(latest.current.refreshingLabel);
    place(HOLD, true);
    let text: string;
    let failed = false;
    try {
      text = (await latest.current.onRefresh()) || latest.current.doneLabel;
    } catch {
      text = latest.current.errorLabel;
      failed = true;
    }
    if (!alive.current) return;
    busy.current = false;
    setResult({ text, failed });
    setPhase("result");
    setAnnounce(text);
    timer.current = setTimeout(() => {
      place(0, true);
      // The result stays in the closing gap until the rows are back.
      timer.current = setTimeout(() => setPhase("idle"), 360);
    }, RESULT_MS);
  }, [place]);

  const release = useCallback(() => {
    if (busy.current) return;
    if (offset.current >= latest.current.threshold) void refresh();
    else {
      place(0, true);
      setPhase((p) => (p === "pulling" ? "idle" : p));
    }
  }, [place, refresh]);

  /** A pull can start only at rest: not while refreshing or while a result shows. */
  const canPull = () => !busy.current && (scrollRef.current?.scrollTop ?? 1) <= 0;
  const startPull = () => {
    clearTimeout(timer.current);
    setResult(null);
    setPhase("pulling");
  };

  // Touch: native listeners, so touchmove can be non-passive and stop the page from scrolling only while pulling.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let y0: number | null = null;
    let pulling = false;
    const onStart = (e: TouchEvent) => {
      y0 = e.touches.length === 1 && canPull() ? e.touches[0].clientY : null;
      pulling = false;
    };
    const onMove = (e: TouchEvent) => {
      if (y0 === null) return;
      const dy = e.touches[0].clientY - y0;
      if (!pulling) {
        if (dy <= 4 || el.scrollTop > 0) {
          if (dy < 0) y0 = null; // scrolling the list: leave it alone
          return;
        }
        pulling = true;
        y0 += 4;
        startPull();
      }
      e.preventDefault();
      place(rubberBand(Math.max(0, e.touches[0].clientY - y0), LIMIT), false);
    };
    const onEnd = () => {
      if (pulling) release();
      y0 = null;
      pulling = false;
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [place, release]);

  // Mouse and pen: a drag that starts with the list at the top. Touch is handled above.
  const mouse = useRef<{ id: number; y0: number; pulling: boolean } | null>(null);
  const dragged = useRef(false);
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragged.current = false;
    if (e.pointerType === "touch" || e.button !== 0 || !canPull()) return;
    mouse.current = { id: e.pointerId, y0: e.clientY, pulling: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const m = mouse.current;
    if (!m || m.id !== e.pointerId) return;
    const dy = e.clientY - m.y0;
    if (!m.pulling) {
      if (dy < -4) mouse.current = null;
      if (dy <= 6) return;
      m.pulling = true;
      m.y0 += 6;
      e.currentTarget.setPointerCapture(e.pointerId);
      startPull();
    }
    e.preventDefault();
    place(rubberBand(Math.max(0, e.clientY - m.y0), LIMIT), false);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const m = mouse.current;
    if (!m || m.id !== e.pointerId) return;
    mouse.current = null;
    if (!m.pulling) return;
    dragged.current = true;
    release();
  };

  const refreshing = phase === "refreshing";

  return (
    <div data-slot="stretch-refresh" className={cn("flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <header className="flex flex-col gap-0.5 border-b border-border px-4 py-3">
        <h3 id={titleId} className="truncate text-sm font-semibold">
          {title}
        </h3>
        {subtitle ? (
          <p key={subtitle} className="truncate text-xs text-muted-foreground [animation:su-stretch-refresh-rise_260ms_cubic-bezier(.22,1,.36,1)_both] motion-reduce:animate-none">
            {subtitle}
          </p>
        ) : null}
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        role="region"
        aria-labelledby={titleId}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          // A pull that ends over a row is not a click on it.
          if (dragged.current) {
            dragged.current = false;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className={cn("peer relative min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none", phase === "pulling" && "select-none")}
      >
        <div ref={gapRef} data-su-armed={armed || undefined} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex h-[44px] items-center justify-center opacity-0">
          {result && phase === "result" ? (
            <span className={cn("text-xs font-medium [animation:su-stretch-refresh-rise_220ms_ease-out_both] motion-reduce:animate-none", result.failed ? "text-destructive" : "text-foreground")}>{result.text}</span>
          ) : (
            <span className="relative h-[3px] w-24 overflow-hidden rounded-full bg-border">
              {refreshing ? (
                <span className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-primary [animation:su-stretch-refresh-run_900ms_cubic-bezier(.45,0,.55,1)_infinite] motion-reduce:w-full motion-reduce:animate-none" />
              ) : (
                // Starts at zero width; place() writes the transform from then on (React never resets an unchanged style).
                <span ref={lineRef} style={{ transform: "scaleX(0)" }} className={cn("absolute inset-0 origin-center rounded-full transition-colors duration-150", armed ? "bg-primary" : "bg-muted-foreground")} />
              )}
            </span>
          )}
        </div>
        {/* Later in the tree than the gap, so it covers it without a z-index (which would paint over the focus ring). */}
        <div ref={listRef} className="relative min-h-full bg-card">
          {rows.length === 0 ? (
            <div className="grid min-h-32 place-items-center px-4 py-8 text-center text-sm text-muted-foreground">{empty ?? "Nothing here yet"}</div>
          ) : (
            <ul aria-busy={refreshing || undefined} className="divide-y divide-border">
              {rows.map((row) => (
                <RowShell key={row.key} row={row}>
                  {renderItem(row.item)}
                </RowShell>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* The scroller's focus ring, drawn by the next sibling so the rows inside cannot paint over it. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-ring peer-focus-visible:outline-solid" />
      </div>
      <footer className="flex items-center justify-between gap-3 border-t border-border px-3 py-2">
        <p className="min-w-0 truncate text-xs text-muted-foreground">{refreshing ? refreshingLabel : armed ? releaseHint : pullHint}</p>
        <Button variant="ghost" size="sm" loading={refreshing} onClick={() => void refresh()} icon={<RefreshGlyph />}>
          {refreshLabel}
        </Button>
      </footer>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}

function RefreshGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
      <path d="M13.25 8A5.25 5.25 0 1 1 11.5 4.1" />
      <path d="M11.75 1.75v2.6h-2.6" />
    </svg>
  );
}

export default StretchRefresh;
