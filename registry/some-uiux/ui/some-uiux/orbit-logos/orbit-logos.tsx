"use client";
/** @registry name="orbit-logos" type="ui" title="Orbit Logos" description="An integrations showcase: the marks of the apps you connect to circle your product on two counter-turning rings. The rings slow to a stop while the pointer or focus is inside; choosing a mark turns its ring until the mark faces the detail panel, draws a line from your hub, and opens its details with Connect, a Docs link and arrows to the neighbours. Group filters dim the rest, and the whole orbit works from the keyboard." */

/*
 * Orbit Logos. Two rings of chips around a hub. Each ring is one angle with a velocity; a single rAF loop writes the
 * chips' translations and the connector line, and React renders only on choices (open, filter, connect). The loop
 * sleeps when both rings rest, off screen and in hidden tabs.
 *
 * Free running, a ring's velocity eases toward its cruise speed (the inner ring turns the other way). Resting (pointer
 * or focus inside, paused, a card open) it eases to zero; with the panel open, the chosen mark's ring springs the short
 * way round until the mark faces the panel (3 o'clock beside it, 6 o'clock above it), and if the mark sits on the
 * outer ring the inner ring steps half a slot aside so the connector runs clear.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Circle, ExternalLink, X } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";

export interface OrbitApp {
  /** Stable id; defaults to the name. */
  id?: string;
  name: string;
  /** A path (the d attribute) drawn on a 24-unit square and filled with tint, or any node. */
  mark: string | ReactNode;
  /** Colour of a path mark. Without it the mark uses currentColor. */
  tint?: string;
  /** Builds the group filters. */
  group?: string;
  /** One line on what the connection does. */
  summary?: string;
  /** Starting connection status. */
  connected?: boolean;
  /** Adds a Docs link to the panel. */
  docsHref?: string;
}

export interface OrbitLogosLabels {
  all?: string;
  connect?: string;
  connecting?: string;
  disconnect?: string;
  disconnecting?: string;
  retry?: string;
  docs?: string;
  previous?: string;
  next?: string;
  close?: string;
  connected?: string;
  notConnected?: string;
  failed?: string;
  hint?: string;
  filters?: string;
  count?: (total: number, connected: number) => string;
}

export interface OrbitLogosProps {
  apps: OrbitApp[];
  /** What sits in the middle, usually your own logo. */
  hub?: ReactNode;
  /** Controlled open app (id or name); null closes the panel. */
  value?: string | null;
  /** App open on first render when uncontrolled. */
  defaultValue?: string | null;
  /** Fires on open, on each step to another app, and with null on close. */
  onValueChange?: (id: string | null, app: OrbitApp | null) => void;
  /** Connect action. Give back a promise and the button stays busy until it resolves; if it rejects, Try again appears. */
  onConnect?: (app: OrbitApp) => void | Promise<unknown>;
  /** Disconnect action, same contract. Without it a connected app shows its status only. */
  onDisconnect?: (app: OrbitApp) => void | Promise<unknown>;
  /** Seconds per turn of the outer ring; the inner ring turns the other way a third faster. 0 holds still. Default 80. */
  period?: number;
  /** Stops the rings, for a site-wide motion switch. */
  paused?: boolean;
  /** Heading of the panel and the accessible name of the orbit. Default "Connections". */
  title?: string;
  labels?: OrbitLogosLabels;
  className?: string;
  style?: CSSProperties;
}

type Link = "on" | "off" | "connecting" | "disconnecting" | "failed";

/** A link being cut still counts as connected until it is. */
const isOn = (l: Link | null) => l === "on" || l === "disconnecting";
const PARK_SPRING: SpringConfig = { stiffness: 150, damping: 19, rest: 0.0008 };
const TAU = Math.PI * 2;
const idOf = (a: OrbitApp) => a.id ?? a.name;
const DEFAULT_COUNT = (total: number, on: number) => `${total} ${total === 1 ? "app" : "apps"} · ${on} connected`;

function Mark({ app, className }: { app: OrbitApp; className?: string }) {
  if (typeof app.mark !== "string") return <span className={cn("grid place-items-center [&>svg]:size-full", className)}>{app.mark}</span>;
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} style={{ color: app.tint }}>
      <path d={app.mark} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** Where app i of n sits: ring 0 (inner) takes about two fifths once there are more than six, the rest ring 1. */
function placeOf(i: number, n: number) {
  const inner = n > 6 ? Math.round(n * 0.4) : 0;
  const ring = i < inner ? 0 : 1;
  return { ring, slot: ring === 0 ? i : i - inner, k: ring === 0 ? inner : n - inner, r: inner === 0 ? 0.4 : ring === 0 ? 0.255 : 0.42, inner };
}

/** The nearest angle to `from` that equals `to` modulo `step`. */
const nearest = (from: number, to: number, step: number) => to + step * Math.round((from - to) / step);

export function OrbitLogos({ apps, hub, value: valueProp, defaultValue = null, onValueChange, onConnect, onDisconnect, period = 80, paused = false, title = "Connections", labels, className, style }: OrbitLogosProps) {
  const L = {
    all: "Everything",
    connect: "Connect",
    connecting: "Connecting…",
    disconnect: "Disconnect",
    disconnecting: "Disconnecting…",
    retry: "Try again",
    docs: "Docs",
    previous: "Previous app",
    next: "Next app",
    close: "Close details",
    connected: "Connected",
    notConnected: "Not connected",
    failed: "That did not go through.",
    hint: "Select a mark on the rings to see what it does. In the orbit, arrow keys move between marks and Enter opens one.",
    filters: "Filter by group",
    ...labels,
  };
  const countText = labels?.count ?? DEFAULT_COUNT;
  const controlled = valueProp !== undefined;
  const [own, setOwn] = useState<string | null>(defaultValue);
  const rawValue = controlled ? valueProp : own;
  const openApp = rawValue == null ? null : (apps.find((a) => idOf(a) === rawValue || a.name === rawValue) ?? null);
  const openId = openApp ? idOf(openApp) : null;
  const [group, setGroup] = useState<string | null>(null);
  const [links, setLinks] = useState<Record<string, Link>>(() => Object.fromEntries(apps.map((a) => [idOf(a), a.connected ? "on" : "off"])));
  const [focusId, setFocusId] = useState<string | null>(null);
  const [travel, setTravel] = useState<1 | -1>(1);
  const [status, setStatus] = useState("");
  const [wide, setWide] = useState(false);
  const [stage, setStage] = useState(0);
  const titleId = useId();

  const groups = useMemo(() => Array.from(new Set(apps.map((a) => a.group).filter((g): g is string => !!g))), [apps]);
  const visible = apps.filter((a) => !group || a.group === group);
  const linkOf = (a: OrbitApp): Link => links[idOf(a)] ?? (a.connected ? "on" : "off");
  const onCount = apps.filter((a) => isOn(linkOf(a))).length;
  // The roving stop: the open app, the last focused one, else the first that is shown.
  const rover = [openId, focusId].find((id) => id && visible.some((a) => idOf(a) === id)) ?? (visible[0] ? idOf(visible[0]) : null);

  const innerCount = placeOf(0, apps.length).inner;

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGLineElement>(null);
  const chips = useRef(new Map<string, HTMLButtonElement>());
  const slots = useRef(new Map<string, HTMLLIElement>());
  const cardRef = useRef<HTMLDivElement>(null);
  const cardFocus = useRef<string | null>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const rings = useRef([
    { a: 0.35, v: 0 },
    { a: 0, v: 0 },
  ]);
  const raf = useRef(0);
  const last = useRef(0);
  const inside = useRef({ pointer: false, focus: false });
  const onScreen = useRef(true);
  const live = useRef({ openIndex: -1, wide: false, period, paused, stage: 0 });
  const cb = useRef({ onValueChange, onConnect, onDisconnect });
  useLayoutEffect(() => {
    live.current = { openIndex: openApp ? apps.indexOf(openApp) : -1, wide, period, paused, stage };
    cb.current = { onValueChange, onConnect, onDisconnect };
  });

  const chipSize = stage && stage < 340 ? 40 : 48;

  /** Writes every chip and the connector from the ring angles. */
  const paint = useCallback(() => {
    const { stage: s, openIndex } = live.current;
    if (!s) return;
    let open: { x: number; y: number } | null = null;
    apps.forEach((a, i) => {
      const el = slots.current.get(idOf(a));
      const { ring, slot, k, r } = placeOf(i, apps.length);
      const ang = rings.current[ring]!.a + (TAU * slot) / k - Math.PI / 2;
      const x = Math.cos(ang) * r * s;
      const y = Math.sin(ang) * r * s;
      if (i === openIndex) open = { x, y };
      if (el) el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    });
    const line = lineRef.current;
    if (line) {
      const o = open as { x: number; y: number } | null;
      if (o) {
        const d = Math.hypot(o.x, o.y) || 1;
        const hubR = s * 0.115;
        const chipR = (s < 340 ? 40 : 48) / 2 + 4;
        line.setAttribute("x1", String(s / 2 + (o.x / d) * hubR));
        line.setAttribute("y1", String(s / 2 + (o.y / d) * hubR));
        line.setAttribute("x2", String(s / 2 + (o.x / d) * Math.max(hubR, d - chipR)));
        line.setAttribute("y2", String(s / 2 + (o.y / d) * Math.max(hubR, d - chipR)));
      }
    }
  }, [apps]);

  // The loop schedules itself through a ref, so the frame callback always runs the latest tick.
  const frame = useRef<FrameRequestCallback>(() => {});
  const loop = useCallback((now: number) => frame.current(now), []);
  const tick = useCallback(
    (now: number) => {
      raf.current = 0;
      const dt = Math.min(64, now - (last.current || now));
      last.current = now;
      const { openIndex, wide: w, period: per, paused: still } = live.current;
      const reduced = prefersReducedMotion();
      const n = apps.length;
      const inner = placeOf(0, n).inner;
      const resting = still || reduced || per <= 0 || inside.current.pointer || inside.current.focus || openIndex >= 0;
      const park = w ? 0 : Math.PI / 2;
      let moving = false;
      rings.current.forEach((ring, ri) => {
        const k = ri === 0 ? inner : n - inner;
        if (!k) return;
        const cruise = per > 0 ? ((ri === 0 ? -1 : 1) * TAU) / (per * (ri === 0 ? 0.75 : 1)) / 1000 : 0; // rad per ms
        let target: number | null = null;
        if (openIndex >= 0) {
          const openRing = openIndex < inner ? 0 : 1;
          const slot = openRing === 0 ? openIndex : openIndex - inner;
          if (openRing === ri) target = nearest(ring.a, park + Math.PI / 2 - (TAU * slot) / k, TAU);
          else if (ri === 0) target = nearest(ring.a, park + Math.PI / 2 - Math.PI / k, TAU / k);
        }
        if (target !== null) {
          if (reduced) {
            ring.a = target;
            ring.v = 0;
          } else {
            const s = stepSpring({ x: ring.a, v: ring.v * 1000 }, target, dt, PARK_SPRING);
            ring.a = s.x;
            ring.v = s.v / 1000;
            if (Math.abs(ring.a - target) < 0.0008 && Math.abs(ring.v) < 0.00002) {
              ring.a = target;
              ring.v = 0;
            } else moving = true;
          }
          return;
        }
        const goal = resting ? 0 : cruise;
        // Ease toward cruise in about 0.6s, to rest in about 0.3s.
        ring.v += (goal - ring.v) * (1 - Math.exp(-dt / (resting ? 140 : 280)));
        if (Math.abs(ring.v - goal) < 1e-6) ring.v = goal;
        ring.a += ring.v * dt;
        if (ring.v !== 0 || goal !== 0) moving = true;
      });
      paint();
      if (moving && onScreen.current) raf.current = requestAnimationFrame(loop);
      else last.current = 0;
    },
    [apps, paint, loop],
  );

  useLayoutEffect(() => {
    frame.current = tick;
  }, [tick]);

  const kick = useCallback(() => {
    if (!raf.current && onScreen.current && typeof requestAnimationFrame !== "undefined") raf.current = requestAnimationFrame(loop);
  }, [loop]);

  // Stage size and layout width; the observers also wake the loop.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const st = stageRef.current;
    if (!root || !st) return;
    const measure = () => {
      setStage(st.clientWidth);
      setWide(root.clientWidth >= 640);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(st);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    paint();
    kick();
  }, [stage, wide, openId, period, paused, paint, kick]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([e]) => {
            onScreen.current = !!e?.isIntersecting && document.visibilityState === "visible";
            if (onScreen.current) kick();
          })
        : null;
    io?.observe(root);
    const onVis = () => {
      onScreen.current = document.visibilityState === "visible";
      if (onScreen.current) kick();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [kick]);

  // The panel closed or changed while focus was in it (a host change, a filter): hand focus to the app's mark.
  useEffect(() => {
    const had = cardFocus.current;
    if (!had || had === openId) return;
    cardFocus.current = null;
    if (typeof document !== "undefined" && (document.activeElement === document.body || !document.activeElement)) (chips.current.get(had) ?? chips.current.get(rover ?? ""))?.focus();
  }, [openId, rover]);

  const choose = (app: OrbitApp | null, announce = true, dir: 1 | -1 = 1) => {
    const id = app ? idOf(app) : null;
    setTravel(dir);
    if (!controlled) setOwn(id);
    if (app) setFocusId(id);
    cb.current.onValueChange?.(id, app);
    if (announce) setStatus(app ? `${app.name}: ${app.summary ?? (isOn(linkOf(app)) ? L.connected : L.notConnected)}` : "");
  };

  const focusChip = (id: string | null) => {
    if (!id) return;
    requestAnimationFrame(() => chips.current.get(id)?.focus());
  };

  const close = (refocus: boolean) => {
    const id = openId;
    choose(null, false);
    if (refocus) focusChip(id);
  };

  const step = (from: OrbitApp, by: number) => {
    if (!visible.length) return null;
    const i = visible.findIndex((a) => idOf(a) === idOf(from));
    return visible[(Math.max(0, i) + by + visible.length) % visible.length]!;
  };

  const onChipKey = (app: OrbitApp) => (e: KeyboardEvent<HTMLButtonElement>) => {
    let to: OrbitApp | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") to = step(app, 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = step(app, -1);
    else if (e.key === "Home") to = visible[0] ?? null;
    else if (e.key === "End") to = visible[visible.length - 1] ?? null;
    if (!to) return;
    e.preventDefault();
    setFocusId(idOf(to));
    chips.current.get(idOf(to))?.focus();
    // With the panel open, it follows the focus.
    if (openId) choose(to, true, e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "Home" ? -1 : 1);
  };

  const pickGroup = (g: string | null) => {
    setGroup(g);
    const shown = apps.filter((a) => !g || a.group === g);
    if (openApp && g && openApp.group !== g) choose(null, false);
    setStatus(`${g ?? L.all}: ${shown.length} ${shown.length === 1 ? "app" : "apps"}`);
  };

  const runLink = async (app: OrbitApp, want: boolean) => {
    const id = idOf(app);
    const now = links[id];
    if (now === "connecting" || now === "disconnecting") return;
    // Connected with no way back: the button goes, so focus moves to the card.
    const refocus = want && !cb.current.onDisconnect && typeof document !== "undefined" && document.activeElement === actionRef.current;
    const settle = (next: Link, message: string) => {
      setLinks((l) => ({ ...l, [id]: next }));
      setStatus(message);
      // Only if focus is still on the button or was lost with it: a user who moved on keeps their focus.
      if (refocus && next === "on")
        requestAnimationFrame(() => {
          const active = document.activeElement;
          if (live.current.openIndex !== apps.indexOf(app)) return;
          if (!active || active === document.body || active === actionRef.current) cardRef.current?.focus();
        });
    };
    const done = `${app.name}: ${want ? L.connected : L.notConnected}`;
    const result = (want ? cb.current.onConnect : cb.current.onDisconnect)?.(app);
    if (!result || typeof (result as Promise<unknown>).then !== "function") return settle(want ? "on" : "off", done);
    setLinks((l) => ({ ...l, [id]: want ? "connecting" : "disconnecting" }));
    try {
      await result;
      settle(want ? "on" : "off", done);
    } catch {
      settle(want ? "failed" : "on", `${app.name}: ${L.failed}`);
    }
  };

  const onRootKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && openId) {
      e.preventDefault();
      close(true);
    }
  };

  const center = stage / 2;
  const link = openApp ? linkOf(openApp) : null;
  const docs = openApp?.docsHref ? safeHref(openApp.docsHref) : null;
  const busy = link === "connecting" || link === "disconnecting";
  const on = isOn(link);

  return (
    <div
      ref={rootRef}
      data-slot="orbit-logos"
      onKeyDown={onRootKey}
      onFocusCapture={() => {
        inside.current.focus = true;
        kick();
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          inside.current.focus = false;
          kick();
        }
      }}
      className={cn("grid w-full min-w-0 items-center gap-6", wide ? "grid-cols-[minmax(0,1fr)_minmax(0,280px)]" : "grid-cols-1", className)}
      style={style}
    >
      <div
        ref={stageRef}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          inside.current.pointer = true;
          kick();
        }}
        onPointerLeave={() => {
          inside.current.pointer = false;
          kick();
        }}
        className="relative mx-auto aspect-square w-full max-w-[420px] touch-pan-y"
      >
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${stage || 1} ${stage || 1}`}>
          {stage ? (innerCount ? [0, innerCount] : [0]).map((i) => <circle key={i} cx={center} cy={center} r={placeOf(i, apps.length).r * stage} className="fill-none stroke-border" strokeWidth="1" />) : null}
          <line
            ref={lineRef}
            pathLength={1}
            strokeDasharray="1"
            className={cn("stroke-primary transition-[stroke-dashoffset,opacity] duration-500 ease-out motion-reduce:transition-none", openApp ? "[stroke-dashoffset:0]" : "opacity-0 [stroke-dashoffset:1]")}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute top-1/2 left-1/2 grid aspect-square w-[23%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-card shadow-[0_1px_2px_color-mix(in_oklab,var(--color-foreground)_10%,transparent),0_10px_30px_-12px_color-mix(in_oklab,var(--color-foreground)_30%,transparent)] ring-1 ring-border">
          {hub ?? (
            <svg viewBox="0 0 24 24" aria-hidden className="size-[42%] text-primary">
              <circle cx="12" cy="12" r="4.5" fill="currentColor" />
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.4" />
            </svg>
          )}
        </div>
        <ul aria-label={title} className="absolute inset-0">
          {apps.map((app, i) => {
            const id = idOf(app);
            const shown = !group || app.group === group;
            const isOpen = id === openId;
            const on = isOn(linkOf(app));
            const name = [app.name, app.group, on ? L.connected.toLowerCase() : null].filter(Boolean).join(", ");
            return (
              <li
                key={id}
                ref={(el) => {
                  if (el) slots.current.set(id, el);
                  else slots.current.delete(id);
                }}
                className="absolute top-1/2 left-1/2"
                style={{ width: chipSize, height: chipSize, transform: "translate(-50%, -50%)" }}
              >
                <button
                  ref={(el) => {
                    if (el) chips.current.set(id, el);
                    else chips.current.delete(id);
                  }}
                  type="button"
                  aria-label={name}
                  aria-pressed={isOpen}
                  aria-hidden={!shown || undefined}
                  inert={!shown}
                  tabIndex={shown && id === rover ? 0 : -1}
                  data-su-ring={placeOf(i, apps.length).ring}
                  onFocus={() => setFocusId(id)}
                  onKeyDown={onChipKey(app)}
                  onClick={() => (isOpen ? close(false) : choose(app))}
                  className={cn("group relative block size-full rounded-full outline-none", focusRing)}
                >
                  <span
                    className={cn(
                      "grid size-full place-items-center rounded-full bg-card text-foreground shadow-[0_1px_2px_color-mix(in_oklab,var(--color-foreground)_10%,transparent),0_6px_16px_-8px_color-mix(in_oklab,var(--color-foreground)_35%,transparent)] ring-1 ring-border transition-[opacity,scale,box-shadow] duration-300 ease-[cubic-bezier(.3,1.4,.5,1)] motion-reduce:transition-none",
                      !shown && "scale-[.8] opacity-25",
                      isOpen && "scale-[1.12] ring-2 ring-primary",
                      shown && !isOpen && "group-hover:scale-[1.07]",
                    )}
                  >
                    <Mark app={app} className="size-[46%]" />
                  </span>
                  {on ? <span aria-hidden className="absolute top-0 right-0 size-2.5 rounded-full bg-emerald-600 ring-2 ring-card dark:bg-emerald-400" /> : null}
                  <span aria-hidden className="pointer-events-none absolute top-full left-1/2 z-10 mt-1.5 -translate-x-1/2 rounded-md bg-foreground px-1.5 py-0.5 text-[11px] whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:hidden">
                    {app.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <h3 id={titleId} className="text-base font-semibold tracking-tight">
            {title}
          </h3>
          <p className="text-sm text-muted-foreground tabular-nums">{countText(apps.length, onCount)}</p>
        </div>
        {groups.length > 1 ? (
          <div role="group" aria-label={L.filters} className="flex flex-wrap gap-1.5">
            {[null, ...groups].map((g) => (
              <button
                key={g ?? "*"}
                type="button"
                aria-pressed={group === g}
                onClick={() => pickGroup(g)}
                className={cn("h-7 shrink-0 rounded-full border px-3 text-[12.5px] transition-colors pointer-coarse:h-9", group === g ? "border-transparent bg-foreground text-background" : "border-border bg-card text-muted-foreground hover:text-foreground", focusRing)}
              >
                {g ?? L.all}
              </button>
            ))}
          </div>
        ) : null}
        {openApp ? (
          <div
            ref={cardRef}
            tabIndex={-1}
            aria-label={openApp.name}
            role="group"
            onFocus={() => (cardFocus.current = openId)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) cardFocus.current = null;
            }}
            className="relative flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm outline-none"
          >
            {/* Only the content swaps (sliding in from the side it came from); the buttons stay put and keep focus. */}
            <div key={openId} className="flex flex-col gap-3 [animation:su-orbit-logos-in_260ms_cubic-bezier(.2,.8,.2,1)_both] motion-reduce:animate-none" style={{ "--su-orbit-from": `${travel * 10}px` } as CSSProperties}>
              <div className="flex items-start gap-3 pr-8">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted/60 ring-1 ring-border">
                  <Mark app={openApp} className="size-5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-semibold">{openApp.name}</span>
                  {openApp.group ? <span className="text-xs text-muted-foreground">{openApp.group}</span> : null}
                </div>
              </div>
              {openApp.summary ? <p className="text-sm text-pretty text-muted-foreground">{openApp.summary}</p> : null}
              <p className={cn("flex items-center gap-1.5 text-[13px]", on ? "text-emerald-700 dark:text-emerald-400" : link === "failed" ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                {on ? <Check aria-hidden className="size-3.5" /> : link === "failed" ? <AlertTriangle aria-hidden className="size-3.5" /> : <Circle aria-hidden className="size-3" />}
                {on ? L.connected : link === "failed" ? L.failed : L.notConnected}
              </p>
            </div>
            <Button variant="ghost" size="sm" icon={<X />} aria-label={L.close} onClick={() => close(true)} className="absolute top-3 right-3" />
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              {!on || onDisconnect ? (
                <Button
                  ref={actionRef}
                  size="sm"
                  variant={on ? "secondary" : "primary"}
                  loading={busy}
                  onClick={() => runLink(openApp, !on)}
                >
                  {link === "connecting" ? L.connecting : link === "disconnecting" ? L.disconnecting : on ? L.disconnect : link === "failed" ? L.retry : L.connect}
                </Button>
              ) : null}
              {docs ? (
                <a href={docs} target="_blank" rel="noreferrer" className={buttonClass("ghost", "sm", false, focusRing)}>
                  {L.docs}
                  <ExternalLink aria-hidden className="size-3.5" />
                </a>
              ) : null}
              {visible.length > 1 ? (
                <span className="ml-auto flex gap-1">
                  <Button variant="ghost" size="sm" icon={<ChevronLeft />} aria-label={L.previous} onClick={() => choose(step(openApp, -1), true, -1)} />
                  <Button variant="ghost" size="sm" icon={<ChevronRight />} aria-label={L.next} onClick={() => choose(step(openApp, 1), true, 1)} />
                </span>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="text-sm text-pretty text-muted-foreground">{L.hint}</p>
        )}
      </section>
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}

export default OrbitLogos;
