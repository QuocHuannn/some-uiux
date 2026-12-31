"use client";
/**
 * PagePortal: a card with an opening in it, and a way through. Press the card and the camera leans into the opening until there
 * is nothing else, flies on while the next page gets ready, and comes out through an opening onto that page.
 *
 *   <PagePortal location={pathname} navigate={(href) => router.push(href)}>
 *     …the page:  <PagePortalDoor href="/tide" label="Tide tables"> <PagePortalWindow world="deep" /> … </PagePortalDoor>
 *   </PagePortal>
 *
 * PagePortal stays while the page inside it changes, so it can hold the flight. It moves the page with a transform, only during a
 * flight, and draws the world in between on one canvas in a <dialog>: over a whole window that dialog is modal, which puts it above
 * everything and makes the rest inert. The page changes while it is covered. If that takes long, the flight says so and offers a way
 * back; if it fails, it says that. Going back flies out of the same card. Reduced motion changes the page at once.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { ShaderCanvas, type ShaderCanvasHandle } from "../shader-canvas/shader-canvas";
import { ShaderMount } from "../shader-canvas/shader-mount";
import { approach, emerge, openingClip, push, reach, readCorners, type Box, type Corners, type Shot, type View } from "./portal-camera";
import { DRIFT, RUSH, worldFragment, worldOf, type PortalWorld } from "./portal-worlds";

export type { PortalWorld, PortalWorldName, PortalWorldSource } from "./portal-worlds";

export interface PagePortalLabels {
  /** The name of the flight for screen readers. Gets the label of the door. */
  opening?: (name: string) => string;
  slow?: (name: string) => string;
  failed?: (name: string) => string;
  retry?: string;
  goBack?: string;
  /** What a door without a label is called. */
  page?: string;
}
const LABELS: Required<PagePortalLabels> = {
  opening: (n) => `Opening ${n}`,
  slow: (n) => `Still opening ${n}`,
  failed: (n) => `${n} did not open`,
  retry: "Try again",
  goBack: "Go back",
  page: "The page",
};

export type PortalNavigate = (href: string, signal: AbortSignal) => unknown;

export interface PortalTrip {
  href: string;
  /** Said while it opens and if it fails. */
  label?: string;
  /** The element to fly into. Without one, a small opening in the middle. */
  door?: Element | null;
  world?: PortalWorld;
  /** Changes the page, for this trip only. */
  navigate?: PortalNavigate;
  /** Flies out of the door the last trip went into. */
  back?: boolean;
}

export type PortalPhase = "idle" | "flying" | "slow" | "failed";

export interface PagePortalProps {
  /** The current page. */
  children: ReactNode;
  /** Changes the page. When it returns a promise, the flight goes on until it settles; a rejection is shown as a failure. */
  navigate?: PortalNavigate;
  /** What page is on show (the pathname). Give it when navigate returns before the page has changed, as most routers do. */
  location?: string | number;
  /** Fly through the whole browser window, or only through this element. Default "window". */
  cover?: "window" | "stage";
  /** Ms from the press to full speed. Default 1000. */
  duration?: number;
  /** Ms at full speed before it says that this takes longer. Default 1500. */
  slowAfter?: number;
  /** Ms at full speed before it counts as failed. Default 20000. */
  timeout?: number;
  labels?: PagePortalLabels;
  onArrive?: (href: string) => void;
  onError?: (error: unknown, href: string) => void;
  className?: string;
}

interface Sample {
  time: number;
  travel: number;
}
interface PortalState {
  phase: PortalPhase;
  /** Flies there. True once it has landed on the new page, false when it was called off. */
  travel: (trip: PortalTrip) => Promise<boolean>;
  warm: (world: PortalWorld) => void;
  /** The short side of what the flight fills, so a window shows the world at the size the flight does. */
  unit: () => number;
  depart: (trip: PortalTrip, sample: Sample | null) => Promise<boolean>;
}
const PortalContext = createContext<PortalState | null>(null);

function usePortal(): PortalState {
  const c = useContext(PortalContext);
  if (!c) throw new Error("PagePortal parts must be inside <PagePortal>.");
  return c;
}

/** Start a trip from your own code, and know when one is under way. */
export function usePagePortal(): Pick<PortalState, "phase" | "travel"> {
  const { phase, travel } = usePortal();
  return useMemo(() => ({ phase, travel }), [phase, travel]);
}

/** One end of the flight: into a door, or out of an opening in the middle. */
interface Leg {
  kind: "approach" | "emerge";
  box: Box;
  corners: Corners;
  full: number;
  sheet: Box;
  view: View;
}
interface Flight {
  trip: PortalTrip;
  world: PortalWorld;
  /** in: leaving a page. wait: covered. out: reaching a page. home: back to the page it left, after all. */
  stage: "in" | "wait" | "out" | "home";
  /** How much of what you see is the world, 0 to 1. */
  w: number;
  leg: Leg;
  /** Forward, or back out the way it came. */
  way: 1 | -1;
  waited: number;
  held: number;
  here: string | number | undefined;
  went: boolean;
  resolved: boolean;
  abort: AbortController | null;
  done: (arrived: boolean) => void;
  /** Reduced motion or a hidden tab: no flight, only the page change. */
  plain: boolean;
  landing: number;
}
interface Past {
  from: string | number | undefined;
  key: string;
  world: PortalWorld;
}

const OUT_MS = 900;
const KEEP = 4000;
const HEADING = "[data-su-arrival], h1, h2";
const keyOf = (el: Element | null | undefined) => el?.closest("[data-su-door]")?.getAttribute("data-su-door") ?? null;

/** On show: a router may keep the pages you left in the document, hidden. */
const shown = (el: Element | null | undefined) => !!el?.isConnected && el.getClientRects().length > 0;
const findShown = (root: Element | null, selector: string) => [...(root?.querySelectorAll<HTMLElement>(selector) ?? [])].find(shown) ?? null;
const findDoor = (root: Element | null, key: string) => findShown(root, `[data-su-door="${CSS.escape(key)}"]`);

/** What the flight fills: its corner on screen, and its size in its own px, which are `zoom` screen px each. */
interface Frame extends View {
  x: number;
  y: number;
  zoom: number;
}
/** Where an element lies in what the flight fills. */
function boxIn(v: Frame, el: Element): Box {
  const r = el.getBoundingClientRect();
  return { x: (r.left - v.x) / v.zoom, y: (r.top - v.y) / v.zoom, w: r.width / v.zoom, h: r.height / v.zoom };
}

/** Moves focus to a control, or to a place to start reading: that is no control, so it gets no ring. */
function focusOn(el: HTMLElement) {
  if (el.tabIndex < 0 && !el.hasAttribute("tabindex")) {
    el.tabIndex = -1;
    el.dataset.suLanded = "";
    el.addEventListener(
      "blur",
      () => {
        el.removeAttribute("tabindex");
        delete el.dataset.suLanded;
      },
      { once: true },
    );
  }
  el.focus({ preventScroll: true });
}

/** A loading page can be all there is at first. When the real one takes its place, focus goes along, unless it has moved on. */
function followFocus(page: HTMLElement, el: HTMLElement) {
  const watch = new MutationObserver(() => {
    if (shown(el)) return;
    watch.disconnect();
    const at = document.activeElement;
    if (!at || at === document.body) focusOn(findShown(page, HEADING) ?? page);
  });
  watch.observe(page, { childList: true, subtree: true });
  // Chromium also says blur while it takes the element out. Only when it is still there a moment later has the visitor moved on.
  el.addEventListener("blur", () => window.setTimeout(() => shown(el) && watch.disconnect()), { once: true });
}

/** An address on the page that is on show already, such as "#map" or "?tab=2": `here` will not change for it. */
function onSamePage(href: string, here: string | number | undefined) {
  if (typeof here !== "string") return false;
  const u = new URL(href, document.baseURI);
  return u.origin === window.location.origin && (here === u.pathname || here === u.pathname + u.search);
}

/** Keeps the window from growing scrollbars round a page that grows, and from losing the one it has. Returns what undoes it. */
function lockWindow(): () => void {
  const html = document.documentElement;
  const bar = window.innerWidth > html.clientWidth;
  // The window takes its overflow from <body> when only that one sets any.
  const el = getComputedStyle(html).overflow === "visible" && getComputedStyle(document.body).overflow !== "visible" ? document.body : html;
  const { overflow } = el.style;
  const gutter = html.style.scrollbarGutter;
  el.style.overflow = "hidden";
  if (bar) html.style.scrollbarGutter = "stable";
  return () => {
    el.style.overflow = overflow;
    html.style.scrollbarGutter = gutter;
  };
}

// Adapted from koettehq/portico (MIT, Copyright (c) 2026 Koette) src/page.ts at 90538ba. Modified by some-uiux.
/** Keeps fixed elements where they are while the page they are in has a transform. Returns what puts them back. */
function pinFixed(sheet: HTMLElement, zoom: number): () => void {
  const fixed = [...sheet.querySelectorAll<HTMLElement>("*")].filter((el) => getComputedStyle(el).position === "fixed");
  const before = fixed.map((el) => el.getBoundingClientRect());
  sheet.style.transform = "translate(0px, 0px)";
  const undo = fixed.map((el, i) => {
    const was = before[i]!;
    const style = el.getAttribute("style");
    if (!was.width || !was.height) return () => {};
    Object.assign(el.style, { boxSizing: "border-box", width: `${was.width / zoom}px`, height: `${was.height / zoom}px`, maxWidth: "none", maxHeight: "none", transition: "none" });
    const now = el.getBoundingClientRect();
    const [x = "0", y = "0"] = getComputedStyle(el).translate.replace("none", "0px 0px").split(" ");
    el.style.translate = `${parseFloat(x) + (was.left - now.left) / zoom}px ${parseFloat(y) + (was.top - now.top) / zoom}px`;
    return () => (style === null ? el.removeAttribute("style") : el.setAttribute("style", style));
  });
  return () => {
    sheet.style.transform = "";
    for (const u of undo) u();
  };
}

export function PagePortal({ children, navigate, location, cover = "window", duration = 1000, slowAfter = 1500, timeout = 20000, labels, onArrive, onError, className }: PagePortalProps) {
  const [phase, setPhase] = useState<PortalPhase>("idle");
  const [name, setName] = useState("");
  /** The world behind a flight; "plain" shows the page colour instead (reduced motion). */
  const [ground, setGround] = useState<string>("plain");
  const text = { ...LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const glHost = useRef<HTMLDivElement>(null);
  const noteId = useId();
  const cfg = useRef({ navigate, location, cover, duration, slowAfter, timeout, onArrive, onError, page: text.page });
  useLayoutEffect(() => {
    cfg.current = { navigate, location, cover, duration, slowAfter, timeout, onArrive, onError, page: text.page };
  });
  const eng = useRef({
    flight: null as Flight | null,
    raf: 0,
    last: 0,
    time: 0,
    travel: 0,
    centre: { x: 0, y: 0 },
    mount: null as ShaderMount | null,
    world: null as PortalWorld | null,
    timer: 0,
    /** Puts back what a moving page needs changed. */
    unpin: null as (() => void) | null,
    past: [] as Past[],
  });

  const view = useCallback((): Frame => {
    const el = root.current;
    const r = el?.getBoundingClientRect();
    const zoom = el?.offsetWidth && r ? r.width / el.offsetWidth : 1;
    if (el && r && cfg.current.cover === "stage") return { x: r.left + el.clientLeft * zoom, y: r.top + el.clientTop * zoom, w: el.clientWidth, h: el.clientHeight, zoom };
    return { x: 0, y: 0, w: Math.abs(zoom - 1) < 0.01 ? document.documentElement.clientWidth : window.innerWidth / zoom, h: window.innerHeight / zoom, zoom };
  }, []);
  const unit = useCallback(() => {
    const v = view();
    return Math.min(v.w, v.h) || 1;
  }, [view]);

  /* ── The canvas in flight ── */

  const release = useCallback(() => {
    const e = eng.current;
    window.clearTimeout(e.timer);
    e.mount?.dispose();
    e.mount = null;
    e.world = null;
  }, []);
  const warm = useCallback(
    (world: PortalWorld) => {
      const e = eng.current;
      const host = glHost.current;
      if (!host || prefersReducedMotion()) return;
      window.clearTimeout(e.timer);
      if (!e.flight) e.timer = window.setTimeout(release, KEEP);
      if (e.mount && e.world === world && e.mount.status !== "lost") return;
      if (e.flight && e.world !== world && e.mount && e.flight.world !== world) return;
      e.mount?.dispose();
      e.world = world;
      // Speed hides detail, so a flight is drawn a little softer than a window.
      e.mount = new ShaderMount(host, { fragment: worldFragment(world), speed: 0, maxDpr: 1.25, maxPixelCount: 1_300_000, respectReducedMotion: false });
    },
    [release],
  );

  /* ── The page as one picture ── */

  const hold = useCallback(() => {
    const e = eng.current;
    if (e.unpin || !sheet.current || !root.current) return;
    const unlock = cfg.current.cover === "window" ? lockWindow() : null;
    const unpin = pinFixed(sheet.current, view().zoom);
    e.unpin = () => {
      unpin();
      unlock?.();
    };
    sheet.current.style.transformOrigin = "0 0";
    sheet.current.style.willChange = "transform";
  }, [view]);
  const drop = useCallback(() => {
    const e = eng.current;
    e.unpin?.();
    e.unpin = null;
    if (sheet.current) sheet.current.style.willChange = sheet.current.style.transformOrigin = "";
  }, []);

  const legInto = useCallback(
    (door: Element | null | undefined): Leg => {
      const v = view();
      const at = door ? boxIn(v, door) : null;
      const css = door && at && at.w > 4 && at.h > 4 ? getComputedStyle(door) : null;
      const box = css && at ? at : { x: v.w * 0.46, y: v.h * 0.42, w: v.w * 0.08, h: v.h * 0.16 };
      const corners = css ? readCorners([css.borderTopLeftRadius, css.borderTopRightRadius, css.borderBottomRightRadius, css.borderBottomLeftRadius], box.w, box.h) : ([box.w / 2, box.w / 2, 0, 0] as Corners);
      return { kind: "approach", box, corners, full: reach(box, v, corners), sheet: boxIn(v, sheet.current!), view: v };
    },
    [view],
  );
  /** The way out has the shape of the way in: a round door opens a round way out. Its corners are kept as shares of its short side. */
  const legOut = useCallback(
    (from: Leg): Leg => {
      const v = view();
      const least = Math.min(from.box.w, from.box.h);
      const share = from.kind === "approach" ? (from.corners.map((r) => r / least) as Corners) : from.corners;
      const fit = Math.min(v.w / from.box.w, v.h / from.box.h);
      const box = { x: 0, y: 0, w: from.box.w * fit, h: from.box.h * fit };
      const full = reach(box, v, share.map((r) => r * least * fit) as Corners);
      return { kind: "emerge", box, corners: share, full, sheet: boxIn(v, sheet.current!), view: v };
    },
    [view],
  );

  const draw = useCallback((dt: number) => {
    const e = eng.current;
    const f = e.flight;
    const over = layer.current;
    if (!f || !over) return;
    const { leg, w } = f;
    const v = leg.view;
    const waiting = f.stage === "wait";
    let shot: Shot | null = null;
    let corners: Corners = [0, 0, 0, 0];
    if (!waiting) {
      if (leg.kind === "approach") {
        shot = approach(leg.box, v, leg.full, w, leg.sheet);
        corners = leg.corners.map((r) => r * shot!.scale) as Corners;
      } else {
        shot = emerge(leg.box, v, leg.full, 1 - w);
        corners = leg.corners.map((r) => r * Math.min(shot!.box.w, shot!.box.h)) as Corners;
      }
      over.style.clipPath = openingClip(shot.box, corners, v, leg.kind === "approach");
      const page = sheet.current;
      if (page) page.style.transform = `translate(${(shot.x + leg.sheet.x * (shot.scale - 1)).toFixed(2)}px, ${(shot.y + leg.sheet.y * (shot.scale - 1)).toFixed(2)}px) scale(${shot.scale.toFixed(5)})`;
    } else over.style.clipPath = "";
    const warp = waiting ? 1 : leg.kind === "approach" ? push(w) : w ** 1.5;
    const s = dt / 1000;
    e.time += s;
    e.travel += s * (DRIFT + RUSH * warp) * f.way;
    // Close to a door the world hangs behind it; in full flight it is straight ahead.
    const mid = { x: v.w / 2, y: v.h / 2 };
    const aim = shot && leg.kind === "approach" ? { x: shot.box.x + shot.box.w / 2, y: shot.box.y + shot.box.h / 2 } : mid;
    const k = shot && leg.kind === "approach" && w < 0.6 ? 1 : Math.min(1, s * 6);
    e.centre = { x: e.centre.x + (aim.x - e.centre.x) * k, y: e.centre.y + (aim.y - e.centre.y) * k };
    const b = shot?.box ?? { x: 0, y: 0, w: v.w, h: v.h };
    e.mount?.setUniforms({
      u_center: [e.centre.x, e.centre.y],
      u_unit: Math.min(v.w, v.h),
      u_clock: e.time,
      u_travel: e.travel,
      u_warp: warp,
      u_box: [b.x, b.y, b.w, b.h],
      u_corner: corners,
      u_rim: leg.kind === "emerge" && !waiting ? 1 : 0,
    });
  }, []);

  /* ── The flight ── */

  const land = useCallback(
    (arrived: boolean) => {
      const e = eng.current;
      const f = e.flight;
      if (!f) return;
      cancelAnimationFrame(e.raf);
      e.raf = 0;
      e.flight = null;
      f.landing = 0;
      if (!arrived) f.abort?.abort();
      drop();
      if (layer.current) layer.current.style.opacity = "0";
      setPhase("idle");
      const page = sheet.current;
      // React takes `inert` off with the next commit; focus cannot wait for that.
      if (page) page.inert = false;
      if (dialog.current?.open) dialog.current.close();
      window.clearTimeout(e.timer);
      e.timer = window.setTimeout(release, KEEP);

      const doorKey = arrived && f.trip.back ? e.past.at(-1)?.key : null;
      let to: HTMLElement | null = null;
      if (!arrived) to = f.trip.door?.closest<HTMLElement>("a, button") ?? null;
      else if (f.trip.back) {
        if (doorKey) to = findDoor(page, doorKey);
        e.past.pop();
      } else e.past.push({ from: f.here, key: keyOf(f.trip.door) ?? f.trip.href, world: f.world });
      if (!shown(to)) to = arrived ? (findShown(page, HEADING) ?? page) : page;
      if (to) focusOn(to);
      if (to && page && arrived && to !== page) followFocus(page, to);
      if (arrived) cfg.current.onArrive?.(f.trip.href);
      f.done(arrived);
    },
    [drop, release],
  );

  /** The new page is there: come out onto it. */
  const reachPage = useCallback(() => {
    const e = eng.current;
    const f = e.flight;
    if (!f || f.stage !== "wait" || f.landing) return;
    /** The door it came in by, scrolled into sight: a router shows a page from its top. */
    const doorBack = () => {
      const key = f.trip.back ? e.past.at(-1)?.key : null;
      const door = key ? findDoor(sheet.current, key) : null;
      const v = view();
      const at = door ? boxIn(v, door) : null;
      if (door && at && (at.y < 0 || at.y + at.h > v.h)) door.scrollIntoView({ block: cfg.current.cover === "stage" ? "nearest" : "center", behavior: "instant" });
      return door;
    };
    if (f.plain) {
      // The new page has to be on show before focus can go to its heading. Not a frame: a hidden tab has none.
      f.landing = window.setTimeout(() => {
        if (e.flight !== f) return;
        doorBack();
        land(true);
      }, 40);
      return;
    }
    // Two frames, so the new page is laid out before it is measured.
    f.landing = requestAnimationFrame(() => {
      f.landing = requestAnimationFrame(() => {
        if (e.flight !== f) return;
        setPhase("flying");
        const door = doorBack();
        f.leg = door ? legInto(door.querySelector("[data-su-portal-window]") ?? door) : legOut(f.leg);
        f.stage = "out";
        f.w = 1;
        hold();
      });
    });
  }, [hold, land, legInto, legOut, view]);

  const fail = useCallback((error: unknown) => {
    const f = eng.current.flight;
    if (!f || f.stage !== "wait") return;
    f.went = false;
    setPhase("failed");
    cfg.current.onError?.(error, f.trip.href);
  }, []);

  const check = useCallback(() => {
    const f = eng.current.flight;
    const now = cfg.current.location;
    if (f?.stage === "wait" && f.resolved && (now === undefined || now !== f.here || onSamePage(f.trip.href, now))) reachPage();
  }, [reachPage]);

  /** Changes the page, once nothing of the old one can be seen. */
  const goThere = useCallback(() => {
    const f = eng.current.flight;
    if (!f) return;
    drop();
    f.stage = "wait";
    f.held = 0;
    f.went = true;
    f.resolved = false;
    f.abort?.abort();
    const abort = (f.abort = new AbortController());
    const mine = () => eng.current.flight === f && f.abort === abort && f.stage === "wait";
    const go = f.trip.navigate ?? cfg.current.navigate;
    new Promise((ok) => ok(go ? go(f.trip.href, abort.signal) : window.location.assign(f.trip.href))).then(
      () => {
        if (!mine()) return;
        // Without a router the browser is loading the next page: fly on until it takes over.
        f.resolved = !!go;
        check();
      },
      (error: unknown) => mine() && fail(error),
    );
  }, [check, drop, fail]);

  /** Back to the page it left: from halfway in, or from the wait. */
  const goHome = useCallback(() => {
    const e = eng.current;
    const f = e.flight;
    if (!f || f.stage === "out" || f.stage === "home") return;
    f.abort?.abort();
    if (f.landing) (f.plain ? window.clearTimeout : cancelAnimationFrame)(f.landing);
    f.landing = 0;
    setPhase("flying");
    if (f.plain) return land(false);
    if (f.stage === "wait") {
      const door = f.trip.door;
      f.leg = f.trip.back ? legOut(f.leg) : door?.isConnected ? legInto(door) : legOut(f.leg);
      hold();
    }
    f.stage = "home";
    f.way = f.way === 1 ? -1 : 1;
  }, [hold, land, legInto, legOut]);

  const loop = useCallback(() => {
    const e = eng.current;
    e.last = 0;
    const frame = (now: number) => {
      const f = e.flight;
      if (!f) return;
      const c = cfg.current;
      const dt = e.last ? Math.min(60, now - e.last) : 0;
      e.last = now;
      const over = layer.current;
      if (over && !f.plain && over.style.opacity !== "1") {
        // The first frame of the world first; without a canvas the CSS picture does.
        f.waited += dt;
        const m = e.mount;
        if (m && m.status !== "ready" && m.status !== "unsupported" && m.status !== "error" && f.waited < 300) {
          draw(0);
          e.raf = requestAnimationFrame(frame);
          return;
        }
        over.style.opacity = "1";
      }
      if (f.stage === "wait") {
        if (f.went) {
          const was = f.held;
          f.held += dt;
          if (was < c.slowAfter && f.held >= c.slowAfter && !f.landing) setPhase("slow");
          if (f.held >= c.timeout && !f.landing) {
            f.abort?.abort();
            f.abort = null;
            fail(new Error("The page took too long to open."));
          }
        }
      } else if (f.stage === "in") {
        f.w = Math.min(1, f.w + dt / Math.max(200, c.duration));
        if (f.w >= 1) goThere();
      } else {
        f.w = Math.max(0, f.w - dt / (f.stage === "out" ? OUT_MS : OUT_MS * 0.75));
        if (f.w <= 0) {
          land(f.stage === "out");
          return;
        }
      }
      if (!f.plain) draw(dt);
      e.raf = requestAnimationFrame(frame);
    };
    cancelAnimationFrame(e.raf);
    e.raf = requestAnimationFrame(frame);
  }, [draw, fail, goThere, land]);

  const depart = useCallback(
    (trip: PortalTrip, sample: Sample | null): Promise<boolean> => {
      const e = eng.current;
      const box = dialog.current;
      if (e.flight || !box || !sheet.current) return Promise.resolve(false);
      const last = trip.back ? e.past.at(-1) : undefined;
      const world = trip.world ?? last?.world ?? "night";
      const plain = prefersReducedMotion() || document.visibilityState === "hidden";
      return new Promise((done) => {
        const into = legInto(trip.back ? null : trip.door);
        const leg = trip.back ? legOut(into) : into;
        const f: Flight = { trip, world, stage: "in", w: 0, leg, way: trip.back ? -1 : 1, waited: 0, held: 0, here: cfg.current.location, went: false, resolved: false, abort: null, done, plain, landing: 0 };
        e.flight = f;
        setName(trip.label ?? cfg.current.page);
        setGround(plain ? "plain" : worldOf(world).fallback);
        if (plain) {
          setPhase("flying");
          goThere();
          loop();
          return;
        }
        if (sample) {
          e.time = sample.time;
          e.travel = sample.travel;
        }
        e.centre = { x: leg.view.w / 2, y: leg.view.h / 2 };
        warm(world);
        window.clearTimeout(e.timer);
        if (layer.current) layer.current.style.opacity = "0";
        setPhase("flying");
        if (cfg.current.cover === "stage") box.show();
        else box.showModal();
        box.focus({ preventScroll: true });
        hold();
        draw(0);
        loop();
      });
    },
    [draw, goThere, hold, legInto, legOut, loop, warm],
  );
  const travel = useCallback((trip: PortalTrip) => depart(trip, null), [depart]);

  // The router has shown another page: the one we wait for, or one reached some other way (the browser's Back).
  const seen = useRef(location);
  useEffect(() => {
    const e = eng.current;
    const before = seen.current;
    seen.current = location;
    if (before === location) return;
    // Gone somewhere else before the flight had left (the browser's Back): it is called off.
    if (e.flight?.stage === "in") land(false);
    else if (e.flight) return check();
    const last = e.past.at(-1);
    if (last && last.from === location) {
      e.past.pop();
      const door = findDoor(sheet.current, last.key);
      const at = document.activeElement;
      if (door && (!at || at === document.body || at === sheet.current)) door.focus({ preventScroll: true });
    }
  }, [location, check, land]);

  // Slow or failed: with reduced motion nothing covers the page yet, so the dialog opens now. Focus goes to the first button.
  useEffect(() => {
    const box = dialog.current;
    if (!box || (phase !== "slow" && phase !== "failed")) return;
    if (!box.open) {
      if (cfg.current.cover === "stage") box.show();
      else box.showModal();
    }
    if (layer.current) layer.current.style.opacity = "1";
    box.querySelector<HTMLElement>("[data-su-first]")?.focus({ preventScroll: true });
  }, [phase]);

  // The page below must not scroll under the flight, and a flight that is under way ends with the component.
  useEffect(() => {
    const box = dialog.current;
    const page = sheet.current;
    const e = eng.current;
    const still = (ev: Event) => ev.preventDefault();
    box?.addEventListener("wheel", still, { passive: false });
    box?.addEventListener("touchmove", still, { passive: false });
    const size = () => {
      const f = e.flight;
      if (!f || f.plain) return;
      // Turned or resized on the way: measuring again in the middle would jump, so this end of the flight is cut short.
      if (f.stage === "out" || f.stage === "home") land(f.stage === "out");
      else if (f.stage === "in") goThere();
      f.leg = { ...f.leg, view: view() };
    };
    // Without a router the browser leaves in the middle of a flight, and its Back button can bring the page back like that.
    const restored = (ev: PageTransitionEvent) => {
      if (ev.persisted && e.flight) land(false);
    };
    window.addEventListener("resize", size);
    window.addEventListener("pageshow", restored);
    return () => {
      box?.removeEventListener("wheel", still);
      box?.removeEventListener("touchmove", still);
      window.removeEventListener("resize", size);
      window.removeEventListener("pageshow", restored);
      const f = e.flight;
      e.flight = null;
      cancelAnimationFrame(e.raf);
      e.unpin?.();
      e.unpin = null;
      if (f) {
        // Not only on the way out of the document: a router may hide this page and show it again, and then it has to be at rest.
        // The signal stays quiet, as whoever left this page is on the way to another.
        if (page) page.style.willChange = page.style.transformOrigin = "";
        if (box?.open) box.close();
        setPhase("idle");
        f.done(false);
      }
      release();
    };
  }, [goThere, land, release, view]);

  const escape = () => {
    const f = eng.current.flight;
    if (!f) return;
    if (f.stage === "out") land(true);
    else goHome();
  };

  const state = useMemo<PortalState>(() => ({ phase, travel, warm, unit, depart }), [phase, travel, warm, unit, depart]);
  const busy = phase !== "idle";
  const told = phase === "slow" || phase === "failed";
  const plain = ground === "plain";
  return (
    <PortalContext.Provider value={state}>
      <div ref={root} data-su-portal={phase} className={cn("relative [&_[data-su-landed]]:outline-none", cover === "stage" && "overflow-hidden", className)}>
        <div ref={sheet} inert={busy && (!plain || told)} aria-busy={busy || undefined} className={cn(cover === "stage" && "h-full")}>
          {children}
        </div>
        <dialog
          ref={dialog}
          tabIndex={-1}
          aria-label={text.opening(name)}
          aria-describedby={told ? noteId : undefined}
          onCancel={(ev) => {
            ev.preventDefault();
            escape();
          }}
          onKeyDown={(ev) => {
            // A dialog that is not modal has no Escape of its own.
            if (cover !== "stage" || ev.key !== "Escape" || ev.defaultPrevented) return;
            ev.preventDefault();
            ev.stopPropagation();
            escape();
          }}
          onClose={() => {
            // The browser may close it on a second Escape, whatever we say.
            const f = eng.current.flight;
            if (f && !f.plain) land(f.stage === "out");
          }}
          className={cn("inset-0 m-0 size-full max-h-none max-w-none overflow-hidden border-0 bg-transparent p-0 outline-none backdrop:bg-transparent", cover === "stage" ? "absolute z-50" : "fixed")}
        >
          <div ref={layer} aria-hidden="true" className={cn("absolute inset-0 opacity-0", plain && "bg-background/90")} style={plain ? undefined : { background: ground }}>
            <div ref={glHost} className="absolute inset-0" />
          </div>
          {told && (
            <div className="absolute inset-x-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex justify-center">
              <div className="flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-2.5 rounded-2xl border bg-background px-4 py-3 text-foreground shadow-[0_18px_40px_-18px_rgb(0_0_0/0.5)] motion-safe:animate-[su-page-portal-note_240ms_cubic-bezier(0.22,1,0.36,1)]">
                <p id={noteId} role={phase === "failed" ? "alert" : "status"} className="text-[14px] font-medium">
                  {phase === "failed" ? text.failed(name) : text.slow(name)}
                </p>
                <div className="flex gap-2">
                  {phase === "failed" && (
                    <Button
                      data-su-first=""
                      onClick={() => {
                        setPhase("flying");
                        dialog.current?.focus({ preventScroll: true });
                        goThere();
                      }}
                    >
                      {text.retry}
                    </Button>
                  )}
                  <Button variant="secondary" data-su-first={phase === "slow" ? "" : undefined} onClick={goHome}>
                    {text.goBack}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </dialog>
      </div>
    </PortalContext.Provider>
  );
}

/* ── Doors ── */

interface Opening {
  el: HTMLElement;
  world: PortalWorld;
  sample: () => Sample;
}
interface DoorState {
  /** The window in the card tells it where the opening is. */
  register: (o: Opening) => () => void;
  /** Pointed at or focused: the world drifts closer. */
  near: RefObject<boolean>;
}
const DoorContext = createContext<DoorState | null>(null);

export interface PagePortalDoorProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  /** What the page is called, for "Still opening …" and for screen readers. */
  label?: string;
  /** The world of the flight. Default: the one the window in the card shows, else "night". */
  world?: PortalWorld;
  /** Changes the page for this door, in place of PagePortal's navigate. */
  navigate?: PortalNavigate;
}

/** Only a plain press flies. A new tab, a download or another target stays the browser's business. */
const plainPress = (ev: MouseEvent<HTMLAnchorElement>) =>
  !ev.defaultPrevented && ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey && (!ev.currentTarget.target || ev.currentTarget.target === "_self") && !ev.currentTarget.hasAttribute("download");

/** The card: a real link. Put a PagePortalWindow in it; without one, the whole card is the opening. */
export function PagePortalDoor({ href, label, world, navigate, className, children, onClick, onPointerEnter, onPointerLeave, onFocus, onBlur, ...rest }: PagePortalDoorProps) {
  const { depart, warm } = usePortal();
  const opening = useRef<Opening | null>(null);
  const near = useRef(false);
  const door = useMemo<DoorState>(
    () => ({
      near,
      register: (o) => {
        opening.current = o;
        return () => {
          if (opening.current === o) opening.current = null;
        };
      },
    }),
    [],
  );
  const come = () => {
    near.current = true;
    warm(world ?? opening.current?.world ?? "night");
  };
  return (
    <DoorContext.Provider value={door}>
      <a
        {...rest}
        href={href}
        data-su-door={rest.id ?? href}
        onClick={(ev) => {
          onClick?.(ev);
          if (!plainPress(ev)) return;
          ev.preventDefault();
          const o = opening.current;
          const same = o && (world === undefined || world === o.world);
          void depart({ href, label, world: world ?? o?.world, navigate, door: o?.el ?? ev.currentTarget }, same ? o.sample() : null);
        }}
        onPointerEnter={(ev) => {
          come();
          onPointerEnter?.(ev);
        }}
        onPointerLeave={(ev) => {
          near.current = false;
          onPointerLeave?.(ev);
        }}
        onFocus={(ev) => {
          come();
          onFocus?.(ev);
        }}
        onBlur={(ev) => {
          near.current = false;
          onBlur?.(ev);
        }}
        className={cn("block rounded-2xl border bg-card text-card-foreground no-underline", focusRing, className)}
      >
        {children}
      </a>
    </DoorContext.Provider>
  );
}

export interface PagePortalWindowProps {
  /** What lies behind it. Default "night". */
  world?: PortalWorld;
  /** Its size and shape: any radius works, an arch or a circle too. */
  className?: string;
}

/** The opening in a card: the world behind it, live, drifting a little faster while the card is pointed at. */
export function PagePortalWindow({ world = "night", className }: PagePortalWindowProps) {
  const { unit } = usePortal();
  const door = useContext(DoorContext);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<ShaderCanvasHandle>(null);
  const at = useRef<Sample & { pace: number }>({ time: 0, travel: 0, pace: DRIFT });
  const fragment = useMemo(() => worldFragment(world), [world]);
  useLayoutEffect(() => {
    if (!door || !box.current) return;
    return door.register({ el: box.current, world, sample: () => ({ time: at.current.time, travel: at.current.travel }) });
  }, [door, world]);
  return (
    <div ref={box} data-su-portal-window="" aria-hidden="true" className={cn("relative h-40 overflow-hidden rounded-xl", className)}>
      <ShaderCanvas
        ref={canvas}
        fragment={fragment}
        maxDpr={1.5}
        maxPixelCount={500_000}
        fallback={worldOf(world).fallback}
        className="size-full rounded-[inherit]"
        onFrame={(f) => {
          const a = at.current;
          const s = Math.min(0.06, f.dt / 1000);
          a.pace += ((door?.near.current ? 0.2 : DRIFT) - a.pace) * Math.min(1, s * 4);
          a.time += s;
          a.travel += s * a.pace;
          f.setUniforms({ u_center: [f.width / f.pixelRatio / 2, f.height / f.pixelRatio / 2], u_unit: unit(), u_clock: a.time, u_travel: a.travel, u_warp: 0, u_rim: 0 });
        }}
      />
    </div>
  );
}

export interface PagePortalBackProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  /** What the page is called, for "Still opening …" and for screen readers. */
  label?: string;
}

/** A link that flies back out of the door you came in by. */
export function PagePortalBack({ href, label, className, children, onClick, ...rest }: PagePortalBackProps) {
  const { travel } = usePortal();
  return (
    <a
      {...rest}
      href={href}
      onClick={(ev) => {
        onClick?.(ev);
        if (!plainPress(ev)) return;
        ev.preventDefault();
        void travel({ href, label, back: true });
      }}
      className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-md text-[14px] font-medium text-foreground underline-offset-4 hover:underline pointer-coarse:min-h-11", focusRing, className)}
    >
      {children}
    </a>
  );
}

export default PagePortal;
