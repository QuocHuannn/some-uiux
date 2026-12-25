"use client";

/**
 * ControlCenter: quick settings for a meeting room. Toggle tiles (hold the room, lights, microphone), two of which
 * open into a detail sheet that grows out of the tile itself; a dial that sets the hold length by turning (one turn
 * is an hour, so it keeps counting past twelve o'clock); and two level meters that move with the hand relative to the
 * grab point and stretch with resistance past their ends. Clocks are read after mount and in handlers only.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { EASE, MOTION, isSettled, rubberBand, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion-utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";

export type ControlCenterScene = "bright" | "talk" | "dim";

export interface ControlCenterZone {
  id: string;
  label: string;
  defaultOn?: boolean;
}

export interface ControlCenterState {
  /** The room is held until this time (ISO string), or null when free. */
  heldUntil: string | null;
  /** The dial's length in minutes, used by the next hold. */
  holdMinutes: number;
  lights: boolean;
  scene: ControlCenterScene;
  zones: Record<string, boolean>;
  micMuted: boolean;
  /** 0 to 100. */
  speaker: number;
  /** 0 (open) to 100 (closed). */
  blinds: number;
}

export interface ControlCenterProps {
  /** Lighting zones switched in the lights sheet. Default sampleZones, while no nextBooking is given either. */
  zones?: ControlCenterZone[];
  /** The next booking, to warn when a hold runs into it. Default: none. */
  nextBooking?: { title: string; at: Date } | null;
  /** Default 30 (10 to 180, in 5 minute steps). */
  defaultHoldMinutes?: number;
  /** Default 45. */
  defaultSpeaker?: number;
  /** Default 20. */
  defaultBlinds?: number;
  /** Formats clock times. Default: short time in the browser's locale. */
  formatTime?: (date: Date) => string;
  /** Every change, including each step of a meter drag. Sheet edits apply on their button. */
  onStateChange?: (state: ControlCenterState) => void;
  /** Accessible name of the panel. Default "Room controls". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export const sampleZones: ControlCenterZone[] = [
  { id: "wall", label: "Whiteboard wall", defaultOn: true },
  { id: "table", label: "Table", defaultOn: true },
  { id: "window", label: "Window side" },
];

const MIN_HOLD = 10;
const MAX_HOLD = 180;
const SNAP: SpringConfig = { stiffness: 320, damping: 26, rest: 0.05 };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The wall clock, for handlers and effects only (never during render). */
const wallClock = () => Date.now();
const defaultTime = (d: Date) => d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

/* ── Icons ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

const ICON: Record<string, string> = {
  hold: "M5 2.5h6M5 13.5h6M5.5 2.5c0 3 5 3 5 5.5s-5 2.5-5 5.5M10.5 2.5c0 3-5 3-5 5.5s5 2.5 5 5.5",
  lights: "M6 12.5h4M6.5 14.5h3M8 1.5a4.5 4.5 0 0 0-2.6 8.2c.4.3.6.8.6 1.3v.5h4V11c0-.5.2-1 .6-1.3A4.5 4.5 0 0 0 8 1.5Z",
  mic: "M8 1.5a2.5 2.5 0 0 0-2.5 2.5v3.5a2.5 2.5 0 0 0 5 0V4A2.5 2.5 0 0 0 8 1.5ZM3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5",
  micOff: "M10.5 7V4a2.5 2.5 0 0 0-4.9-.7M5.5 6.5v1a2.5 2.5 0 0 0 4 2M3.5 7.5a4.5 4.5 0 0 0 7.4 3.4M12.4 8.5c.1-.3.1-.7.1-1M8 12v2.5M2 2l12 12",
  speaker: "M2.5 6h2.5l3.5-3v10L5 10H2.5ZM11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9",
  blinds: "M2.5 2.5h11M3.5 2.5v8h9v-8M3.5 5h9M3.5 7.5h9M8 10.5v3",
  chevron: "M6 3.5 10.5 8 6 12.5",
  close: "M4 4l8 8M12 4l-8 8",
};
function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-4", className)} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICON[name]} />
    </svg>
  );
}

/* ── Meter ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

interface MeterProps {
  label: string;
  icon: string;
  value: number;
  step: number;
  /** Page Up / Page Down. */
  bigStep: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}

/** A level bar: drag moves it from where it was grabbed (1:1), a tap jumps to the spot, past the ends it stretches. */
function Meter({ label, icon, value, step, bigStep, format, onChange }: MeterProps) {
  const track = useRef<HTMLDivElement>(null);
  const stretch = useRef<HTMLDivElement>(null);
  const grab = useRef<{ id: number; x0: number; v0: number; moved: boolean } | null>(null);
  const [held, setHeld] = useState(false);
  const labelId = useId();
  const set = (v: number) => {
    const next = clamp(Math.round(v / step) * step, 0, 100);
    if (next !== value) onChange(next);
  };
  const lean = (px: number) => {
    const el = stretch.current;
    const w = track.current?.offsetWidth || 1;
    if (!el) return;
    el.style.transformOrigin = px < 0 ? "right center" : "left center";
    el.style.transform = px === 0 ? "" : `scaleX(${(1 + Math.abs(px) / w).toFixed(4)})`;
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    grab.current = { id: e.pointerId, x0: e.clientX, v0: value, moved: false };
    track.current?.setPointerCapture(e.pointerId);
    setHeld(true);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    const w = track.current?.offsetWidth || 1;
    const dx = e.clientX - g.x0;
    if (!g.moved && Math.abs(dx) < 3) return;
    g.moved = true;
    const raw = g.v0 + (dx / w) * 100;
    const over = raw < 0 ? raw : raw > 100 ? raw - 100 : 0;
    lean(Math.sign(over) * rubberBand((Math.abs(over) / 100) * w, 14));
    set(clamp(raw, 0, 100));
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    grab.current = null;
    setHeld(false);
    lean(0);
    if (!g || g.moved || e.type === "pointercancel") return;
    const r = track.current?.getBoundingClientRect();
    if (r) set(((e.clientX - r.left) / (r.width || 1)) * 100);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const big = bigStep;
    const map: Record<string, number> = { ArrowRight: value + step, ArrowUp: value + step, ArrowLeft: value - step, ArrowDown: value - step, PageUp: value + big, PageDown: value - big, Home: 0, End: 100 };
    if (!(e.key in map)) return;
    e.preventDefault();
    set(map[e.key]!);
  };
  return (
    <div className="flex flex-col gap-2 px-1">
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span id={labelId} className="flex items-center gap-2 font-medium">
          <Icon name={icon} className="text-muted-foreground" />
          {label}
        </span>
        <span className="text-muted-foreground tabular-nums">{format(value)}</span>
      </div>
      <div
        ref={track}
        role="slider"
        tabIndex={0}
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={format(value)}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
        data-held={held || undefined}
        className={cn("group relative h-9 cursor-grab touch-pan-y rounded-xl select-none data-[held]:cursor-grabbing", focusRing)}
      >
        <div
          ref={stretch}
          className="absolute inset-0 overflow-hidden rounded-[inherit] bg-muted transition-transform duration-(--su-dur-glide) ease-(--su-ease-pop) group-data-[held]:scale-y-[1.12] group-data-[held]:transition-none"
        >
          <div className="absolute inset-0 origin-left bg-foreground/85 transition-transform duration-150 ease-out group-data-[held]:duration-0" style={{ transform: `scaleX(${value / 100})` }} />
        </div>
      </div>
    </div>
  );
}

/* ── Dial ──────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** Turns to set minutes: one full turn is 60, so a hold past the hour keeps going round. Snaps to 5 on release. */
function Dial({ minutes, onChange, until }: { minutes: number; onChange: (m: number) => void; until: string }) {
  const [shown, setShown] = useState(minutes);
  const live = useRef({ x: minutes, v: 0, raw: minutes });
  const ring = useRef<SVGSVGElement>(null);
  const grab = useRef<{ id: number; angle: number } | null>(null);
  const raf = useRef(0);
  const reduced = useReducedMotion();
  const R = 64;
  const C = 2 * Math.PI * R;

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  // Follow outside changes (keys, reset) when not being turned.
  useEffect(() => {
    if (grab.current || raf.current) return;
    live.current = { x: minutes, v: 0, raw: minutes };
    setShown(minutes);
  }, [minutes]);

  const settleTo = useCallback(
    (to: number) => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      if (reduced) {
        live.current = { x: to, v: 0, raw: to };
        setShown(to);
        return;
      }
      let last = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(64, now - last);
        last = now;
        const s = stepSpring(live.current, to, dt, SNAP);
        live.current = { ...live.current, x: s.x, v: s.v };
        if (isSettled(s, to, SNAP)) {
          live.current = { x: to, v: 0, raw: to };
          setShown(to);
          raf.current = 0;
          return;
        }
        setShown(s.x);
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [reduced],
  );

  const angleOf = (e: PointerEvent<SVGSVGElement>) => {
    const r = ring.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    grab.current = { id: e.pointerId, angle: angleOf(e) };
    live.current.raw = live.current.x;
    ring.current?.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    const a = angleOf(e);
    let d = a - g.angle;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    g.angle = a;
    const raw = live.current.raw + (d / 360) * 60;
    live.current.raw = raw;
    const over = raw < MIN_HOLD ? raw - MIN_HOLD : raw > MAX_HOLD ? raw - MAX_HOLD : 0;
    const x = clamp(raw, MIN_HOLD, MAX_HOLD) + Math.sign(over) * rubberBand(Math.abs(over), 4);
    live.current.x = x;
    setShown(x);
    const snapped = clamp(Math.round(x / 5) * 5, MIN_HOLD, MAX_HOLD);
    if (snapped !== minutes) onChange(snapped);
  };
  const onUp = (e: PointerEvent<SVGSVGElement>) => {
    if (!grab.current || grab.current.id !== e.pointerId) return;
    grab.current = null;
    const snapped = clamp(Math.round(live.current.x / 5) * 5, MIN_HOLD, MAX_HOLD);
    onChange(snapped);
    settleTo(snapped);
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const map: Record<string, number> = { ArrowRight: minutes + 5, ArrowUp: minutes + 5, ArrowLeft: minutes - 5, ArrowDown: minutes - 5, PageUp: minutes + 30, PageDown: minutes - 30, Home: MIN_HOLD, End: MAX_HOLD };
    if (!(e.key in map)) return;
    e.preventDefault();
    const to = clamp(map[e.key]!, MIN_HOLD, MAX_HOLD);
    onChange(to);
    settleTo(to);
  };

  const turns = shown / 60;
  const knob = (turns % 1) * 360 - 90;
  const kx = 80 + R * Math.cos((knob * Math.PI) / 180);
  const ky = 80 + R * Math.sin((knob * Math.PI) / 180);
  const shownMin = Math.round(shown);
  return (
    <div className="relative mx-auto size-40">
      <svg
        ref={ring}
        viewBox="0 0 160 160"
        role="slider"
        tabIndex={0}
        aria-label="Hold length"
        aria-valuemin={MIN_HOLD}
        aria-valuemax={MAX_HOLD}
        aria-valuenow={minutes}
        aria-valuetext={`${minutes} minutes, until ${until}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
        className={cn("size-full cursor-grab touch-none rounded-full select-none active:cursor-grabbing", focusRing)}
      >
        <circle cx="80" cy="80" r={R} fill="none" stroke="var(--border)" strokeWidth="12" />
        {/* The first hour, then the second drawn over it a little darker. */}
        <circle cx="80" cy="80" r={R} fill="none" stroke="color-mix(in oklab, var(--primary) 55%, transparent)" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${C * Math.min(1, turns)} ${C}`} transform="rotate(-90 80 80)" />
        {turns > 1 && <circle cx="80" cy="80" r={R} fill="none" stroke="var(--primary)" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${C * Math.min(1, turns - 1)} ${C}`} transform="rotate(-90 80 80)" />}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          return <line key={i} x1={80 + 47 * Math.sin(a)} y1={80 - 47 * Math.cos(a)} x2={80 + (i % 3 === 0 ? 41 : 44) * Math.sin(a)} y2={80 - (i % 3 === 0 ? 41 : 44) * Math.cos(a)} stroke="var(--muted-foreground)" strokeOpacity="0.5" strokeWidth="1.2" />;
        })}
        <circle cx={kx} cy={ky} r="9" fill="var(--background)" stroke="var(--primary)" strokeWidth="2.5" />
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-content-center text-center">
        <span className="text-[30px] leading-none font-semibold tracking-tight tabular-nums">{shownMin}</span>
        <span className="mt-1 text-[11px] text-muted-foreground">min</span>
      </div>
    </div>
  );
}

/* ── Panel ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

type Sheet = "hold" | "lights";

export function ControlCenter(props: ControlCenterProps) {
  // The sample zones show when neither zones nor a booking is given.
  const data = orSample(props, { zones: sampleZones, nextBooking: undefined });
  return <ControlCenterView key={data === props ? "data" : "sample"} data={data} />;
}

function ControlCenterView({ data }: { data: ControlCenterProps }) {
  const {
    zones = NONE,
    nextBooking = null,
    defaultHoldMinutes = 30,
    defaultSpeaker = 45,
    defaultBlinds = 20,
    formatTime = defaultTime,
    onStateChange,
    label = "Room controls",
    className,
    style,
  } = data;
  const uid = useId();
  const reduced = useReducedMotion();
  const panel = useRef<HTMLElement>(null);
  const sheetEl = useRef<HTMLDivElement>(null);
  const tileEls = useRef<Partial<Record<Sheet, HTMLElement | null>>>({});
  const chevrons = useRef<Partial<Record<Sheet, HTMLButtonElement | null>>>({});
  const [state, setState] = useState<ControlCenterState>(() => ({
    heldUntil: null,
    holdMinutes: clamp(Math.round(defaultHoldMinutes / 5) * 5, MIN_HOLD, MAX_HOLD),
    lights: zones.some((z) => z.defaultOn),
    scene: "bright",
    zones: Object.fromEntries(zones.map((z) => [z.id, !!z.defaultOn])),
    micMuted: false,
    speaker: clamp(defaultSpeaker, 0, 100),
    blinds: clamp(defaultBlinds, 0, 100),
  }));
  // Zones can come after mount: each starts as its default says when it first shows up. Only the first ones turn the
  // lights on; a zone added later never does.
  const fresh = zones.filter((z) => !(z.id in state.zones));
  if (fresh.length) setState({ ...state, lights: state.lights || (!Object.keys(state.zones).length && fresh.some((z) => z.defaultOn)), zones: { ...state.zones, ...Object.fromEntries(fresh.map((z) => [z.id, !!z.defaultOn])) } });
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [settled, setSettled] = useState(false);
  const [draft, setDraft] = useState(state.holdMinutes);
  const [now, setNow] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");
  const closing = useRef(false);

  const stateRef = useRef(state);
  const report = useRef(onStateChange);
  useLayoutEffect(() => {
    report.current = onStateChange;
  });
  // The clock: read after mount and every 15 s, so "until" times stay true and a hold that ran out frees the room.
  useEffect(() => {
    const tick = () => {
      const t = Date.now();
      setNow(t);
      const s = stateRef.current;
      if (s.heldUntil && Date.parse(s.heldUntil) <= t) {
        const next = { ...s, heldUntil: null };
        stateRef.current = next;
        setState(next);
        report.current?.(next);
      }
    };
    // The clock starts after mount so server and client render alike.
    tick();
    const t = window.setInterval(tick, 15_000);
    return () => window.clearInterval(t);
  }, []);
  const heldUntil = state.heldUntil;

  const change = (patch: Partial<ControlCenterState>) => {
    const next = { ...stateRef.current, ...patch };
    stateRef.current = next;
    setState(next);
    onStateChange?.(next);
  };
  useLayoutEffect(() => {
    stateRef.current = state;
  });

  const at = (m: number) => formatTime(new Date((now ?? 0) + m * 60_000));
  const startHold = (m: number) => {
    const until = new Date(wallClock() + m * 60_000);
    change({ heldUntil: until.toISOString(), holdMinutes: m });
    setAnnounce(`Room held until ${formatTime(until)}.`);
  };
  const endHold = () => {
    change({ heldUntil: null });
    setAnnounce("Room is free.");
  };

  // Sheet: grows out of its tile (transform only), the grid behind goes inert, focus moves in and stays in.
  const morph = (from: HTMLElement | null | undefined, to: HTMLElement, reverse: boolean) => {
    const p = panel.current;
    if (!from || !p || reduced || typeof to.animate !== "function") {
      return to.animate?.([{ opacity: reverse ? 1 : 0 }, { opacity: reverse ? 0 : 1 }], { duration: reduced ? 120 : MOTION.base, easing: "ease-out", fill: "forwards" });
    }
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const tile = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;
    const frames = [{ transform: tile, opacity: 0.6 }, { transform: "none", opacity: 1 }];
    return to.animate(reverse ? [...frames].reverse() : frames, { duration: reverse ? MOTION.slow : MOTION.glide, easing: reverse ? EASE.out : EASE.glide, fill: "forwards" });
  };
  const returnTo = useRef<Sheet | null>(null);
  const refocus = useRef(false);
  useLayoutEffect(() => {
    if (!settled || !refocus.current) return;
    refocus.current = false;
    sheetEl.current?.querySelector<HTMLElement>("[role=radio][tabindex='0']")?.focus({ preventScroll: true });
  }, [settled]);
  useLayoutEffect(() => {
    if (!sheet && returnTo.current) {
      chevrons.current[returnTo.current]?.focus({ preventScroll: true });
      returnTo.current = null;
    }
    if (!sheet || !sheetEl.current) return;
    const el = sheetEl.current;
    const focusFirst = () => el.querySelector<HTMLElement>("[role=slider], [role=radio][tabindex='0']")?.focus({ preventScroll: true });
    focusFirst();
    const anim = morph(tileEls.current[sheet], el, false);
    // Controls that measure themselves (the scene picker's thumb) are mounted again once the sheet is full size.
    const ready = () => {
      if (sheetEl.current !== el) return;
      // The remount drops focus from a scene radio: put it back on the selected one.
      refocus.current = el.contains(document.activeElement) && document.activeElement?.getAttribute("role") === "radio";
      setSettled(true);
    };
    if (anim) anim.finished.then(ready, () => {});
    else ready();
    // Runs once per opened sheet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet]);

  const openSheet = (s: Sheet) => {
    if (closing.current) return;
    if (s === "hold") setDraft(stateRef.current.holdMinutes);
    setSettled(false);
    setSheet(s);
  };
  const closeSheet = useCallback(() => {
    const s = sheet;
    if (!s || closing.current) return;
    closing.current = true;
    const done = () => {
      closing.current = false;
      // The sheet unmounts: focus goes back to the chevron that opened it, once the grid is live again.
      returnTo.current = s;
      setSheet(null);
    };
    const anim = sheetEl.current ? morph(tileEls.current[s], sheetEl.current, true) : undefined;
    if (anim) anim.finished.then(done, done);
    else done();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet, reduced]);

  const trap = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeSheet();
      return;
    }
    if (e.key !== "Tab" || !sheetEl.current) return;
    const items = [...sheetEl.current.querySelectorAll<HTMLElement>("button:not([disabled]):not([tabindex='-1']), [tabindex='0'], input:not([disabled])")];
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const zonesOn = zones.filter((z) => state.zones[z.id]).length;
  const setLights = (on: boolean) => {
    const z = Object.fromEntries(zones.map((x) => [x.id, on ? (zonesOn ? !!state.zones[x.id] : true) : !!state.zones[x.id]]));
    change({ lights: on, zones: z });
  };
  const setZone = (id: string, on: boolean) => {
    const z = { ...state.zones, [id]: on };
    change({ zones: z, lights: Object.values(z).some(Boolean) });
  };

  const overrun = nextBooking && now != null ? Math.round((now + draft * 60_000 - nextBooking.at.getTime()) / 60_000) : 0;
  const tileBase = "relative flex min-h-[92px] flex-col justify-between rounded-[20px] p-3.5 text-left transition-colors duration-200";
  const on = "bg-foreground text-background";
  const off = "bg-muted text-foreground hover:bg-muted/80";
  const titleId = `${uid}-sheet-title`;

  return (
    <section
      ref={panel}
      data-slot="control-center"
      aria-label={label}
      className={cn("relative isolate w-[min(100%,22.5rem)] rounded-[30px] border bg-card p-2.5 text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05),0_24px_48px_-28px_rgb(0_0_0/0.35)]", className)}
      style={style}
    >
      <div inert={sheet != null} className="grid grid-cols-2 gap-2.5">
        {/* Microphone */}
        <div className={cn(tileBase, state.micMuted ? on : off)}>
          <button type="button" aria-pressed={state.micMuted} onClick={() => change({ micMuted: !state.micMuted })} className={cn("flex h-full flex-col justify-between gap-3 rounded-[14px] text-left after:absolute after:inset-0 after:rounded-[20px]", focusRing)}>
            <span className={cn("grid size-9 place-items-center rounded-full", state.micMuted ? "bg-background/15" : "bg-background")}>
              <Icon name={state.micMuted ? "micOff" : "mic"} />
            </span>
            <span>
              <span className="block text-[14px] font-medium">Mute room mic</span>
              <span className={cn("block text-[12.5px]", state.micMuted ? "text-background/75" : "text-muted-foreground")}>{state.micMuted ? "Muted" : "Live"}</span>
            </span>
          </button>
        </div>
        {/* Lights */}
        <div ref={(el) => void (tileEls.current.lights = el)} className={cn(tileBase, state.lights ? on : off)}>
          <button type="button" aria-pressed={state.lights} onClick={() => setLights(!state.lights)} className={cn("flex h-full flex-col justify-between gap-3 rounded-[14px] text-left after:absolute after:inset-0 after:rounded-[20px]", focusRing)}>
            <span className={cn("grid size-9 place-items-center rounded-full", state.lights ? "bg-background/15" : "bg-background")}>
              <Icon name="lights" />
            </span>
            <span>
              <span className="block text-[14px] font-medium">Lights</span>
              <span className={cn("block text-[12.5px]", state.lights ? "text-background/75" : "text-muted-foreground")}>{state.lights ? (zones.length ? `${zonesOn} ${zonesOn === 1 ? "zone" : "zones"} lit` : "On") : "Dark"}</span>
            </span>
          </button>
          <button
            ref={(el) => void (chevrons.current.lights = el)}
            type="button"
            aria-haspopup="dialog"
            aria-label={zones.length ? "Lighting zones and scene" : "Lighting scene"}
            onClick={() => openSheet("lights")}
            className={cn("absolute top-2.5 right-2.5 z-10 grid size-8 place-items-center rounded-full transition-colors", state.lights ? "hover:bg-background/15" : "hover:bg-background", focusRing)}
          >
            <Icon name="chevron" />
          </button>
        </div>
        <div className="col-span-2 flex flex-col gap-3.5 px-1.5 pt-2 pb-1.5">
          <Meter label="Blinds" icon="blinds" value={state.blinds} step={5} bigStep={25} format={(v) => (v === 0 ? "Open" : v === 100 ? "Closed" : `${v}% down`)} onChange={(v) => change({ blinds: v })} />
          <Meter label="Speaker" icon="speaker" value={state.speaker} step={1} bigStep={10} format={(v) => (v === 0 ? "Silent" : `${v}%`)} onChange={(v) => change({ speaker: v })} />
        </div>
        {/* Hold the room: wide tile. */}
        <div ref={(el) => void (tileEls.current.hold = el)} className={cn(tileBase, "col-span-2 min-h-[72px] flex-row items-center gap-3", heldUntil ? on : off)}>
          <button
            type="button"
            aria-pressed={!!heldUntil}
            onClick={() => (heldUntil ? endHold() : startHold(state.holdMinutes))}
            className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-[14px] text-left after:absolute after:inset-0 after:rounded-[20px]", focusRing)}
          >
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", heldUntil ? "bg-background/15" : "bg-background")}>
              <Icon name="hold" />
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-medium">Hold room</span>
              <span className={cn("block truncate text-[12.5px]", heldUntil ? "text-background/75" : "text-muted-foreground")}>{heldUntil ? `Held until ${formatTime(new Date(heldUntil))}` : `Free · tap for ${state.holdMinutes} min`}</span>
            </span>
          </button>
          <button
            ref={(el) => void (chevrons.current.hold = el)}
            type="button"
            aria-haspopup="dialog"
            aria-label="Hold length"
            onClick={() => openSheet("hold")}
            className={cn("relative z-10 grid size-9 shrink-0 place-items-center rounded-full transition-colors", heldUntil ? "hover:bg-background/15" : "hover:bg-background", focusRing)}
          >
            <Icon name="chevron" />
          </button>
        </div>
      </div>

      {sheet && (
        <>
          <div aria-hidden="true" onClick={closeSheet} className="absolute inset-0 z-10 rounded-[inherit] bg-card/50" />
          <div
            ref={sheetEl}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            onKeyDown={trap}
            className="absolute inset-2.5 z-20 flex origin-top-left flex-col overflow-hidden rounded-[22px] bg-muted p-4 outline-none"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 id={titleId} className="text-[15px] font-semibold tracking-tight">
                {sheet === "hold" ? "Hold the room" : "Lights"}
              </h3>
              <button type="button" aria-label="Close" onClick={closeSheet} className={cn("grid size-8 place-items-center rounded-full bg-background transition-colors hover:bg-background/70", focusRing)}>
                <Icon name="close" className="size-3.5" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col [animation:su-control-center-in_260ms_var(--su-ease-out,ease-out)_120ms_both]">
              {sheet === "hold" ? (
                <div className="flex flex-1 flex-col justify-between gap-3 pt-3">
                  <Dial minutes={draft} onChange={setDraft} until={now == null ? "" : at(draft)} />
                  <p className="min-h-[2.5em] text-center text-[12.5px] text-muted-foreground">
                    {now == null ? "" : `Until ${at(draft)}.`}{" "}
                    {nextBooking && overrun > 0 ? <span className="text-amber-700 dark:text-amber-400">Runs {overrun} min into {nextBooking.title}.</span> : nextBooking && now != null ? `${nextBooking.title} starts at ${formatTime(nextBooking.at)}.` : null}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="secondary"
                      disabled={!heldUntil}
                      onClick={() => {
                        // This button turns disabled at once: the sheet holds focus while it shrinks, then the chevron takes it.
                        sheetEl.current?.focus({ preventScroll: true });
                        endHold();
                        closeSheet();
                      }}
                    >
                      End hold
                    </Button>
                    <Button
                      onClick={() => {
                        startHold(draft);
                        closeSheet();
                      }}
                    >
                      {heldUntil ? "Update hold" : `Hold ${draft} min`}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-1 flex-col gap-4 pt-4">
                  <div className="flex justify-center">
                    {/* The picker's own fill matches the sheet, so it sits on a background chip. */}
                    <div className="rounded-[12px] bg-background p-0.5">
                      <SegmentedControl
                        key={settled ? "settled" : "opening"}
                        aria-label="Scene"
                        value={state.scene}
                        onValueChange={(v) => change({ scene: v as ControlCenterScene, lights: true, zones: zonesOn ? state.zones : Object.fromEntries(zones.map((z) => [z.id, true])) })}
                        options={[
                          { value: "bright", label: "Bright" },
                          { value: "talk", label: "Talk" },
                          { value: "dim", label: "Dim" },
                        ]}
                      />
                    </div>
                  </div>
                  {zones.length > 0 && <ul className="flex flex-col divide-y rounded-2xl bg-background px-3.5">
                    {zones.map((z) => (
                      <li key={z.id} className="flex h-12 items-center justify-between gap-3">
                        <span className="text-[13.5px]" id={`${uid}-zone-${z.id}`}>
                          {z.label}
                        </span>
                        <Switch checked={!!state.zones[z.id]} onCheckedChange={(c) => setZone(z.id, c)} aria-label={z.label} />
                      </li>
                    ))}
                  </ul>}
                </div>
              )}
            </div>
          </div>
        </>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </section>
  );
}

export default ControlCenter;
