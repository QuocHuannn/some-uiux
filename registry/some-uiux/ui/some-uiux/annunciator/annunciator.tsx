"use client";
/* Adapted from hiteshbandhu/bevel (MIT, © 2026 the Bevel authors) packages/ui/src/components/annunciator.tsx and
   packages/ui/src/styles/annunciator.css @dc3ffb7. */

/**
 * Annunciator: a panel of engraved lamp windows, one per condition. A condition that starts lights its lamp and
 * flashes it (once a second) until someone acknowledges it; then the lamp burns steady for as long as the condition
 * lasts. A condition that ends before anyone saw it keeps blinking slowly with the lamp dark, so nothing passes
 * unnoticed. Press a lamp to acknowledge it, or Acknowledge for all of them; hold Test lamps to check every bulb.
 * Each new alarm is announced once; warnings interrupt, the rest wait their turn. Reduced motion: lamps never flash,
 * a corner mark shows what is new.
 */

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type AnnunciatorTone = "warning" | "caution" | "advisory" | "normal";

export interface AnnunciatorLamp {
  id: string;
  /** The engraved legend. Two or three short words read best. */
  label: string;
  /** Lamp colour: red warning, amber caution, white advisory, green normal. Default "caution". */
  tone?: AnnunciatorTone;
  /** Whether the condition is happening now. */
  active: boolean;
}

export interface AnnunciatorLabels {
  acknowledge: (count: number) => string;
  nothing: string;
  test: string;
  raised: (label: string) => string;
  cleared: (label: string) => string;
  summary: (unseen: number, active: number) => string;
}

export interface AnnunciatorProps {
  lamps: readonly AnnunciatorLamp[];
  /** Accessible name of the panel, e.g. "Cold room alarms". */
  label: string;
  /** Columns from 640px up. Phones get two. Default 3. */
  columns?: number;
  /** Called with the ids someone acknowledged (one lamp, or all at once). */
  onAcknowledge?: (ids: string[]) => void;
  /** Hold-to-test button that lights every lamp. Default true. */
  lampTest?: boolean;
  /** Reads each new alarm and each cleared one aloud, once. Default true. */
  announce?: boolean;
  labels?: Partial<AnnunciatorLabels>;
  className?: string;
}

const LABELS: AnnunciatorLabels = {
  acknowledge: (n) => (n === 1 ? "Acknowledge 1" : `Acknowledge ${n}`),
  nothing: "Nothing to acknowledge",
  test: "Test lamps",
  raised: (l) => `Alarm: ${l}.`,
  cleared: (l) => `Cleared: ${l}.`,
  summary: (unseen, active) =>
    unseen ? `${unseen} unacknowledged, ${active} active` : active ? `${active} active, all acknowledged` : "All normal",
};

/* Lamp colours and legend ink stay the same in light and dark mode, like the real panel. */
const LAMP: Record<AnnunciatorTone, string> = {
  warning: "oklch(0.72 0.19 25)",
  caution: "oklch(0.84 0.15 80)",
  advisory: "oklch(0.94 0.02 95)",
  normal: "oklch(0.82 0.16 150)",
};
const TONE_WORD: Record<AnnunciatorTone, string> = { warning: "warning", caution: "caution", advisory: "advisory", normal: "status" };

/** Unacknowledged lamps: "raised" (on, not yet seen) or "cleared" (ended before anyone saw it). */
type Unseen = Record<string, "raised" | "cleared">;

export function Annunciator({
  lamps,
  label,
  columns = 3,
  onAcknowledge,
  lampTest = true,
  announce = true,
  labels: labelsProp,
  className,
}: AnnunciatorProps) {
  const labels = { ...LABELS, ...labelsProp };
  // Lamps already on when the panel appears are new to whoever is looking: they flash, but are not read out.
  const [unseen, setUnseen] = useState<Unseen>(() => Object.fromEntries(lamps.filter((l) => l.active).map((l) => [l.id, "raised" as const])));
  const [testing, setTesting] = useState(false);
  const [polite, setPolite] = useState("");
  const [urgent, setUrgent] = useState("");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [offscreen, setOffscreen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const tiles = useRef(new Map<string, HTMLButtonElement>());
  // Set when a lamp button lets go of its node while it has focus (re-render or removal); checked after commit.
  const lostFocus = useRef(false);

  // Edges of each condition, worked out while rendering (React's "previous props in state" pattern): raise on start,
  // keep an unseen one blinking when it ends, forget removed lamps. Each edge is seen once, so each alarm is read once.
  const [prev, setPrev] = useState(lamps);
  if (prev.length !== lamps.length || lamps.some((l, i) => l.id !== prev[i].id || l.active !== prev[i].active)) {
    setPrev(lamps);
    const before = new Map(prev.map((l) => [l.id, l.active]));
    const raised: AnnunciatorLamp[] = [];
    const cleared: AnnunciatorLamp[] = [];
    for (const l of lamps) {
      const was = before.get(l.id) ?? false;
      if (l.active && !was) raised.push(l);
      else if (!l.active && was) cleared.push(l);
    }
    const ids = new Set(lamps.map((l) => l.id));
    setUnseen((all) => {
      let next: Unseen | null = null;
      const edit = () => (next ??= { ...all });
      for (const id of Object.keys(all)) if (!ids.has(id)) delete edit()[id];
      for (const l of raised) if (all[l.id] !== "raised") edit()[l.id] = "raised";
      for (const l of cleared) if (all[l.id] === "raised") edit()[l.id] = "cleared";
      return next ?? all;
    });
    if (announce) {
      // A repeated message gets a trailing no-break space so the live region still changes and is read again.
      const say = (set: (fn: (s: string) => string) => void, text: string) => set((s) => (s.replace(/\u00a0+$/, "") === text ? s + "\u00a0" : text));
      const warn = raised.filter((l) => l.tone === "warning");
      const rest = raised.filter((l) => l.tone !== "warning");
      if (warn.length) say(setUrgent, warn.map((l) => labels.raised(l.label)).join(" "));
      const calm = [...rest.map((l) => labels.raised(l.label)), ...cleared.map((l) => labels.cleared(l.label))];
      if (calm.length) say(setPolite, calm.join(" "));
    }
  }

  // Flashing pauses while the panel is off screen (the state does not change; only the blink stops).
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOffscreen(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // One panel, one rhythm: every blink starts on the same beat of the page clock, so lamps raised at different
  // moments flash together (out-of-step lamps read as a faster flicker). Paused off screen, so skipped there.
  useLayoutEffect(() => {
    if (offscreen) return;
    root.current?.querySelectorAll("[data-su-ann-blink]").forEach((el) => {
      for (const a of el.getAnimations()) if ("animationName" in a && a.startTime !== 0) a.startTime = 0;
    });
  });

  // A test held while the pointer or key leaves the button ends there.
  useEffect(() => {
    if (!testing) return;
    const stop = () => setTesting(false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
    };
  }, [testing]);

  const acknowledge = (ids: string[]) => {
    const hit = ids.filter((id) => id in unseen);
    if (!hit.length) return;
    setUnseen((all) => {
      const next = { ...all };
      for (const id of hit) delete next[id];
      return next;
    });
    onAcknowledge?.(hit);
  };

  const unseenIds = lamps.filter((l) => l.id in unseen).map((l) => l.id);
  const activeCount = lamps.filter((l) => l.active).length;
  const current = lamps.some((l) => l.id === focusId) ? focusId : (lamps[0]?.id ?? null);

  // A focused lamp removed from `lamps` hands focus to the lamp that now holds the Tab stop.
  useLayoutEffect(() => {
    if (!lostFocus.current) return;
    lostFocus.current = false;
    if (!root.current?.contains(document.activeElement)) (current ? tiles.current.get(current) : undefined)?.focus();
  });

  const onTileKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const cols = grid.current ? getComputedStyle(grid.current).gridTemplateColumns.split(" ").length : columns;
    const map: Record<string, number> = {
      ArrowRight: rtl ? index - 1 : index + 1,
      ArrowLeft: rtl ? index + 1 : index - 1,
      ArrowDown: index + cols,
      ArrowUp: index - cols,
      Home: 0,
      End: lamps.length - 1,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    const to = map[e.key];
    if (to < 0 || to >= lamps.length) return;
    const id = lamps[to].id;
    setFocusId(id);
    tiles.current.get(id)?.focus();
  };

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      data-su-annunciator=""
      data-offscreen={offscreen || undefined}
      className={cn(
        "group/ann flex w-full max-w-xl flex-col gap-3 rounded-xl p-3 text-[oklch(0.9_0.01_260)]",
        "bg-[linear-gradient(to_bottom,oklch(0.33_0.008_260),oklch(0.26_0.008_260))]",
        "shadow-[inset_0_1px_0_rgb(255_255_255/0.12),inset_0_-1px_0_rgb(0_0_0/0.35),0_1px_2px_rgb(0_0_0/0.25),0_12px_28px_-14px_rgb(0_0_0/0.6)]",
        className,
      )}
    >
      <div
        ref={grid}
        className="grid grid-cols-2 gap-1.5 rounded-lg bg-[oklch(0.17_0.006_260)] p-1.5 shadow-[inset_0_2px_4px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.08)] sm:grid-cols-[repeat(var(--su-ann-cols),minmax(0,1fr))]"
        style={{ ["--su-ann-cols" as string]: columns }}
      >
        {lamps.map((lamp, i) => {
          const tone = lamp.tone ?? "caution";
          const mark = unseen[lamp.id];
          const lit = testing || lamp.active;
          const blink = !testing && mark !== undefined;
          const state = mark === "raised" ? "new" : mark === "cleared" ? "cleared" : lamp.active ? "on" : "off";
          const said =
            state === "new"
              ? "new alarm, press to acknowledge"
              : state === "cleared"
                ? "cleared before it was seen, press to acknowledge"
                : state === "on"
                  ? "active, acknowledged"
                  : "normal";
          return (
            <button
              key={lamp.id}
              ref={(el) => {
                if (el) tiles.current.set(lamp.id, el);
                else {
                  if (tiles.current.get(lamp.id) === document.activeElement) lostFocus.current = true;
                  tiles.current.delete(lamp.id);
                }
              }}
              type="button"
              tabIndex={lamp.id === current ? 0 : -1}
              aria-label={`${lamp.label}, ${TONE_WORD[tone]}: ${said}`}
              aria-disabled={mark === undefined || undefined}
              data-state={state}
              onFocus={() => setFocusId(lamp.id)}
              onKeyDown={(e) => onTileKey(e, i)}
              onClick={() => acknowledge([lamp.id])}
              className={cn(
                "relative isolate grid min-h-14 place-items-center overflow-hidden rounded-[5px] bg-[oklch(0.22_0.006_260)] px-2 py-2.5 text-center",
                "text-[11px] leading-tight font-bold tracking-[0.08em] uppercase",
                "shadow-[inset_0_1px_2px_rgb(0_0_0/0.7)] outline-none forced-colors:border forced-colors:border-[CanvasText]",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[oklch(0.97_0.01_260)] focus-visible:outline-solid",
                mark ? "cursor-pointer" : "cursor-default",
              )}
              style={{ ["--su-ann-lamp" as string]: LAMP[tone] }}
            >
              {/* The dark window and its engraved legend. */}
              <span
                aria-hidden
                data-su-ann-blink={blink || undefined}
                className={cn(
                  "col-start-1 row-start-1 text-[oklch(0.76_0.01_260)]",
                  lit && !blink && "invisible",
                  blink && "animate-[su-annunciator-blink_var(--su-ann-period)_steps(1,end)_infinite_calc(var(--su-ann-period)/-2)] motion-reduce:animate-none",
                  blink && lit && "motion-reduce:invisible",
                  "group-data-offscreen/ann:[animation-play-state:paused]",
                )}
                style={{ ["--su-ann-period" as string]: mark === "cleared" ? "2s" : "1s" }}
              >
                {lamp.label}
              </span>
              {/* The lamp behind the legend: lit while the condition lasts, flashing while nobody has seen it. */}
              <span
                aria-hidden
                data-su-ann-blink={blink || undefined}
                className={cn(
                  "absolute inset-0 grid place-items-center bg-(--su-ann-lamp) px-2 py-2.5 text-[oklch(0.2_0.02_60)]",
                  "shadow-[inset_0_0_10px_rgb(0_0_0/0.18),0_0_14px_var(--su-ann-lamp)]",
                  // High contrast themes: a lit window is a Highlight block, so lit and dark still differ.
                  "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
                  "transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                  !lit && !blink && "opacity-0",
                  blink && "animate-[su-annunciator-blink_var(--su-ann-period)_steps(1,end)_infinite] motion-reduce:animate-none",
                  blink && !lit && "motion-reduce:opacity-0",
                  "group-data-offscreen/ann:[animation-play-state:paused]",
                )}
                style={{ ["--su-ann-period" as string]: mark === "cleared" ? "2s" : "1s" }}
              >
                {lamp.label}
              </span>
              {/* Glass over the window. */}
              <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(255_255_255/0.14),transparent_45%)]" />
              {/* Without flashing, a corner mark says it has not been seen. */}
              {mark && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute end-1 top-1 hidden size-2 rounded-full motion-reduce:block forced-colors:forced-color-adjust-none",
                    lit ? "bg-[oklch(0.2_0.02_60)] forced-colors:bg-[HighlightText]" : "bg-(--su-ann-lamp) forced-colors:bg-[CanvasText]",
                  )}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p className="min-w-0 text-[12px] font-medium tracking-wide text-[oklch(0.8_0.01_260)] tabular-nums">
          {labels.summary(unseenIds.length, activeCount)}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {lampTest && (
            <button
              type="button"
              aria-pressed={testing}
              onPointerDown={(e) => {
                if (e.button === 0) setTesting(true);
              }}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  if (!e.repeat) setTesting(true);
                }
              }}
              onKeyUp={(e) => {
                if (e.key === " " || e.key === "Enter") setTesting(false);
              }}
              onBlur={() => setTesting(false)}
              onContextMenu={(e) => e.preventDefault()}
              className={cn(
                "h-9 touch-none rounded-md px-3 text-[12.5px] font-semibold text-[oklch(0.9_0.01_260)] select-none forced-colors:border forced-colors:border-[ButtonText]",
                "bg-[linear-gradient(to_bottom,oklch(0.36_0.008_260),oklch(0.3_0.008_260))] shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.4)]",
                "transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) aria-pressed:translate-y-px aria-pressed:shadow-[inset_0_1px_3px_rgb(0_0_0/0.5)] motion-reduce:transition-none",
                "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[oklch(0.97_0.01_260)] focus-visible:outline-solid",
              )}
            >
              {labels.test}
            </button>
          )}
          <button
            type="button"
            aria-disabled={unseenIds.length === 0 || undefined}
            onClick={() => acknowledge(unseenIds)}
            className={cn(
              "h-9 rounded-md px-3.5 text-[12.5px] font-semibold tabular-nums forced-colors:border forced-colors:border-[ButtonText] forced-colors:aria-disabled:border-[GrayText] forced-colors:aria-disabled:text-[GrayText]",
              "bg-[linear-gradient(to_bottom,oklch(0.95_0.01_90),oklch(0.86_0.01_90))] text-[oklch(0.2_0.01_260)] shadow-[inset_0_-2px_0_oklch(0.7_0.01_90),0_1px_2px_rgb(0_0_0/0.4)]",
              "transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) not-aria-disabled:active:translate-y-px motion-reduce:transition-none",
              "aria-disabled:cursor-not-allowed aria-disabled:bg-none aria-disabled:bg-[oklch(0.33_0.008_260)] aria-disabled:text-[oklch(0.78_0.01_260)] aria-disabled:shadow-none",
              "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[oklch(0.97_0.01_260)] focus-visible:outline-solid",
            )}
          >
            {unseenIds.length ? labels.acknowledge(unseenIds.length) : labels.nothing}
          </button>
        </div>
      </div>

      <span role="alert" className="sr-only">
        {urgent}
      </span>
      <span role="status" aria-live="polite" className="sr-only">
        {polite}
      </span>
    </div>
  );
}
