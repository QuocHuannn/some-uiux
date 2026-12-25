"use client";
/**
 * Seat Map: pick exact seats for a performance. The hall is drawn from seat coordinates around a stage (the sample is a
 * circus in the round), coloured by price tier, with taken, reserved-elsewhere and wheelchair places marked by shape as
 * well as colour. A camera zooms and pans on one critically damped spring per axis (buttons, keys, Ctrl or Cmd +
 * wheel, drag, pinch, and a tap on touch screens zooms in before seats can be picked); price chips dim the other tiers
 * and fly the camera to that tier. A summary lists the picks with remove buttons, the fees and a rolling total, and
 * Reserve holds them for a few minutes with a countdown.
 *
 * Camera motion writes one transform per frame straight to the SVG; React re-renders only on picks, focus and holds.
 * The hold request is aborted on unmount and a late answer from an earlier attempt is ignored; the countdown interval
 * runs only during a hold.
 */

import { memo, useCallback, useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { createSpring, MotionStyle, Odometer, RowShell, useMotionList, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SAMPLE_EVENT, SAMPLE_SELECTION, SAMPLE_TIERS, SAMPLE_VENUE, seatNeighbour, type Seat, type SeatEvent, type SeatTier, type SeatVenue } from "./seat-map-data";

export type { Seat, SeatEvent, SeatSection, SeatStatus, SeatTier, SeatVenue } from "./seat-map-data";
export { seatNeighbour } from "./seat-map-data";

export interface SeatMapProps {
  event?: SeatEvent;
  venue?: SeatVenue;
  /** Price tiers in the order the chips show them. */
  tiers?: SeatTier[];
  /** Most seats one order can hold. Default 8. */
  maxSeats?: number;
  /** Booking fee per seat in cents. Without it your own seats have no fee line; the sample charges 375. */
  fee?: number;
  currency?: string;
  /** Fixed by default so the server and the browser print the same text. */
  locale?: string;
  /** Length of a hold in minutes. Default 8. */
  holdMinutes?: number;
  /** Seat ids picked on first render; taken ones and any past maxSeats are skipped. */
  defaultSelected?: string[];
  onSelectionChange?: (seats: Seat[]) => void;
  /** Reserves the picks. Resolve to start the countdown; reject with an Error whose message is a sentence. */
  onHold?: (seats: Seat[], signal: AbortSignal) => Promise<void>;
  /** The hold ran out or was released. */
  onRelease?: (seats: Seat[], reason: "expired" | "released") => void;
  className?: string;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const CAMERA = { stiffness: 220, damping: 30, rest: 0.001 };
const SWAP_GUARD_MS = 500;

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PlusIcon = () => (
  <svg {...S} className="size-4">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const MinusIcon = () => (
  <svg {...S} className="size-4">
    <path d="M3.5 8h9" />
  </svg>
);
const FitIcon = () => (
  <svg {...S} className="size-4">
    <path d="M2.75 6V3.5c0-.41.34-.75.75-.75H6M10 2.75h2.5c.41 0 .75.34.75.75V6M13.25 10v2.5c0 .41-.34.75-.75.75H10M6 13.25H3.5a.75.75 0 0 1-.75-.75V10" />
  </svg>
);
const CloseIcon = () => (
  <svg {...S} className="size-3.5">
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);
const TentIcon = () => (
  <svg {...S} className="size-5">
    <path d="M8 2v2M2.5 13.25 8 4l5.5 9.25ZM6.25 13.25 8 9.5l1.75 3.75" />
  </svg>
);
/** A wheelchair glyph in seat units, centred on 0, 0. */
const WHEEL = "M-0.6 -2.6a0.7 0.7 0 1 0 0.01 0M-0.8 -1.2v2h2.2l0.9 1.8M-1.6 -0.2a2 2 0 1 0 2.6 2.4";

const clockText = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

interface SeatMarkProps {
  seat: Seat;
  color: string;
  picked: boolean;
  dim: boolean;
  tabbable: boolean;
  label: string;
}

/** One seat: a group with the checkbox role. Memoized, so a pick repaints the seats that changed and not the hall. */
const SeatMark = memo(function SeatMark({ seat, color, picked, dim, tabbable, label }: SeatMarkProps) {
  const taken = seat.status !== "available";
  const chair = seat.access === "wheelchair";
  return (
    <g
      data-seat={seat.id}
      role="checkbox"
      aria-checked={picked}
      aria-disabled={taken || undefined}
      aria-label={label}
      tabIndex={tabbable ? 0 : -1}
      transform={`translate(${seat.x} ${seat.y})`}
      className={cn("outline-none transition-opacity duration-200 motion-reduce:transition-none", dim && !picked && "opacity-25", taken ? "cursor-not-allowed" : "cursor-pointer")}
    >
      <circle r="6.5" fill="transparent" />
      {seat.status === "sold" ? (
        <circle r="2.1" className="fill-muted-foreground/40" />
      ) : seat.status === "held" ? (
        <>
          <circle r="3.9" fill="none" className="stroke-muted-foreground" strokeWidth="1.1" />
          <circle r="1.1" className="fill-muted-foreground" />
        </>
      ) : chair ? (
        <g transform={`rotate(${seat.angle})`}>
          <rect x="-4.6" y="-4.6" width="9.2" height="9.2" rx="2" fill={picked ? "var(--foreground)" : color} />
          <path d={WHEEL} fill="none" stroke="var(--background)" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : (
        <circle r={picked ? 5.2 : 4.4} fill={picked ? "var(--foreground)" : color} className="transition-[r] duration-150 motion-reduce:transition-none" />
      )}
      {picked && !chair && <path d="M-2.3 0.1 -0.7 1.7 2.4 -1.6" fill="none" stroke="var(--background)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" className="[animation:su-seat-map-check_200ms_var(--su-ease-out)] motion-reduce:animate-none" />}
    </g>
  );
});

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

const NO_VENUE: SeatVenue = { extent: 100, stage: { path: "", label: "", labelX: 0, labelY: 0 }, sections: [], seats: [] };

export function SeatMap(props: SeatMapProps) {
  // The sample show is on when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { event: SAMPLE_EVENT, venue: SAMPLE_VENUE, tiers: SAMPLE_TIERS, defaultSelected: SAMPLE_SELECTION });
  return <SeatMapView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function SeatMapView({ data, sample }: { data: SeatMapProps; sample: boolean }) {
  const {
    event,
    venue = NO_VENUE,
    tiers = NONE,
    maxSeats = 8,
    fee = !sample ? 0 : 375,
    currency = "EUR",
    locale = "en-IE",
    holdMinutes = 8,
    defaultSelected = NONE,
    onSelectionChange,
    onHold,
    onRelease,
    className,
  } = data;
  const uid = useId();
  const [fmt] = useState(() => new Intl.NumberFormat(locale, { style: "currency", currency }));
  const money = useCallback((cents: number) => fmt.format(cents / 100), [fmt]);
  const tierById = new Map(tiers.map((t) => [t.id, t]));
  const seatById = new Map(venue.seats.map((s) => [s.id, s]));
  const sectionName = (id: string) => venue.sections.find((s) => s.id === id)?.name ?? id;
  const seatTitle = (s: Seat) => `${sectionName(s.section)}, row ${s.row}, seat ${s.number}`;

  const startPicked = () => defaultSelected.filter((id) => seatById.get(id)?.status === "available").slice(0, maxSeats);
  const [picked, setPicked] = useState(startPicked);
  // The seats can come after mount: the default ones are picked when they are there.
  const [seated, setSeated] = useState(venue.seats.length > 0);
  if (!seated && venue.seats.length) {
    setSeated(true);
    setPicked(startPicked());
  }
  const [tierFilter, setTierFilter] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [tabId, setTabId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [notice, setNotice] = useState("");
  const [say, setSay] = useState("");
  const [hold, setHold] = useState<{ state: "idle" } | { state: "pending" } | { state: "held"; left: number } | { state: "error"; message: string }>({ state: "idle" });

  const svg = useRef<SVGSVGElement>(null);
  const cam = useRef<SVGGElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const removeBtns = useRef(new Map<string, HTMLButtonElement>());
  const springs = useRef<{ s: SpringHandle; x: SpringHandle; y: SpringHandle } | null>(null);
  const frame = useRef(0);
  const tipSeat = useRef<Seat | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  // `seat` is read at pointerdown: the plan captures the pointer, so the pointerup target is the svg, not the seat.
  const gesture = useRef<{ moved: boolean; startX: number; startY: number; pinch?: number; seat?: string | null } | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const attempt = useRef(0);
  const ctl = useRef<AbortController | null>(null);
  const swapAt = useRef(-Infinity);
  const pendingFocus = useRef<(() => void) | null>(null);

  const seats = picked.map((id) => seatById.get(id)).filter((s): s is Seat => !!s);
  const held = hold.state === "held";
  const pending = hold.state === "pending";
  const ext = venue.extent;

  useEffect(() => () => {
    // A late answer from an onHold that ignores the signal must not touch an unmounted map.
    attempt.current++;
    ctl.current?.abort();
    clearTimeout(noticeTimer.current);
    cancelAnimationFrame(frame.current);
  }, []);
  useEffect(() => {
    const f = pendingFocus.current;
    pendingFocus.current = null;
    f?.();
  });
  const notified = useRef(picked);
  useEffect(() => {
    if (notified.current === picked) return;
    notified.current = picked;
    onSelectionChange?.(picked.map((id) => seatById.get(id)).filter((s): s is Seat => !!s));
  });

  /* ── Camera ── */
  // Map units per CSS pixel and the letterbox offset of the square view inside the SVG box.
  const metrics = () => {
    const el = svg.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const k = Math.min(r.width, r.height) / (ext * 2);
    return { r, k, ox: (r.width - ext * 2 * k) / 2, oy: (r.height - ext * 2 * k) / 2 };
  };
  const paint = useCallback(() => {
    frame.current = 0;
    const sp = springs.current;
    if (!sp) return;
    cam.current?.setAttribute("transform", `translate(${sp.x.value} ${sp.y.value}) scale(${sp.s.value})`);
    const t = tip.current;
    const seat = tipSeat.current;
    const el = svg.current;
    if (!t || !el) return;
    if (!seat) {
      t.style.opacity = "0";
      return;
    }
    const r = el.getBoundingClientRect();
    const k = Math.min(r.width, r.height) / (ext * 2);
    const ox = (r.width - ext * 2 * k) / 2;
    const oy = (r.height - ext * 2 * k) / 2;
    const px = ox + (seat.x * sp.s.value + sp.x.value + ext) * k;
    const py = oy + (seat.y * sp.s.value + sp.y.value + ext) * k;
    const inside = px > 0 && py > 0 && px < r.width && py < r.height;
    t.style.opacity = inside ? "1" : "0";
    t.style.transform = `translate(${Math.round(Math.min(r.width - 8, Math.max(8, px)))}px, ${Math.round(py - 10)}px) translate(-50%, -100%)`;
  }, [ext]);
  const schedule = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(paint);
  }, [paint]);
  useLayoutEffect(() => {
    springs.current = {
      s: createSpring(1, { config: CAMERA, onUpdate: schedule }),
      x: createSpring(0, { config: { ...CAMERA, rest: 0.05 }, onUpdate: schedule }),
      y: createSpring(0, { config: { ...CAMERA, rest: 0.05 }, onUpdate: schedule }),
    };
    const sp = springs.current;
    return () => {
      sp.s.stop();
      sp.x.stop();
      sp.y.stop();
    };
  }, [schedule]);

  const clampT = (t: number, s: number) => Math.max(-ext * (s - 1), Math.min(ext * (s - 1), t));
  /** Moves the camera to scale `s` and offset (x, y); `instant` follows the hand without a spring. */
  const moveCamera = (s: number, x: number, y: number, instant = false) => {
    const sp = springs.current;
    if (!sp) return;
    const ns = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, s));
    const nx = clampT(x, ns);
    const ny = clampT(y, ns);
    if (instant) {
      sp.s.jump(ns);
      sp.x.jump(nx);
      sp.y.jump(ny);
    } else {
      sp.s.set(ns);
      sp.x.set(nx);
      sp.y.set(ny);
    }
    setZoom(Math.round(ns * 100) / 100);
  };
  /** Zooms by `factor` keeping the map point under (ux, uy) (view units, centre 0) in place. */
  const zoomAround = (factor: number, ux = 0, uy = 0, instant = false) => {
    const sp = springs.current;
    if (!sp) return;
    const s0 = sp.s.target;
    const s1 = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, s0 * factor));
    const r = s1 / s0;
    moveCamera(s1, ux - (ux - sp.x.target) * r, uy - (uy - sp.y.target) * r, instant);
  };
  const fit = () => moveCamera(1, 0, 0);
  const flyTo = (list: Seat[]) => {
    if (!list.length) return fit();
    const xs = list.map((s) => s.x);
    const ys = list.map((s) => s.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const s = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, (ext * 2) / (Math.max(x1 - x0, y1 - y0) + 60)));
    moveCamera(s, -s * ((x0 + x1) / 2), -s * ((y0 + y1) / 2));
  };
  /** Pans only as far as needed to bring a seat into view with a margin. */
  const reveal = (seat: Seat) => {
    const sp = springs.current;
    if (!sp || sp.s.target <= 1.01) return;
    const s = sp.s.target;
    const vx = seat.x * s + sp.x.target;
    const vy = seat.y * s + sp.y.target;
    const m = ext - 40;
    const dx = vx > m ? m - vx : vx < -m ? -m - vx : 0;
    const dy = vy > m ? m - vy : vy < -m ? -m - vy : 0;
    if (dx || dy) moveCamera(s, sp.x.target + dx, sp.y.target + dy);
  };
  const toView = (clientX: number, clientY: number) => {
    const m = metrics();
    if (!m) return { ux: 0, uy: 0, k: 1 };
    return { ux: (clientX - m.r.left - m.ox) / m.k - ext, uy: (clientY - m.r.top - m.oy) / m.k - ext, k: m.k };
  };

  // Ctrl or Cmd + wheel zooms; a plain wheel scrolls the page. Non-passive, so it can keep the page from zooming.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const { ux, uy } = toView(e.clientX, e.clientY);
      zoomAround(Math.exp(-e.deltaY * 0.004), ux, uy, true);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  /* ── Picking ── */
  const flashNotice = (text: string) => {
    setNotice(text);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 2600);
  };
  const toggle = (seat: Seat) => {
    if (held) {
      flashNotice("Release your hold to change seats.");
      setSay("Release your hold to change seats.");
      return;
    }
    // The request covers the seats picked when Reserve was pressed, so the picks stay put until it answers.
    if (pending) {
      flashNotice("Reserving your seats, one moment.");
      setSay("Your seats are being reserved. Wait for the hold before changing them.");
      return;
    }
    if (seat.status !== "available") {
      const why = seat.status === "sold" ? "is taken" : "is being held by another buyer";
      setSay(`${seatTitle(seat)} ${why}.`);
      flashNotice(seat.status === "sold" ? "That seat is taken." : "Someone else is holding that seat.");
      return;
    }
    const tier = tierById.get(seat.tier);
    if (picked.includes(seat.id)) {
      setPicked((p) => p.filter((id) => id !== seat.id));
      setSay(`Removed ${seatTitle(seat)}. ${picked.length - 1} of ${maxSeats} picked.`);
      return;
    }
    if (picked.length >= maxSeats) {
      flashNotice(`Up to ${maxSeats} seats per order.`);
      setSay(`You can pick up to ${maxSeats} seats. Remove one to choose another.`);
      return;
    }
    setPicked((p) => [...p, seat.id]);
    setSay(`Picked ${seatTitle(seat)}, ${tier ? `${tier.name}, ${money(tier.price)}` : ""}. ${picked.length + 1} of ${maxSeats} picked.`);
    if (hold.state === "error") setHold({ state: "idle" });
  };
  const remove = (seat: Seat) => {
    if (pending) return;
    const i = picked.indexOf(seat.id);
    const nextId = picked[i + 1] ?? picked[i - 1];
    setPicked((p) => p.filter((id) => id !== seat.id));
    setSay(`Removed ${seatTitle(seat)}.`);
    // The pressed remove button goes away: the next row's remove button, or the summary heading, takes focus.
    pendingFocus.current = () => (nextId && removeBtns.current.get(nextId) ? removeBtns.current.get(nextId)?.focus() : heading.current?.focus());
  };

  /* ── Pointer ── */
  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { moved: true, startX: 0, startY: 0, pinch: Math.hypot(a!.x - b!.x, a!.y - b!.y) };
    } else gesture.current = { moved: false, startX: e.clientX, startY: e.clientY, seat: (e.target as Element).closest?.("[data-seat]")?.getAttribute("data-seat") };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    const g = gesture.current;
    const sp = springs.current;
    if (!prev || !g || !sp) {
      if (e.pointerType === "mouse") {
        const id = (e.target as Element).closest?.("[data-seat]")?.getAttribute("data-seat");
        const seat = id ? (seatById.get(id) ?? null) : null;
        if (tipSeat.current !== seat) {
          tipSeat.current = seat;
          setTipText(seat);
          schedule();
        }
      }
      return;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.pinch !== undefined && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      const { ux, uy } = toView((a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
      zoomAround(d / g.pinch, ux, uy, true);
      g.pinch = d;
      return;
    }
    if (!g.moved && Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < 5) return;
    g.moved = true;
    if (sp.s.target <= 1.001) return;
    const { k } = toView(e.clientX, e.clientY);
    moveCamera(sp.s.target, sp.x.target + (e.clientX - prev.x) / k, sp.y.target + (e.clientY - prev.y) / k, true);
  };
  const onPointerUp = (e: PointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0) return;
    gesture.current = null;
    if (!g || g.moved || g.pinch !== undefined) return;
    const sp = springs.current;
    // On touch, the whole hall is too small to hit one seat: the first tap zooms in around the finger.
    if (e.pointerType === "touch" && sp && sp.s.target < 2) {
      const { ux, uy } = toView(e.clientX, e.clientY);
      zoomAround(2.6 / sp.s.target, ux, uy);
      return;
    }
    const id = g.seat;
    const seat = id ? seatById.get(id) : undefined;
    if (seat) {
      setTabId(seat.id);
      toggle(seat);
    }
  };

  /* ── Keyboard ── */
  const [tipText, setTipTextState] = useState("");
  const setTipText = (seat: Seat | null) => {
    if (!seat) return setTipTextState("");
    const tier = tierById.get(seat.tier);
    const state = seat.status === "sold" ? "Taken" : seat.status === "held" ? "Held elsewhere" : tier ? money(tier.price) : "";
    setTipTextState(`${seatTitle(seat)}${tier ? ` · ${tier.name}` : ""} · ${state}${seat.access ? " · Wheelchair bay" : ""}`);
  };
  const onMapKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const sp = springs.current;
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomAround(1.5);
      return;
    }
    if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomAround(1 / 1.5);
      return;
    }
    if (e.key === "0") {
      e.preventDefault();
      fit();
      return;
    }
    const id = (e.target as Element).getAttribute?.("data-seat");
    const seat = id ? seatById.get(id) : undefined;
    if (!seat || !sp) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle(seat);
      return;
    }
    const key = e.key === "ArrowLeft" ? "left" : e.key === "ArrowRight" ? "right" : e.key === "ArrowUp" ? "up" : e.key === "ArrowDown" ? "down" : e.key === "Home" ? "home" : e.key === "End" ? "end" : null;
    if (!key) return;
    e.preventDefault();
    const next = seatNeighbour(venue, seat, key);
    if (!next) return;
    setTabId(next.id);
    svg.current?.querySelector<SVGGElement>(`[data-seat="${next.id}"]`)?.focus();
    reveal(next);
  };

  /* ── Hold ── */
  const releasedSeats = useRef<Seat[]>([]);
  // When the hold ends, measured on the clock so a throttled background tab still expires on time.
  const holdEnds = useRef(0);
  // Seconds left at the last tick, so the one-minute warning is spoken once, when the countdown crosses it.
  const lastLeft = useRef(0);
  const expire = useEffectEvent(() => {
    const list = releasedSeats.current;
    const inSummary = document.activeElement?.closest?.(`[data-su-seat-summary="${uid}"]`);
    setHold({ state: "idle" });
    setPicked([]);
    setSay("Your hold ran out and the seats were released.");
    onRelease?.(list, "expired");
    if (inSummary) pendingFocus.current = () => heading.current?.focus();
  });
  useEffect(() => {
    if (hold.state !== "held") return;
    const warnAt = holdEnds.current - performance.now() > 90_000 ? 60 : 15;
    const t = setInterval(() => {
      const left = Math.ceil((holdEnds.current - performance.now()) / 1000);
      if (left > 0) {
        if (lastLeft.current > warnAt && left <= warnAt) setSay(`${warnAt === 60 ? "One minute" : `${warnAt} seconds`} left on your hold.`);
        lastLeft.current = left;
        setHold((h) => (h.state === "held" && h.left !== left ? { state: "held", left } : h));
        return;
      }
      clearInterval(t);
      expire();
    }, 250);
    return () => clearInterval(t);
  }, [hold.state]);

  const pressHold = async (e: MouseEvent<HTMLButtonElement>) => {
    if (e.timeStamp - swapAt.current < SWAP_GUARD_MS) return;
    if (held) {
      swapAt.current = e.timeStamp;
      const list = seats;
      setHold({ state: "idle" });
      setSay("Hold released. Your seats are still picked.");
      onRelease?.(list, "released");
      return;
    }
    if (hold.state === "pending" || seats.length === 0) return;
    const mine = ++attempt.current;
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setHold({ state: "pending" });
    try {
      await (onHold ? onHold(seats, c.signal) : wait(900, c.signal));
    } catch (err) {
      if (mine !== attempt.current) return;
      const message = err instanceof Error && err.message ? err.message : "Those seats couldn't be held. Try again.";
      setHold({ state: "error", message });
      setSay(message);
      return;
    }
    if (mine !== attempt.current) return;
    releasedSeats.current = seats;
    swapAt.current = performance.now();
    holdEnds.current = swapAt.current + holdMinutes * 60_000;
    lastLeft.current = holdMinutes * 60;
    // Remove buttons go away during a hold: one that has focus hands it to the summary heading.
    if (document.activeElement?.closest?.("[data-su-seat-remove]")) pendingFocus.current = () => heading.current?.focus();
    setHold({ state: "held", left: holdMinutes * 60 });
    setSay(`${seats.length} ${seats.length === 1 ? "seat" : "seats"} held for ${holdMinutes} minutes.`);
  };

  /* ── Render ── */
  const rows = useMotionList(seats, (s) => s.id);
  const subtotal = seats.reduce((n, s) => n + (tierById.get(s.tier)?.price ?? 0), 0);
  const fees = seats.length * fee;
  const firstAvailable = venue.seats.find((s) => s.status === "available")?.id ?? venue.seats[0]?.id;
  const tabStop = tabId && seatById.has(tabId) ? tabId : (picked[0] ?? firstAvailable);
  const left = (tierId: string) => venue.seats.filter((s) => s.tier === tierId && s.status === "available" && !picked.includes(s.id)).length;
  const labelOf = (s: Seat) => {
    const t = tierById.get(s.tier);
    const state = s.status === "sold" ? " Taken." : s.status === "held" ? " Held by another buyer." : "";
    return `${seatTitle(s)}. ${t ? `${t.name}, ${money(t.price)}.` : ""}${s.access ? " Wheelchair bay." : ""}${s.note ? ` ${s.note}.` : ""}${state}`;
  };
  const focused = focusId ? seatById.get(focusId) : undefined;

  return (
    <section aria-label={event ? undefined : "Seat map"} aria-labelledby={event && `${uid}-h`} className={cn("@container w-full max-w-[980px] overflow-hidden rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      {event && <div className="flex items-center gap-3 border-b border-border p-4 @md:px-5">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-primary/10 text-primary">
          <TentIcon />
        </span>
        <div className="min-w-0">
          <h2 id={`${uid}-h`} className="text-[15px] leading-5 font-semibold break-words">
            {event.name}
          </h2>
          <p className="text-[12.5px] leading-[18px] text-muted-foreground break-words">
            {event.date} · {event.venue}
          </p>
        </div>
      </div>}

      {venue.seats.length === 0 && <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">No seating plan yet.</p>}
      {venue.seats.length > 0 && <div className="grid @[52rem]:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 @[52rem]:border-r @[52rem]:border-border">
          {tiers.length > 0 && <div role="group" aria-label="Price tiers" className="flex gap-2 overflow-x-auto px-4 py-3 @md:px-5">
            {tiers.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tierFilter === t.id}
                onClick={() => {
                  const next = tierFilter === t.id ? null : t.id;
                  setTierFilter(next);
                  if (next) flyTo(venue.seats.filter((s) => s.tier === next));
                  else fit();
                  setSay(next ? `Showing ${t.name} seats.` : "Showing every tier.");
                }}
                className={cn("inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] shadow-[0_0_0_1px_var(--border)] transition-colors hover:bg-muted pointer-coarse:py-2.5", tierFilter === t.id && "bg-muted shadow-[0_0_0_1.5px_var(--foreground)]", focusRing)}
              >
                <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: t.color }} />
                <span className="font-medium">{t.name}</span>
                <span className="tabular-nums">{money(t.price)}</span>
                <span className="text-muted-foreground tabular-nums">{left(t.id)} free</span>
              </button>
            ))}
          </div>}

          <div className="relative h-[380px] overflow-hidden bg-muted/40 @max-lg:h-[330px]" data-su-seat-map="">
            <svg
              ref={svg}
              viewBox={`${-ext} ${-ext} ${ext * 2} ${ext * 2}`}
              aria-describedby={`${uid}-keys`}
              role="group"
              aria-label="Seating plan"
              className={cn("block size-full select-none", zoom > 1.01 ? "touch-none" : "touch-pan-y")}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={(e) => {
                pointers.current.delete(e.pointerId);
                gesture.current = null;
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse" && !gesture.current) {
                  tipSeat.current = focused ?? null;
                  setTipText(focused ?? null);
                  schedule();
                }
              }}
              onKeyDown={onMapKey}
              onFocus={(e) => {
                const id = (e.target as Element).getAttribute?.("data-seat");
                const seat = id ? seatById.get(id) : undefined;
                if (!seat) return;
                setFocusId(seat.id);
                setTabId(seat.id);
                tipSeat.current = seat;
                setTipText(seat);
                schedule();
              }}
              onBlur={(e) => {
                if (svg.current?.contains(e.relatedTarget as Node)) return;
                setFocusId(null);
                tipSeat.current = null;
                setTipText(null);
                schedule();
              }}
            >
              <g ref={cam}>
                <path d={venue.stage.path} className="fill-card stroke-border" strokeWidth="1.5" />
                <text x={venue.stage.labelX} y={venue.stage.labelY} textAnchor="middle" className="fill-muted-foreground text-[14px] font-medium tracking-wide" aria-hidden="true">
                  {venue.stage.label}
                </text>
                {venue.sections.map((sec) => (
                  <text key={sec.id} x={sec.labelX} y={sec.labelY} transform={sec.labelRotate ? `rotate(${sec.labelRotate} ${sec.labelX} ${sec.labelY})` : undefined} textAnchor="middle" dominantBaseline="middle" aria-hidden="true" className="hidden fill-muted-foreground text-[12px] font-medium tracking-wider uppercase @lg:inline">
                    {sec.name}
                  </text>
                ))}
                {venue.sections.map((sec) => (
                  <g key={sec.id} role="group" aria-label={sec.name}>
                    {venue.seats
                      .filter((s) => s.section === sec.id)
                      .map((s) => (
                        <SeatMark key={s.id} seat={s} color={tierById.get(s.tier)?.color ?? "var(--muted-foreground)"} picked={picked.includes(s.id)} dim={!!tierFilter && s.tier !== tierFilter} tabbable={s.id === tabStop} label={labelOf(s)} />
                      ))}
                  </g>
                ))}
                {focused && <circle cx={focused.x} cy={focused.y} r="8" fill="none" className="stroke-ring" strokeWidth="2" vectorEffect="non-scaling-stroke" aria-hidden="true" />}
              </g>
            </svg>
            <div ref={tip} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-10 max-w-[240px] rounded-[8px] bg-popover px-2.5 py-1.5 text-[12px] leading-4 text-popover-foreground opacity-0 shadow-[0_0_0_1px_var(--border),0_8px_20px_-8px_rgb(0_0_0/0.3)] transition-opacity duration-100">
              {tipText}
            </div>
            {notice && (
              <p className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-foreground px-3 py-1.5 text-[12.5px] whitespace-nowrap text-background shadow-md [animation:su-seat-map-in_180ms_var(--su-ease-out)] motion-reduce:animate-none" aria-hidden="true">
                {notice}
              </p>
            )}
            <div className="absolute right-3 bottom-3 flex flex-col overflow-hidden rounded-[10px] bg-card shadow-[0_0_0_1px_var(--border),0_4px_12px_-6px_rgb(0_0_0/0.2)]">
              <button type="button" aria-label="Zoom in" aria-disabled={zoom >= MAX_ZOOM || undefined} onClick={() => zoomAround(1.5)} className={cn("grid size-9 place-items-center text-foreground hover:bg-muted aria-disabled:text-muted-foreground/50 pointer-coarse:size-11", focusRing, "focus-visible:-outline-offset-2")}>
                <PlusIcon />
              </button>
              <button type="button" aria-label="Zoom out" aria-disabled={zoom <= MIN_ZOOM || undefined} onClick={() => zoomAround(1 / 1.5)} className={cn("grid size-9 place-items-center border-t border-border text-foreground hover:bg-muted aria-disabled:text-muted-foreground/50 pointer-coarse:size-11", focusRing, "focus-visible:-outline-offset-2")}>
                <MinusIcon />
              </button>
              <button type="button" aria-label="Show the whole hall" onClick={fit} className={cn("grid size-9 place-items-center border-t border-border text-foreground hover:bg-muted pointer-coarse:size-11", focusRing, "focus-visible:-outline-offset-2")}>
                <FitIcon />
              </button>
            </div>
            <p id={`${uid}-keys`} className="sr-only">
              Use Left and Right to walk along a row into the neighbouring stand, Up and Down to step a row nearer to or further from the stage. Home and End jump to a row&apos;s first and last seat. Enter or Space picks or drops the seat. Plus and minus zoom; 0 resets the view.
            </p>
          </div>

          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border px-4 py-2.5 text-[12px] text-muted-foreground @md:px-5" aria-label="Key">
            <li className="inline-flex items-center gap-1.5">
              <svg viewBox="-6 -6 12 12" className="size-3.5" aria-hidden="true">
                <circle r="5.2" fill="var(--foreground)" />
                <path d="M-2.3 0.1 -0.7 1.7 2.4 -1.6" fill="none" stroke="var(--background)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Your pick
            </li>
            <li className="inline-flex items-center gap-1.5">
              <svg viewBox="-6 -6 12 12" className="size-3.5" aria-hidden="true">
                <circle r="3.9" fill="none" className="stroke-muted-foreground" strokeWidth="1.1" />
                <circle r="1.1" className="fill-muted-foreground" />
              </svg>
              Held elsewhere
            </li>
            <li className="inline-flex items-center gap-1.5">
              <svg viewBox="-6 -6 12 12" className="size-3.5" aria-hidden="true">
                <circle r="2.1" className="fill-muted-foreground/40" />
              </svg>
              Taken
            </li>
            <li className="inline-flex items-center gap-1.5">
              <svg viewBox="-6 -6 12 12" className="size-3.5" aria-hidden="true">
                <rect x="-4.6" y="-4.6" width="9.2" height="9.2" rx="2" className="fill-muted-foreground" />
                <path d={WHEEL} fill="none" stroke="var(--background)" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Wheelchair bay
            </li>
          </ul>
        </div>

        <div data-su-seat-summary={uid} className="flex flex-col border-t border-border p-4 @md:p-5 @[52rem]:border-t-0">
          <div className="flex items-baseline justify-between gap-3">
            <h3 ref={heading} tabIndex={-1} className="text-[14px] font-semibold outline-none">
              Picked seats
            </h3>
            <span className="text-[12.5px] text-muted-foreground tabular-nums">
              {seats.length} / {maxSeats}
            </span>
          </div>
          {seats.length === 0 && <p className="mt-2 text-[13px] text-muted-foreground">Pick seats on the plan. Zoom in to choose exactly where you sit.</p>}
          <ul className="mt-1">
            {rows.map((row) => {
              const s = row.item;
              const t = tierById.get(s.tier);
              return (
                <RowShell key={row.key} row={row} innerClassName="flex items-center gap-3 py-2">
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: t?.color ?? "var(--muted-foreground)" }} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] leading-5 break-words">
                      {sectionName(s.section)} · Row {s.row} · Seat {s.number}
                    </span>
                    <span className="block text-[12px] leading-4 text-muted-foreground">
                      {[t?.name, s.access && "Wheelchair bay"].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 text-[13px] tabular-nums">{t ? money(t.price) : ""}</span>
                  {!held && (
                    <button
                      ref={(el) => {
                        if (el) removeBtns.current.set(s.id, el);
                        else removeBtns.current.delete(s.id);
                      }}
                      type="button"
                      data-su-seat-remove=""
                      aria-label={`Remove ${seatTitle(s)}`}
                      aria-disabled={pending || undefined}
                      onClick={() => remove(s)}
                      className={cn("grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent pointer-coarse:size-11", focusRing)}
                    >
                      <CloseIcon />
                    </button>
                  )}
                </RowShell>
              );
            })}
          </ul>

          {tiers.length > 0 && <dl className="mt-3 flex flex-col gap-1.5 border-t border-border pt-3 text-[13px]">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Seats</dt>
              <dd className="tabular-nums">
                <Odometer value={subtotal} format={money} />
              </dd>
            </div>
            {data.fee === undefined && !sample ? null : <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Booking fee</dt>
              <dd className="tabular-nums">
                <Odometer value={fees} format={money} />
              </dd>
            </div>}
            <div className="mt-1 flex items-baseline justify-between gap-3">
              <dt className="font-medium">To pay</dt>
              <dd className="text-[20px] font-semibold tabular-nums">
                <Odometer value={subtotal + fees} format={money} />
              </dd>
            </div>
          </dl>}

          {hold.state === "held" && (
            <p className={cn("mt-3 rounded-[10px] bg-muted px-3 py-2 text-[12.5px]", hold.left <= 60 && STATE_TEXT.blocked)}>
              Held for you for <span className="font-semibold tabular-nums">{clockText(Math.max(0, hold.left))}</span>. Pay before it runs out or the seats go back on sale.
            </p>
          )}
          {hold.state === "error" && (
            <p role="alert" className={cn("mt-3 text-[12.5px] break-words", STATE_TEXT.failed)}>
              {hold.message}
            </p>
          )}
          <Button
            size="lg"
            variant={held ? "secondary" : "primary"}
            className="mt-3 w-full"
            loading={hold.state === "pending"}
            aria-disabled={(!held && seats.length === 0) || undefined}
            onClick={pressHold}
          >
            {held ? "Release seats" : hold.state === "error" ? "Try again" : seats.length ? `Reserve ${seats.length} ${seats.length === 1 ? "seat" : "seats"}` : "Reserve seats"}
          </Button>
          <p className="mt-2 text-[12px] text-muted-foreground">
            {fee > 0 ? `Fees are ${money(fee)} a seat. ` : ""}A hold lasts {holdMinutes} min.
          </p>
        </div>
      </div>}
      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </section>
  );
}
