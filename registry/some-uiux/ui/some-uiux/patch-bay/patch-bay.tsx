"use client";
/* Adapted from hiteshbandhu/bevel (MIT, © 2026 the Bevel authors) packages/ui/src/components/patch-bay.tsx and
   packages/ui/src/styles/patch-bay.css @dc3ffb7. */

/**
 * PatchBay: route sources to destinations with patch cables, many to many. Two rows of jacks on a rack panel, sources
 * on top and destinations below, joined by cables that hang a little between them.
 *
 * Pick up a cable by pressing a jack, then press a jack in the other row to plug it in; patching a pair that is already
 * patched pulls that cable out. Or drag from one jack to another in one go. While a cable is in hand it hangs from its
 * jack and follows the pointer; Escape, or pressing the same jack again, puts it back. Delete or Backspace on a jack
 * pulls every cable on it. A visible list of routes, each with its own Unpatch button, says the same thing in words.
 *
 * Keyboard: each row is one Tab stop; Arrow Left / Right move along a row, Arrow Up / Down jump to the other row at the
 * nearest jack, Home and End go to the ends. Each jack is a button named by its label and described by what it is
 * patched to. Every pick-up, patch, refusal and unpatch is announced politely. When an Unpatch button goes with its
 * route, focus moves to the next route's button, or to the list when it is empty.
 *
 * Changes from the source: one flat component with `sources` / `destinations`, drag to patch, the cable in hand that
 * follows the pointer, a `canPatch` rule with a spoken reason, roving Tab stops per row, cables that drop in on a
 * spring, a focus target for removed routes, and theme tokens around the fixed panel and cable colours.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { X } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface PatchJack {
  value: string;
  /** Printed on the jack's strip; also its accessible name. Dots, slashes and underscores may break a long name. */
  label: string;
}

/** One cable: a source's value, then a destination's value. */
export type PatchRoute = [from: string, to: string];
type Side = "source" | "destination";

export interface PatchBayProps {
  sources: PatchJack[];
  destinations: PatchJack[];
  /** Names of the two rows. Default "Sources" and "Destinations". */
  sourcesLabel?: string;
  destinationsLabel?: string;
  /** The cables, controlled. */
  value?: PatchRoute[];
  defaultValue?: PatchRoute[];
  onValueChange?: (value: PatchRoute[]) => void;
  /** Refuse a patch: return false, or a sentence saying why (it is announced and shown). */
  canPatch?: (from: string, to: string) => boolean | string;
  /** Accessible name of the whole bay. */
  label: string;
  /** Show the list of routes with Unpatch buttons under the panel. Default true. */
  routes?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const CABLES = ["oklch(0.62 0.2 27)", "oklch(0.6 0.15 255)", "oklch(0.82 0.15 90)", "oklch(0.64 0.14 150)", "oklch(0.93 0.01 90)", "oklch(0.6 0.16 320)"];
const PANEL = "oklch(0.27 0.008 260)";
const SAG_SPRING = { k: 260, c: 11 };

const keyOf = (side: Side, value: string) => `${side}:${value}`;
const routeKey = (r: PatchRoute) => `${r[0]}\u0000${r[1]}`;
const same = (a: PatchRoute, b: PatchRoute) => a[0] === b[0] && a[1] === b[1];
const listOf = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

type Point = { x: number; y: number };

/** A cable from a to b that drops out of the source, hangs by `sag`, and comes into the destination from above. */
function cablePath(a: Point, b: Point, sag: number) {
  const dy = Math.abs(b.y - a.y);
  const span = Math.abs(b.x - a.x);
  const drop = (dy * 0.8 + span * 0.12) * sag;
  return `M ${a.x} ${a.y} C ${a.x} ${a.y + drop}, ${b.x} ${b.y - dy * 0.15 * sag}, ${b.x} ${b.y}`;
}

export function PatchBay({ sources, destinations, sourcesLabel = "Sources", destinationsLabel = "Destinations", value, defaultValue = [], onValueChange, canPatch, label, routes: showRoutes = true, disabled = false, className, style }: PatchBayProps) {
  const [own, setOwn] = useState<PatchRoute[]>(defaultValue);
  const routes = value ?? own;
  const [armed, setArmed] = useState<null | { side: Side; value: string }>(null);
  const [said, setSaid] = useState("");
  const [refusal, setRefusal] = useState("");
  const [active, setActive] = useState<Record<Side, number>>({ source: 0, destination: 0 });
  const [points, setPoints] = useState<Record<string, Point>>({});
  const [hand, setHand] = useState<Point | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const sockets = useRef(new Map<string, HTMLElement>());
  const jacks = useRef(new Map<string, HTMLButtonElement>());
  const unpatchButtons = useRef(new Map<string, HTMLButtonElement>());
  const list = useRef<HTMLUListElement>(null);
  const drag = useRef<null | { id: number; side: Side; value: string; x: number; y: number; moved: boolean }>(null);
  const swallowClick = useRef(false);
  const descBase = useId();

  const rows: Record<Side, PatchJack[]> = { source: sources, destination: destinations };
  const labelOf = (side: Side, v: string) => rows[side].find((j) => j.value === v)?.label ?? v;
  const rowName = (side: Side) => (side === "source" ? sourcesLabel : destinationsLabel).toLowerCase();

  /* ── Where the sockets are, for the cables ── */
  const measure = useCallback(() => {
    const box = panel.current?.getBoundingClientRect();
    if (!box) return;
    const next: Record<string, Point> = {};
    for (const [k, el] of sockets.current) {
      const r = el.getBoundingClientRect();
      next[k] = { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    }
    setPoints(next);
  }, []);
  useLayoutEffect(measure, [measure, sources, destinations]);
  useEffect(() => {
    const el = panel.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  /* ── Cables drop in on a spring: sag 0 (tight) to 1 (hanging), with a little bounce ── */
  const keys = routes.map(routeKey);
  const [seen, setSeen] = useState(() => new Set(keys));
  const [sags, setSags] = useState<Record<string, number>>({});
  const fresh = keys.filter((k) => !seen.has(k));
  if (fresh.length || keys.length !== seen.size) {
    // A cable plugged in since the last render starts tight; one pulled out forgets its sag.
    setSeen(new Set(keys));
    const next: Record<string, number> = {};
    for (const k of keys) next[k] = fresh.includes(k) ? (prefersReducedMotion() ? 1 : 0.15) : (sags[k] ?? 1);
    setSags(next);
  }
  const phys = useRef(new Map<string, { x: number; v: number }>());
  const latestSags = useRef(sags);
  useEffect(() => {
    latestSags.current = sags;
  });
  const raf = useRef(0);
  const swinging = Object.values(sags).some((x) => x !== 1);
  useEffect(() => {
    if (!swinging || raf.current) return;
    let last = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(64, now - last) / 1000 : 1 / 60;
      last = now;
      let moving = false;
      const next: Record<string, number> = {};
      for (const [k, shown] of Object.entries(latestSags.current)) {
        const old = phys.current.get(k);
        // A settled entry with a fresh, tight cable on the same key is a re-plugged cable: start it from the top.
        const p = !old || (old.v === 0 && old.x === 1 && shown !== 1) ? { x: shown, v: 0 } : old;
        for (let t = dt; t > 1e-6; t -= 1 / 240) {
          const h = Math.min(t, 1 / 240);
          p.v += (SAG_SPRING.k * (1 - p.x) - SAG_SPRING.c * p.v) * h;
          p.x += p.v * h;
        }
        if (Math.abs(1 - p.x) < 0.002 && Math.abs(p.v) < 0.01) {
          p.x = 1;
          p.v = 0;
        } else moving = true;
        phys.current.set(k, p);
        next[k] = p.x;
      }
      for (const k of [...phys.current.keys()]) if (!(k in next)) phys.current.delete(k);
      latestSags.current = next;
      setSags(next);
      raf.current = moving ? requestAnimationFrame(frame) : 0;
    };
    raf.current = requestAnimationFrame(frame);
  }, [swinging]);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  /* ── Changes ── */
  const commit = (next: PatchRoute[]) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  // A message equal to the last one still has to be read (the same refusal twice): a trailing no-break space makes
  // the live region's text change.
  const say = (text: string) => setSaid((last) => (last === text ? `${text}\u00a0` : text));
  const tell = (text: string) => {
    setRefusal("");
    say(text);
  };

  const connect = (route: PatchRoute) => {
    setArmed(null);
    setHand(null);
    if (routes.some((r) => same(r, route))) {
      commit(routes.filter((r) => !same(r, route)));
      tell(`Unpatched ${labelOf("source", route[0])} from ${labelOf("destination", route[1])}.`);
      return;
    }
    const verdict = canPatch?.(route[0], route[1]) ?? true;
    if (verdict !== true) {
      const why = typeof verdict === "string" ? verdict : `${labelOf("source", route[0])} cannot go to ${labelOf("destination", route[1])}.`;
      setRefusal(why);
      say(why);
      return;
    }
    commit([...routes, route]);
    tell(`Patched ${labelOf("source", route[0])} to ${labelOf("destination", route[1])}.`);
  };

  const press = (side: Side, v: string) => {
    if (disabled) return;
    if (!armed || armed.side === side) {
      if (armed?.value === v) {
        setArmed(null);
        setHand(null);
        tell("Cable put back.");
        return;
      }
      setArmed({ side, value: v });
      tell(`Picked up a cable at ${labelOf(side, v)}. Now choose one of the ${rowName(side === "source" ? "destination" : "source")}.`);
      return;
    }
    connect(side === "destination" ? [armed.value, v] : [v, armed.value]);
  };

  const pull = (side: Side, v: string) => {
    if (disabled) return;
    const at = side === "source" ? 0 : 1;
    const pulled = routes.filter((r) => r[at] === v);
    if (!pulled.length) return;
    commit(routes.filter((r) => r[at] !== v));
    tell(`Unpatched ${labelOf(side, v)}: ${pulled.length} cable${pulled.length === 1 ? "" : "s"}.`);
  };

  const unpatch = (route: PatchRoute) => {
    if (disabled) return;
    // The button goes with its row: hand focus to the next route's button, the previous one, or the list.
    const i = routes.findIndex((r) => same(r, route));
    const next = routes[i + 1] ?? routes[i - 1];
    const target = next ? unpatchButtons.current.get(routeKey(next)) : list.current;
    target?.focus({ preventScroll: true });
    commit(routes.filter((r) => !same(r, route)));
    tell(`Unpatched ${labelOf("source", route[0])} from ${labelOf("destination", route[1])}.`);
  };

  const cancel = () => {
    if (!armed) return;
    setArmed(null);
    setHand(null);
    tell("Cable put back.");
  };

  /* ── Keyboard: one Tab stop per row ── */
  const focusJack = (side: Side, i: number) => {
    const row = rows[side];
    const to = Math.max(0, Math.min(row.length - 1, i));
    setActive((a) => ({ ...a, [side]: to }));
    jacks.current.get(keyOf(side, row[to]?.value))?.focus();
  };
  const onJackKey = (e: KeyboardEvent<HTMLButtonElement>, side: Side, i: number) => {
    const other: Side = side === "source" ? "destination" : "source";
    const k = e.key;
    if (k === "ArrowRight") focusJack(side, i + 1);
    else if (k === "ArrowLeft") focusJack(side, i - 1);
    else if (k === "Home") focusJack(side, 0);
    else if (k === "End") focusJack(side, rows[side].length - 1);
    else if (k === "ArrowDown" || k === "ArrowUp") {
      if ((k === "ArrowDown") !== (side === "source")) return;
      // The jack in the other row nearest to this one's position.
      const ratio = rows[side].length > 1 ? i / (rows[side].length - 1) : 0.5;
      focusJack(other, Math.round(ratio * (rows[other].length - 1)));
    } else if (k === "Delete" || k === "Backspace") pull(side, rows[side][i].value);
    // Escape is handled once, by the root, wherever focus is inside the bay.
    else return;
    e.preventDefault();
  };

  /* ── Pointer: drag from jack to jack, and the cable in hand follows the pointer ── */
  const jackAt = (x: number, y: number): null | { side: Side; value: string } => {
    for (const [k, el] of jacks.current) {
      const r = el.getBoundingClientRect();
      if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) {
        const i = k.indexOf(":");
        return { side: k.slice(0, i) as Side, value: k.slice(i + 1) };
      }
    }
    return null;
  };
  const local = (x: number, y: number): Point | null => {
    const box = panel.current?.getBoundingClientRect();
    return box ? { x: x - box.left, y: y - box.top } : null;
  };
  const onJackPointerDown = (e: PointerEvent<HTMLButtonElement>, side: Side, v: string) => {
    if (disabled || e.button !== 0) return;
    // A new gesture: the click swallowed after the last drag may never have arrived (it ended off the jacks).
    swallowClick.current = false;
    drag.current = { id: e.pointerId, side, value: v, x: e.clientX, y: e.clientY, moved: false };
  };
  const onPanelPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d && d.id === e.pointerId) {
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) {
        d.moved = true;
        swallowClick.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic pointers cannot be captured.
        }
        if (armed?.side !== d.side || armed.value !== d.value) setArmed({ side: d.side, value: d.value });
      }
      if (d.moved) setHand(local(e.clientX, e.clientY));
      return;
    }
    if (armed && e.pointerType === "mouse") setHand(local(e.clientX, e.clientY));
  };
  const onPanelPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    const over = jackAt(e.clientX, e.clientY);
    if (over && over.side !== d.side) connect(d.side === "source" ? [d.value, over.value] : [over.value, d.value]);
    else {
      // Dropped on nothing: the cable stays in hand, as if the jack had been pressed.
      setHand(null);
      tell(`Picked up a cable at ${labelOf(d.side, d.value)}. Now choose one of the ${rowName(d.side === "source" ? "destination" : "source")}.`);
    }
  };

  /* ── Drawing ── */
  const colourOf = (source: string) => CABLES[Math.max(0, sources.findIndex((s) => s.value === source)) % CABLES.length];

  const renderRow = (side: Side) => {
    const row = rows[side];
    const focusIndex = Math.min(active[side], Math.max(0, row.length - 1));
    return (
      <div role="group" aria-label={side === "source" ? sourcesLabel : destinationsLabel} className={cn("flex flex-col gap-2", side === "destination" && "flex-col-reverse")}>
        <span aria-hidden className="text-[10px] font-semibold tracking-[0.14em] text-[oklch(0.82_0.01_90)] uppercase">
          {side === "source" ? sourcesLabel : destinationsLabel}
        </span>
        <div className="flex justify-around gap-1.5">
          {row.map((j, i) => {
            const at = side === "source" ? 0 : 1;
            const mine = routes.filter((r) => r[at] === j.value);
            const others = mine.map((r) => (side === "source" ? labelOf("destination", r[1]) : labelOf("source", r[0])));
            const isArmed = armed?.side === side && armed.value === j.value;
            const descId = `${descBase}-${side}-${i}`;
            return (
              <span key={j.value} className={cn("flex max-w-[4.75rem] min-w-0 flex-1 flex-col items-center gap-1.5", side === "destination" && "flex-col-reverse")}>
                <span aria-hidden className="flex h-7 w-full items-center justify-center overflow-hidden rounded-[3px] bg-[oklch(0.95_0.012_90)] px-0.5 text-center text-[10px] leading-[1.15] font-semibold text-[oklch(0.25_0.01_260)] shadow-[inset_0_-1px_0_rgb(0_0_0/0.12)] [overflow-wrap:anywhere]">
                  <span className="line-clamp-2">{j.label.replace(/([._/])/g, "$1\u200b")}</span>
                </span>
                <button
                  ref={(el) => {
                    const k = keyOf(side, j.value);
                    if (el) jacks.current.set(k, el);
                    else jacks.current.delete(k);
                  }}
                  type="button"
                  aria-pressed={isArmed}
                  aria-describedby={descId}
                  aria-disabled={disabled || undefined}
                  tabIndex={i === focusIndex ? 0 : -1}
                  data-su-patch-jack={side}
                  onFocus={() => setActive((a) => (a[side] === i ? a : { ...a, [side]: i }))}
                  onKeyDown={(e) => onJackKey(e, side, i)}
                  onPointerDown={(e) => onJackPointerDown(e, side, j.value)}
                  onClick={(e) => {
                    // Swallow only the pointer click that ends a drag; a key press (detail 0) always counts.
                    if (swallowClick.current && e.detail !== 0) {
                      swallowClick.current = false;
                      return;
                    }
                    press(side, j.value);
                  }}
                  className={cn(
                    "group/jack grid size-10 place-items-center rounded-full [touch-action:none]",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[oklch(0.85_0.14_85)] focus-visible:outline-solid",
                    disabled ? "cursor-not-allowed" : "cursor-pointer",
                  )}
                >
                  <span className="sr-only">{j.label}</span>
                  <span
                    ref={(el) => {
                      const k = keyOf(side, j.value);
                      if (el) sockets.current.set(k, el);
                      else sockets.current.delete(k);
                    }}
                    aria-hidden
                    className={cn(
                      "grid size-8 place-items-center rounded-full bg-[oklch(0.78_0.01_260)] bg-[linear-gradient(to_bottom,rgb(255_255_255/0.6),transparent_50%,rgb(0_0_0/0.25))] transition-[transform,box-shadow] duration-(--su-dur-fast) group-active/jack:scale-95 motion-reduce:transition-none",
                      isArmed ? "shadow-[0_0_0_2px_oklch(0.17_0.008_260),0_0_0_4px_oklch(0.85_0.14_85),0_0_12px_3px_oklch(0.85_0.14_85/0.7)]" : "shadow-[0_0_0_2px_oklch(0.17_0.008_260),0_2px_3px_rgb(0_0_0/0.45)]",
                    )}
                  >
                    <span className="size-3 rounded-full bg-[oklch(0.1_0.005_260)] shadow-[inset_0_1px_2px_rgb(0_0_0/0.9)]" />
                  </span>
                </button>
                <span id={descId} hidden>
                  {others.length ? `${side === "source" ? "Patched to" : "Patched from"} ${listOf(others)}.` : "Not patched."}
                  {isArmed ? " Cable in hand." : ""}
                </span>
              </span>
            );
          })}
        </div>
      </div>
    );
  };

  const armedPoint = armed ? points[keyOf(armed.side, armed.value)] : undefined;

  return (
    <div role="group" aria-label={label} data-su-patch-bay="" className={cn("flex w-full flex-col gap-4", disabled && "opacity-60", className)} style={style} onKeyDown={(e) => e.key === "Escape" && armed && cancel()}>
      <div
        ref={panel}
        onPointerMove={onPanelPointerMove}
        onPointerUp={onPanelPointerUp}
        onPointerCancel={() => {
          drag.current = null;
          setHand(null);
        }}
        onLostPointerCapture={(e) => {
          // Capture taken away mid-drag (a dialog, the browser): the cable stays in hand, as when dropped on nothing.
          if (e.target !== e.currentTarget || !drag.current?.moved) return;
          drag.current = null;
          setHand(null);
        }}
        onPointerLeave={(e) => e.pointerType === "mouse" && !drag.current && setHand(null)}
        className="relative flex w-full flex-col gap-[4.5rem] rounded-xl p-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.12),inset_0_-1px_0_rgb(0_0_0/0.4),0_12px_28px_-16px_rgb(0_0_0/0.7)]"
        style={{ background: `linear-gradient(to bottom, color-mix(in oklab, ${PANEL} 88%, white), ${PANEL} 30%, oklch(0.21 0.008 260))` }}
      >
        {/* Rack screws in the corners. */}
        {["top-2 left-2", "top-2 right-2", "bottom-2 left-2", "bottom-2 right-2"].map((p) => (
          <span key={p} aria-hidden className={cn("absolute size-2 rounded-full bg-[oklch(0.6_0.01_260)] shadow-[inset_0_-1px_1px_rgb(0_0_0/0.5)]", p)} />
        ))}
        {renderRow("source")}
        {renderRow("destination")}
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
          {routes.map((r) => {
            const a = points[keyOf("source", r[0])];
            const b = points[keyOf("destination", r[1])];
            if (!a || !b) return null;
            const d = cablePath(a, b, sags[routeKey(r)] ?? 1);
            const colour = colourOf(r[0]);
            return (
              <g key={routeKey(r)}>
                <path d={d} fill="none" stroke="rgb(0 0 0 / 0.45)" strokeWidth="4" strokeLinecap="round" transform="translate(0 3)" style={{ filter: "blur(1.5px)" }} />
                <path d={d} fill="none" stroke={colour} strokeWidth="4" strokeLinecap="round" />
                <path d={d} fill="none" stroke="rgb(255 255 255 / 0.28)" strokeWidth="1" strokeLinecap="round" transform="translate(-0.8 -0.8)" />
                {[a, b].map((p, k) => (
                  <circle key={k} cx={p.x} cy={p.y} r="7" fill={colour} stroke="rgb(0 0 0 / 0.5)" strokeWidth="1.5" />
                ))}
              </g>
            );
          })}
          {armed && armedPoint && (
            <g>
              {(() => {
                // The cable in hand: to the pointer when there is one, else a short loop hanging from the jack.
                const end = hand ?? { x: armedPoint.x + 10, y: armedPoint.y + (armed.side === "source" ? 36 : -36) };
                const colour = armed.side === "source" ? colourOf(armed.value) : "oklch(0.85 0.14 85)";
                const d = `M ${armedPoint.x} ${armedPoint.y} C ${armedPoint.x} ${armedPoint.y + (end.y - armedPoint.y) * 0.9 + 24}, ${end.x} ${end.y + 10}, ${end.x} ${end.y}`;
                return (
                  <>
                    <path d={d} fill="none" stroke={colour} strokeWidth="4" strokeLinecap="round" opacity="0.9" />
                    <circle cx={end.x} cy={end.y} r="6" fill={colour} stroke="rgb(0 0 0 / 0.5)" strokeWidth="1.5" />
                  </>
                );
              })()}
            </g>
          )}
        </svg>
      </div>

      {refusal && (
        <p className="text-[13px] text-amber-700 dark:text-amber-400" aria-hidden>
          {refusal}
        </p>
      )}

      {showRoutes && (
        <ul ref={list} tabIndex={-1} aria-label="Routes" className="flex flex-col divide-y divide-border rounded-lg border border-border text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {routes.length === 0 && <li className="px-3 py-2.5 text-muted-foreground">No cables. Press a jack, then a jack in the other row.</li>}
          {routes.map((r) => {
            const from = labelOf("source", r[0]);
            const to = labelOf("destination", r[1]);
            return (
              <li key={routeKey(r)} className="flex items-center justify-between gap-3 py-1 ps-3 pe-1">
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden className="h-1 w-4 shrink-0 rounded-full" style={{ background: colourOf(r[0]) }} />
                  <span className="min-w-0">
                    {from} <span aria-hidden>→</span>
                    <span className="sr-only">to</span> {to}
                  </span>
                </span>
                <button
                  ref={(el) => {
                    if (el) unpatchButtons.current.set(routeKey(r), el);
                    else unpatchButtons.current.delete(routeKey(r));
                  }}
                  type="button"
                  aria-label={`Unpatch ${from} from ${to}`}
                  aria-disabled={disabled || undefined}
                  onClick={() => unpatch(r)}
                  className={cn("grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
                >
                  <X aria-hidden className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
