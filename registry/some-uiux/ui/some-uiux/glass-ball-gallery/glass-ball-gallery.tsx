"use client";
/** @registry name="glass-ball-gallery" type="ui" title="Glass Ball Gallery" description="A wall of pictures behind a glass ball. Drag, swipe or use the arrow keys to turn it: the pictures curve towards the rim and split into colour there, and one always comes to rest in the middle. Press that one to see it large. Any number of pictures, with a plain grid one button away." */
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */

/**
 * GlassBallGallery. The pictures lie on a flat wall (glass-ball-wall.ts) and one shader looks at it through a ball
 * (glass-ball-shader.ts); it draws only while something moves. Every picture is a real button in a list, one Tab stop
 * for all of them; the one in front covers the middle of the ball, so the lightbox grows out of it and flies back. The
 * first paint is a still ball in CSS with the front picture; without WebGL2 the gallery is its grid.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";
import { SwapText } from "@/lib/some-uiux/motion";
import { stepSpring, type SpringState } from "@/lib/some-uiux/motion-utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Lightbox, type LightboxImage } from "../lightbox/lightbox";
import { ShaderCanvas, type ShaderCanvasHandle, type ShaderFrame, type ShaderStatus } from "../shader-canvas/shader-canvas";
import { BALL_FRAGMENT, ROW, WAVES } from "./glass-ball-shader";
import { cardOf, nearest, PictureSheet, type Card } from "./glass-ball-wall";

export type GlassBallImage = LightboxImage;

export interface GlassBallGalleryProps {
  /** The pictures, any number. The same shape as Lightbox takes: `{ id, src, alt, thumb?, caption?, description? }`. */
  images: readonly GlassBallImage[];
  /** Names the gallery. */
  label: string;
  /** The picture in front, controlled. */
  index?: number;
  /** The picture in front at first. Default 0. */
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** A picture was opened in the lightbox. */
  onOpen?: (image: GlassBallImage, index: number) => void;
  /** The ball or the plain grid, controlled. */
  view?: "ball" | "grid";
  defaultView?: "ball" | "grid";
  onViewChange?: (view: "ball" | "grid") => void;
  /** The button that changes between ball and grid. Default true. */
  viewSwitch?: boolean;
  /** Words of the interface, for other languages. */
  text?: Partial<GlassBallText>;
  /** On the box. The ball takes the height it gets; the default is 34rem. */
  className?: string;
  style?: CSSProperties;
}

export interface GlassBallText {
  previous: string;
  next: string;
  toGrid: string;
  toBall: string;
  /** The place of the picture in front, such as "3 of 24". */
  place: (index: number, count: number) => string;
  /** How to use the ball, read once by screen readers. */
  hint: string;
  empty: string;
  missing: string;
}

const TEXT: GlassBallText = {
  previous: "Previous picture",
  next: "Next picture",
  toGrid: "Show as a grid",
  toBall: "Show in the ball",
  place: (i, n) => `${i} of ${n}`,
  hint: "Arrow keys roll the ball. Enter opens the picture in front.",
  empty: "No pictures yet",
  missing: "This picture did not load",
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const S = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ROUND = cn(
  "grid size-10 flex-none cursor-pointer place-items-center rounded-full border bg-card text-foreground shadow-xs transition-[background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 pointer-coarse:size-11",
  focusRing,
);

const ROLL = { stiffness: 42, damping: 10.4 };
const JELLY = { stiffness: 260, damping: 15 };
/** Further than this many rows, the ball does not roll all the way: it starts a few rows before the picture. */
const FAR = 9 * ROW;

interface Ball {
  x: SpringState;
  y: SpringState;
  goal: Card;
  /** The wall behind the glass follows the pointer a little. */
  eye: { x: number; y: number; tx: number; ty: number };
  jx: SpringState;
  jy: SpringState;
  waves: number[][];
  light: number[];
  turn: number;
}

function GridTile({ image, missing }: { image: GlassBallImage; missing: string }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  return (
    <span className="relative block size-full">
      {state !== "failed" && (
        <img
          ref={(el) => {
            // Loaded or failed before React was there to hear it.
            if (el?.complete && state === "loading") setState(el.naturalWidth ? "ready" : "failed");
          }}
          src={image.thumb ?? image.src}
          alt=""
          loading="lazy"
          draggable={false}
          onLoad={() => setState("ready")}
          onError={() => setState("failed")}
          className={cn("size-full object-cover transition-[scale,opacity] duration-(--su-dur) ease-(--su-ease-out) group-hover/tile:scale-[1.03] motion-reduce:transition-none", state === "loading" && "opacity-0")}
        />
      )}
      {state === "failed" && (
        <span className="absolute inset-0 grid place-content-center justify-items-center gap-1.5 p-3 text-center text-[12px] text-muted-foreground">
          <svg {...S}>
            <path d="M2.5 3.5h11v9h-11zM2.5 10.5 6 7.5l5 4.5" />
          </svg>
          <span className="line-clamp-2">{image.alt}</span>
          <span className="sr-only">{missing}</span>
        </span>
      )}
    </span>
  );
}

export function GlassBallGallery({
  images,
  label,
  index,
  defaultIndex = 0,
  onIndexChange,
  onOpen,
  view,
  defaultView = "ball",
  onViewChange,
  viewSwitch = true,
  text,
  className,
  style,
}: GlassBallGalleryProps) {
  const t = { ...TEXT, ...text };
  const id = useId();
  const reduced = useReducedMotion();
  const count = images.length;
  const [inner, setInner] = useState(defaultIndex);
  const front = count ? clamp(Math.round(index ?? inner) || 0, 0, count - 1) : 0;
  const [mode, setMode] = useState(defaultView);
  const [status, setStatus] = useState<ShaderStatus>("idle");
  const flat = status === "unsupported" || status === "error";
  const grid = flat || (view ?? mode) === "grid";
  const [opened, setOpened] = useState<number | null>(null);
  // The picture that is open has gone: closed for good, not until the list is longer again.
  if (opened !== null && opened >= count) setOpened(null);
  /** The picture that passes the middle during a drag. */
  const [passing, setPassing] = useState<number | null>(null);
  const [released, setReleased] = useState(0);
  const [failed, setFailed] = useState<ReadonlySet<number>>(new Set());
  const shown = passing !== null && passing < count ? passing : front;

  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const buttons = useRef<HTMLUListElement>(null);
  const tiles = useRef<HTMLUListElement>(null);
  const [near, setNear] = useState(false);
  const [awake, setAwake] = useState(true);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [sheet, setSheet] = useState<PictureSheet | null>(null);
  const [side, setSide] = useState(1);
  const [held, setHeld] = useState(false);

  const radius = Math.min(box.w * 0.43, box.h * 0.41);
  /** The height of a card in the middle of the ball. */
  const card = radius * 0.8;
  const ball = useRef<Ball | null>(null);
  const [frontCard, setFrontCard] = useState<Card | null>(null);

  const wake = useCallback(() => setAwake(true), []);
  const roll = useCallback(
    (to: Card, jump: boolean) => {
      const b = ball.current;
      if (!b) return;
      b.goal = to;
      const [dx, dy] = [to.x - b.x.x, to.y - b.y.x];
      const far = Math.hypot(dx, dy);
      if (jump || reduced) {
        b.x = { x: to.x, v: 0 };
        b.y = { x: to.y, v: 0 };
      } else if (far > FAR) {
        b.x = { x: to.x - (dx / far) * 4, v: 0 };
        b.y = { x: to.y - (dy / far) * 4, v: 0 };
      }
      wake();
      shader.current?.render();
    },
    [reduced, wake],
  );

  // The ball exists from the first effect on. A new list of pictures hangs a new wall.
  useLayoutEffect(() => {
    if (!count) return;
    const b = ball.current;
    const to = b ? cardOf(front, b.goal.x, b.goal.y, count) : cardOf(front, 0, 0, count);
    if (!b) {
      // It rolls the last bit into place when it is first seen.
      const from = reduced ? 0 : 1;
      ball.current = {
        x: { x: to.x - 1.5 * from, v: 0 },
        y: { x: to.y - 0.7 * from, v: 0 },
        goal: to,
        eye: { x: 0, y: 0, tx: 0, ty: 0 },
        jx: { x: 0, v: 0 },
        jy: { x: 0, v: 0 },
        waves: Array.from({ length: WAVES }, () => [0, 0, 9, 0]),
        light: [],
        turn: 0,
      };
    } else if (!drag.current) roll(b.goal.item === front && cardOf(front, b.goal.x, b.goal.y, count).x === b.goal.x ? b.goal : to, false);
    setFrontCard(ball.current?.goal ?? null);
    // `released`: a drag ended, also one whose picture the parent refused.
  }, [front, count, released, reduced, roll]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setBox((old) => (old.w === el.clientWidth && old.h === el.clientHeight ? old : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const offPaper = onPaper(() => flushSync(measure));
    const io = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "300px" });
    io.observe(el);
    return () => {
      ro.disconnect();
      offPaper();
      io.disconnect();
    };
  }, [grid, count]);
  useLayoutEffect(() => {
    if (root.current) setSide(getComputedStyle(root.current).direction === "rtl" ? -1 : 1);
  }, [images, label]);

  const mounted = near && !grid && count > 0;
  // When the canvas goes, the still ball takes over until the first frame of the next one.
  useEffect(() => (mounted ? () => setStatus((s) => (s === "ready" || s === "lost" ? "idle" : s)) : undefined), [mounted]);
  const key = JSON.stringify(images.map((i) => [i.id, i.thumb ?? i.src]));
  /** The last sheet, for the pictures that a new list still has. */
  const kept = useRef<PictureSheet | null>(null);
  useEffect(() => {
    if (!mounted) {
      kept.current = null;
      return;
    }
    const list = (JSON.parse(key) as [string, string][]).map(([id, src]) => ({ id, src }));
    let timer = 0;
    const made = new PictureSheet(
      list,
      (cell, x, y) => {
        // Only the new picture goes to the GPU: the sheet is the one texture this canvas has, and it stays bound.
        const gl = shader.current?.canvas()?.getContext("webgl2");
        if (!gl || gl.isContextLost()) return;
        gl.activeTexture(gl.TEXTURE0);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, cell);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (gl.isContextLost()) return;
          gl.generateMipmap(gl.TEXTURE_2D);
          shader.current?.render();
        }, 0);
      },
      (gone) => {
        setFailed((old) => (old.size === gone.size && [...gone].every((i) => old.has(i)) ? old : new Set(gone)));
        wake();
      },
      kept.current,
    );
    kept.current = made;
    setSheet(made);
    setFailed(new Set(made.failed));
    return () => {
      window.clearTimeout(timer);
      made.dispose();
      setSheet(null);
    };
  }, [key, mounted, wake]);

  const onFrame = (frame: ShaderFrame) => {
    const b = ball.current;
    if (!b || !sheet || !radius) return;
    const dt = Math.min(48, frame.dt);
    const now = performance.now();
    let busy = false;
    const d = drag.current;
    if (dt > 0) {
      if (!d?.moved) {
        b.x = stepSpring(b.x, b.goal.x, dt, ROLL);
        b.y = stepSpring(b.y, b.goal.y, dt, ROLL);
        if (Math.abs(b.x.x - b.goal.x) + Math.abs(b.y.x - b.goal.y) + Math.abs(b.x.v) + Math.abs(b.y.v) > 0.003) busy = true;
        else [b.x, b.y] = [{ x: b.goal.x, v: 0 }, { x: b.goal.y, v: 0 }];
      } else {
        b.x.v *= Math.exp(-dt / 90);
        b.y.v *= Math.exp(-dt / 90);
        busy = true;
      }
      const speed = Math.hypot(b.x.v, b.y.v);
      const much = Math.min(speed * 0.014, 0.08) / (speed || 1);
      b.jx = stepSpring(b.jx, b.x.v * much, dt, JELLY);
      b.jy = stepSpring(b.jy, b.y.v * much, dt, JELLY);
      if (Math.abs(b.jx.x) + Math.abs(b.jy.x) > 0.0006) busy = true;
      const ease = 1 - Math.exp(-dt / 110);
      b.eye.x += (b.eye.tx - b.eye.x) * ease;
      b.eye.y += (b.eye.ty - b.eye.y) * ease;
      if (Math.abs(b.eye.tx - b.eye.x) + Math.abs(b.eye.ty - b.eye.y) > 0.001) busy = true;
      for (const w of b.waves) {
        if (w[2]! > 2) continue;
        w[2]! += dt / 1000;
        busy = true;
      }
    }
    const x = b.x.x + b.eye.x;
    const y = b.y.x + b.eye.y;
    b.turn = (b.x.x + b.y.x) * 0.5;
    const cards = sheet.around(x, y, now, dt === 0);
    if (cards.fading) busy = true;
    // The light around the ball is the colour of the picture in front.
    const want = sheet.light.get(nearest(b.x.x, b.y.x, count).item);
    if (want) {
      if (!b.light.length || dt === 0) b.light = [...want];
      b.light = b.light.map((v, i) => v + (want[i]! - v) * (1 - Math.exp(-dt / 180)));
      if (b.light.some((v, i) => Math.abs(want[i]! - v) > 0.004)) busy = true;
    }
    frame.setUniforms({
      u_cam: [x, y],
      u_pull: [b.jx.x * side, b.jy.x],
      u_turn: b.turn,
      u_waves: b.waves.map(([wx = 0, wy = 0, age = 9, size = 0]) => [wx, wy, age, age < 2 ? size : 0]),
      u_first: cards.u_first,
      u_cards: cards.u_cards,
      ...(b.light.length ? { u_light: [...b.light, 1] } : null),
    });
    if (!busy && dt > 0) setAwake(false);
  };

  const [dark, setDark] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setDark(parseFloat(getComputedStyle(el).getPropertyValue("--su-ball-dark")) || 0);
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", read);
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", read);
    };
  }, []);
  const uniforms = useMemo(
    () =>
      sheet && {
        u_sheet: sheet.canvas,
        u_middle: [box.w / 2, box.h / 2 - 6],
        u_radius: radius,
        u_card: card,
        u_side: side,
        u_dark: dark,
        u_back: "var(--su-ball-back)",
        u_empty: "var(--su-ball-empty)",
        u_shade: "var(--su-ball-shade)",
      },
    [sheet, box, radius, card, side, dark],
  );
  useEffect(() => {
    wake();
    shader.current?.render();
  }, [uniforms, wake]);
  const drawn = !grid && near && !!sheet && status === "ready" && radius > 0;

  /* ── Moving through the pictures ── */
  const go = (to: number) => {
    if (to === front || to < 0 || to >= count) return;
    if (index === undefined) setInner(to);
    onIndexChange?.(to);
  };
  const step = (by: number) => go((front + by + count) % count);
  const open = (at: number) => {
    const image = images[at];
    if (!image) return;
    setOpened(at);
    onOpen?.(image, at);
  };
  const splash = (x: number, y: number) => {
    const b = ball.current;
    if (!b || reduced) return;
    b.waves.reduce((a, w) => (w[2]! > a[2]! ? w : a)).splice(0, 4, x, y, 0, radius * 0.75);
    wake();
  };
  /** A key moved the picture in front: the focus goes with it. */
  const follow = useRef(false);
  useLayoutEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    buttons.current?.querySelector<HTMLElement>(`[data-item="${front}"]`)?.focus({ preventScroll: true });
  }, [front]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const by = e.key === "ArrowRight" ? side : e.key === "ArrowLeft" ? -side : e.key === "ArrowDown" ? 3 : e.key === "ArrowUp" ? -3 : 0;
    if ((!by && e.key !== "Home" && e.key !== "End") || drag.current) return;
    e.preventDefault();
    follow.current = true;
    if (e.key === "Home") go(0);
    else if (e.key === "End") go(count - 1);
    else go((((front + by) % count) + count) % count);
  };

  /* ── Rolling by hand ── */
  const drag = useRef<{ id: number; x: number; y: number; px: number; py: number; t: number; moved: boolean; from: { x: number; y: number } } | null>(null);
  const local = (e: PointerEvent) => {
    const el = stage.current!;
    const r = el.getBoundingClientRect();
    const k = r.width / (el.offsetWidth || 1) || 1;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, k };
  };
  /** Where on the ball a point is, in radii, or null beside it. */
  const onBall = (p: { x: number; y: number }) => {
    const [x, y] = [(p.x - box.w / 2) / radius, (p.y - box.h / 2 + 6) / radius];
    const r = Math.hypot(x, y);
    return r <= 1 ? { x, y, r } : null;
  };
  const finish = (keep: boolean, tap?: { x: number; y: number }, t = 0) => {
    const d = drag.current;
    const b = ball.current;
    if (!d || !b) return;
    drag.current = null;
    setHeld(false);
    setPassing(null);
    if (!keep) {
      roll(b.goal, false);
      return;
    }
    let to: Card;
    if (d.moved) {
      // It rolls on, and stops at the card it would have reached.
      if (t - d.t > 90) b.x.v = b.y.v = 0;
      const push = Math.min(3 / (Math.hypot(b.x.v, b.y.v) + 0.001), 0.24);
      to = nearest(b.x.x + b.x.v * push, b.y.x + b.y.v * push, count);
    } else {
      const p = tap && onBall(tap);
      if (!p) return;
      const far = ((p.r < 0.001 ? 1 : Math.asin(p.r) / p.r) * radius) / card;
      to = nearest(b.x.x + b.eye.x + p.x * far * side, b.y.x + b.eye.y + p.y * far, count);
      if (Math.hypot(to.x - b.goal.x, to.y - b.goal.y) < 0.01) return open(front);
    }
    roll(to, false);
    setFrontCard(to);
    go(to.item);
    // Asks for the picture in front again, in case the parent keeps the old one.
    setReleased((n) => n + 1);
  };
  // The focus may be anywhere while the ball is held: Escape, or leaving the window, puts it back.
  const drop = useRef(finish);
  useLayoutEffect(() => {
    drop.current = finish;
  });
  useEffect(() => {
    if (!held) return;
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      drop.current(false);
    };
    const leave = () => drop.current(false);
    window.addEventListener("keydown", key, true);
    window.addEventListener("blur", leave);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", leave);
    };
  }, [held]);
  // The pictures, or the ball, may go while it is held.
  const there = !grid && count > 0;
  useEffect(
    () => () => {
      drag.current = null;
      setHeld(false);
      setPassing(null);
    },
    [there],
  );
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const b = ball.current;
    if (e.button || drag.current || !b || !drawn) return;
    const p = local(e);
    if (!onBall(p)) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, t: e.timeStamp, moved: false, from: { x: b.x.x, y: b.y.x } };
    splash(p.x, p.y);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const b = ball.current;
    const d = drag.current;
    if (!b || !drawn) return;
    const p = local(e);
    if (!d) {
      if (e.pointerType === "touch" || reduced) return;
      const off = [p.x - box.w / 2, p.y - box.h / 2] as const;
      const much = 0.16 / Math.max(radius, Math.hypot(...off));
      Object.assign(b.eye, { tx: off[0] * much * side, ty: off[1] * much });
      return wake();
    }
    if (d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setHeld(true);
      Object.assign(b.eye, { tx: 0, ty: 0 });
    }
    const dx = (-(e.clientX - d.px) / p.k / card) * side;
    const dy = -(e.clientY - d.py) / p.k / card;
    const dt = Math.max((e.timeStamp - d.t) / 1000, 0.004);
    const old = Math.exp(-dt * 18);
    b.x = { x: b.x.x + dx, v: (dx / dt) * (1 - old) + b.x.v * old };
    b.y = { x: b.y.x + dy, v: (dy / dt) * (1 - old) + b.y.v * old };
    Object.assign(d, { px: e.clientX, py: e.clientY, t: e.timeStamp });
    setPassing(nearest(b.x.x, b.y.x, count).item);
    wake();
    if (reduced) shader.current?.render();
  };
  const rest = () => {
    if (ball.current) Object.assign(ball.current.eye, { tx: 0, ty: 0 });
    wake();
  };

  const change = () => {
    const next = grid ? "ball" : "grid";
    if (view === undefined) setMode(next);
    onViewChange?.(next);
  };

  /* A picture or a button that goes, or turns off, while it has the focus: the picture in front takes it. */
  const inside = useRef(false);
  const catchFocus = () => {
    const a = document.activeElement;
    if (!inside.current || (a !== document.body && a !== root.current && !a?.matches(":disabled"))) return;
    ((grid ? tiles : buttons).current?.querySelector<HTMLElement>(`[data-item="${front}"]`) ?? root.current)?.focus({ preventScroll: true });
  };
  // Twice: before the page is painted, and after the lightbox has closed.
  useLayoutEffect(catchFocus);
  useEffect(catchFocus);

  const image = images[shown];
  const missing = !grid && failed.has(shown);
  const origin = (at: number) => (grid ? tiles : buttons).current?.querySelector<HTMLElement>(`[data-item="${at}"]`) ?? null;
  const cover = Math.max(48, card);

  return (
    <section
      ref={root}
      aria-label={label}
      tabIndex={count ? undefined : -1}
      onFocus={() => {
        inside.current = true;
      }}
      onBlur={() => {
        inside.current = false;
      }}
      data-su-ball=""
      data-state={grid ? "grid" : drawn ? "ball" : "still"}
      style={style}
      className={cn(
        "relative isolate flex h-[34rem] w-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground",
        focusRing,
        "[--su-ball-back:color-mix(in_oklab,var(--foreground)_10%,var(--card))] [--su-ball-dark:0] [--su-ball-empty:color-mix(in_oklab,var(--foreground)_18%,var(--card))] [--su-ball-shade:color-mix(in_oklab,var(--foreground)_82%,var(--card))]",
        "dark:[--su-ball-back:color-mix(in_oklab,var(--card)_55%,black)] dark:[--su-ball-dark:1] dark:[--su-ball-empty:color-mix(in_oklab,var(--foreground)_16%,var(--card))] dark:[--su-ball-shade:black]",
        className,
      )}
    >
      {viewSwitch && count > 0 && !flat && (
        <button type="button" aria-label={grid ? t.toBall : t.toGrid} title={grid ? t.toBall : t.toGrid} onClick={change} className={cn(ROUND, "absolute end-3 top-3 z-[2]")}>
          <svg {...S}>{grid ? <path d="M13.5 8a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0ZM5 6.8A3.4 3.4 0 0 1 7 4.9" /> : <path d="M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z" />}</svg>
        </button>
      )}

      {!count ? (
        <p className="m-auto text-[14px] text-muted-foreground">{t.empty}</p>
      ) : grid ? (
        <ul ref={tiles} aria-label={label} className={cn("m-0 grid min-h-0 flex-1 list-none auto-rows-max grid-cols-[repeat(auto-fill,minmax(min(9.5rem,40%),1fr))] gap-2.5 overflow-y-auto overscroll-contain p-3 motion-safe:animate-[su-ball-in_260ms_var(--su-ease-out)]", viewSwitch && !flat && "pt-16")}>
          {images.map((im, i) => (
            <li key={im.id}>
              <button type="button" data-item={i} aria-haspopup="dialog" aria-label={im.alt} onClick={() => (go(i), open(i))} className={cn("group/tile block aspect-3/2 w-full cursor-pointer overflow-hidden rounded-lg border bg-muted", focusRing)}>
                <GridTile image={im} missing={t.missing} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div
            ref={stage}
            role="group"
            aria-label={label}
            aria-describedby={`${id}-hint`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => drag.current?.id === e.pointerId && finish(true, local(e), e.timeStamp)}
            onPointerCancel={() => finish(false)}
            onLostPointerCapture={() => finish(false)}
            onPointerLeave={rest}
            onKeyDown={onKeyDown}
            className={cn("relative min-h-0 flex-1 touch-pan-y select-none [-webkit-tap-highlight-color:transparent]", held ? "cursor-grabbing" : "cursor-grab")}
          >
            {/* The still ball: for the first paint, and while the GPU is away. */}
            <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 grid place-items-center pb-3 [container-type:size] transition-opacity duration-300 motion-reduce:transition-none", drawn && "opacity-0")}>
              <div className="relative size-[min(86cqw,82cqh)] overflow-hidden rounded-full bg-(--su-ball-empty) shadow-[0_24px_40px_-20px_var(--su-ball-shade)]">
                {images[front] && <img src={images[front].thumb ?? images[front].src} alt="" draggable={false} className="size-full object-cover" />}
                <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_50%,transparent_58%,color-mix(in_oklab,black_46%,transparent)),radial-gradient(40%_26%_at_32%_16%,color-mix(in_oklab,white_55%,transparent),transparent)]" />
              </div>
            </div>
            {uniforms && near && radius > 0 && (
              <ShaderCanvas
                ref={shader}
                fragment={BALL_FRAGMENT}
                uniforms={uniforms}
                mipmaps={["u_sheet"]}
                maxPixelCount={1_800_000}
                paused={!awake}
                onFrame={onFrame}
                onStatus={setStatus}
                className="pointer-events-none !absolute inset-0 [&>div]:!duration-300"
              />
            )}
            <ul
              ref={buttons}
              style={radius ? { width: 2 * radius, height: 2 * radius } : undefined}
              // The ring of the focus goes round the whole ball, not round the one picture.
              className="pointer-events-none absolute top-[calc(50%-6px)] left-1/2 m-0 size-3/4 -translate-1/2 list-none rounded-full p-0 outline-ring has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4"
            >
              {images.map((im, i) => (
                <li key={im.id}>
                  <button
                    type="button"
                    data-item={i}
                    tabIndex={i === front ? 0 : -1}
                    aria-haspopup="dialog"
                    aria-current={i === front || undefined}
                    aria-label={im.alt}
                    onClick={() => (go(i), open(i))}
                    onFocus={() => go(i)}
                    // In the middle of the ball, as large as its picture there.
                    style={i === front ? { width: cover * (frontCard?.w ?? 1.5), height: cover } : undefined}
                    className={cn(i === front ? "absolute top-1/2 left-1/2 -translate-1/2 rounded-xl outline-none" : "sr-only")}
                  />
                </li>
              ))}
            </ul>
          </div>
          <p id={`${id}-hint`} className="sr-only">
            {t.hint}
          </p>
          <div className="flex items-center gap-3 px-4 pb-4 sm:px-6 sm:pb-5">
            <button type="button" aria-label={t.previous} disabled={count < 2} onClick={() => step(-1)} className={cn(ROUND, "disabled:opacity-40")}>
              <svg {...S} className="rtl:-scale-x-100">
                <path d="M10 3.5 5.5 8l4.5 4.5" />
              </svg>
            </button>
            <div className="min-w-0 flex-1 text-center">
              <SwapText value={shown} className="block">
                <span className="block truncate text-[15px] font-medium">{image?.caption ?? image?.alt}</span>
              </SwapText>
              <span className="block text-[13px] text-muted-foreground tabular-nums">
                {t.place(shown + 1, count)}
                {missing && ` · ${t.missing}`}
              </span>
            </div>
            <button type="button" aria-label={t.next} disabled={count < 2} onClick={() => step(1)} className={cn(ROUND, "disabled:opacity-40")}>
              <svg {...S} className="rtl:-scale-x-100">
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </button>
          </div>
        </>
      )}
      <p role="status" className="sr-only">
        {!grid && images[front] ? `${images[front].alt}, ${t.place(front + 1, count)}${failed.has(front) ? `. ${t.missing}` : ""}` : ""}
      </p>
      <Lightbox
        images={images}
        index={opened !== null && opened < count ? opened : null}
        onIndexChange={(at) => {
          setOpened(at);
          if (at !== null) go(at);
        }}
        gestures
        getOrigin={origin}
      />
    </section>
  );
}

export default GlassBallGallery;
