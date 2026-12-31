"use client";
/** @registry name="stretch-number" type="ui" title="Stretch Number" description="A number input you pull by the number itself. The digits get wider as the value grows and bend from one into the next; beyond the limit they strain, glow and spring back. Currencies, units, percentages and decimals by locale, arrow keys, and a text field for typing." */
/* Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/stretch-number.tsx at f353814.
   Rewritten for some-uiux: drawn in SVG with the theme's own colours; formats, separators, decimals and minus; any step;
   typing; right-to-left; a cancelled pull puts the value back. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { DIGIT, digitLine, isLoop, nearestWay, pointAt, POINTS, reach, type Way } from "./stretch-digits";
import { drawNumber, makeFormat, readNumber, snap, type Drawn, type Glyph } from "./stretch-number-utils";

export interface StretchNumberLabels {
  /** Names the button that opens the field. Default "Type a number". */
  type: string;
  /** Shown when what was typed is no number. */
  invalid: (min: string, max: string) => string;
}
const LABELS: StretchNumberLabels = {
  type: "Type a number",
  invalid: (min, max) => `Type a number from ${min} to ${max}.`,
};

export interface StretchNumberProps {
  /** The words over the number, and its accessible name. */
  label: ReactNode;
  value?: number;
  defaultValue?: number;
  /** Every new number, also while pulling. */
  onValueChange?: (value: number) => void;
  /** Once per change that is finished: let go, a key, a typed number. */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** BCP 47 locale of the format. Set it, so the server and the browser write the same number. Default "en-US". */
  locale?: string;
  /** Any Intl.NumberFormat options: `{ style: "currency", currency: "EUR" }`, `{ style: "unit", unit: "kilometer" }`, `{ style: "percent" }`. */
  format?: Intl.NumberFormatOptions;
  /** The colour it takes on beyond its limit. Default the theme's fifth chart colour. */
  glow?: string;
  disabled?: boolean;
  /** Sends the number with a form. */
  name?: string;
  labels?: Partial<StretchNumberLabels>;
  className?: string;
}

const clamp = (n: number, low = 0, high = 1) => Math.min(Math.max(n, low), high);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const NS = "http://www.w3.org/2000/svg";

/** A glyph on the screen. `x` is its far side, counted from the side that stays put. */
interface Slot extends Glyph {
  drawn: number;
  way: Way;
  shape: Float32Array;
  share: number;
  x: number;
  v: number;
  leaving: boolean;
  g: SVGGElement;
  path: SVGPathElement;
}
interface Scene {
  drawn: Drawn;
  /** 0 to 1: where the value is between the limits. */
  part: number;
  /** The most glyphs the number can have. */
  longest: Glyph[];
}
/** The size of a currency or a unit, as a share of the height. */
const AFFIX = 0.36;
/** Separators keep their width: a share of the height. */
const FIXED: Record<string, number> = { point: 0.2, comma: 0.2, quote: 0.17, space: 0.1 };

/** Draws the number and moves it. `read` gives the newest scene; everything else is measured here. */
function createStretch(field: HTMLElement, read: () => Scene) {
  const one = <T extends Element>(name: string) => field.querySelector<T>(`[data-${name}]`)!;
  const [glyphs, ticksOn, ticksOff] = [one<SVGGElement>("glyphs"), one<SVGPathElement>("on"), one<SVGPathElement>("off")];
  const [before, after] = [one<HTMLElement>("before"), one<HTMLElement>("after")];
  let slots: Slot[] = [];
  let [W, H, k, total, lead, small, side] = [0, 0, 1, 0, 0, 60, 0];
  let [edge, v, lean, vLean, body, vBody, hot, kick, wave, vWave] = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0];
  let hand: { u: number; du: number } | null = null;
  let over = false;
  let [raf, last, still] = [0, 0, 0];
  let [first, opened, seen] = [true, false, false];
  let rtl = false;

  const fixed = (g: Glyph) => (FIXED[g.kind] ?? 0) * H;
  const weight = (g: Glyph) => (g.kind === "minus" ? 0.5 : FIXED[g.kind] ? 0 : g.digit === 1 ? mix(0.62, 0.4, clamp(((edge - small) / (W - small || 1)) * 1.2)) : 1);

  const measure = () => {
    total = field.clientWidth;
    H = one<SVGSVGElement>("stage").clientHeight;
    if (!total || !H) return false;
    rtl = getComputedStyle(field).direction === "rtl";
    k = H / DIGIT.tall;
    const [near, far] = rtl ? [after, before] : [before, after];
    // A long unit gets smaller before the digits run out of room.
    for (const el of [before, after]) el.style.fontSize = `${H * AFFIX}px`;
    const wide = before.offsetWidth + after.offsetWidth;
    if (wide > total * 0.4) for (const el of [before, after]) el.style.fontSize = `${Math.max(11, (H * AFFIX * total * 0.4) / wide)}px`;
    const room = (el: HTMLElement) => (el.textContent ? el.offsetWidth + H * 0.07 : 0);
    lead = room(near);
    W = Math.max(40, total - lead - room(far));
    const { longest } = read();
    const least = longest.reduce((sum, g) => sum + (FIXED[g.kind] ? fixed(g) : 34 * k * (g.kind === "minus" ? 0.6 : 1)), 0);
    small = Math.min(Math.max(74 * k, W * 0.14, least), W * 0.7);
    // Past the end it has the air beside it, and never makes the page wider.
    const spot = field.getBoundingClientRect();
    const beside = rtl ? spot.left : document.documentElement.clientWidth - spot.right;
    side = clamp(beside / layoutScale(field).x - 10, 4, 110);
    return true;
  };

  const slotFor = (g: Glyph): Slot => {
    const el = document.createElementNS(NS, "g");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    el.append(path);
    glyphs.append(el);
    return { ...g, drawn: g.digit, way: { back: false, from: 0 }, shape: digitLine(g.digit, 60, DIGIT.tall, 14, 18), share: 0, x: -1, v: 0, leaving: false, g: el, path };
  };

  const move = (dt: number, calm: boolean) => {
    const { part, drawn } = read();
    let to = mix(small, W, part);
    if (hand) {
      const want = hand.u - hand.du;
      // Past the end it still gives way, but less and less.
      const give = (n: number, room: number) => room * (1 - Math.exp(-n / 210));
      to = want > W ? W + give(want - W, side) : want < small ? small - give(small - want, 14 * k) : want;
    } else if (over) to += 5;
    if (calm) to = clamp(to, small, W);
    const old = v;
    const [stiff, drag] = hand ? [1100, 56] : [230, 15.5];
    v += ((to - edge) * stiff - v * drag) * dt + kick;
    kick = 0;
    edge += v * dt;
    if (calm) [edge, v] = [to, 0];
    // It leans back when it is pulled, and forward when that stops.
    const push = clamp((v - old) / dt / 26000, -0.5, 0.5);
    vLean += ((clamp(-v / 10000, -0.17, 0.17) - push * 0.2 - lean) * 260 - vLean * 21) * dt;
    lean = calm ? 0 : lean + vLean * dt;
    // Long is thin, short is fat.
    const long = edge > W ? edge / W : edge < small ? Math.max(0.2, edge / small) : 1;
    vBody += ((long > 1 ? 1 / long ** 1.8 : 1 / long ** 0.5) - body) * 420 * dt - vBody * 22 * dt;
    body = calm ? 1 : body + vBody * dt;
    const strain = clamp((edge - W - 6) / Math.max(side * 0.7, 10));
    hot = calm ? 0 : hot + (strain - hot) * (1 - Math.exp(-dt * (strain > hot ? 16 : 9)));
    vWave += ((edge - wave) * 420 - vWave * 24) * dt;
    wave = calm ? edge : wave + vWave * dt;
    if (calm) [vLean, vBody, vWave] = [0, 0, 0];

    for (const g of drawn.glyphs) {
      const has = slots.find((s) => s.key === g.key);
      if (has) {
        has.digit = g.digit;
        has.kind = g.kind;
        has.leaving = false;
      }
      else slots.push(slotFor(g));
    }
    // In the order of the number; one on its way out stays beside the neighbour it had.
    const order = new Map(drawn.glyphs.map((g, i) => [g.key, i]));
    for (const s of slots) if (!order.has(s.key)) s.leaving = true;
    const rank = (key: string): number => (key === "minus" ? 1e6 : key[0] === "i" ? Number(key.slice(1)) * 2 + 10 : key[0] === "g" ? Number(key.slice(1)) * 2 + 9 : key === "dot" ? 0 : -1 - Number(key.slice(1)));
    slots.sort((a, b) => (rank(b.key) - rank(a.key)) * (rtl ? -1 : 1));
    for (const s of slots) {
      const goal = s.leaving ? 0 : FIXED[s.kind] ? 1 : weight(s);
      s.share = calm ? goal : s.share + (goal - s.share) * (1 - Math.exp(-dt * 13));
    }
    slots = slots.filter((s) => {
      if (!s.leaving || s.share > 0.02) return true;
      s.g.remove();
      return false;
    });
    // Each glyph pulls the next one, so a tug runs through the whole number.
    const stiffs = slots.reduce((sum, s) => sum + (FIXED[s.kind] ? fixed(s) * s.share : 0), 0);
    const all = slots.reduce((sum, s) => sum + (FIXED[s.kind] ? 0 : s.share), 0) || 1;
    const free = Math.max(1, edge - stiffs);
    let at = 0;
    slots.forEach((s, i) => {
      const wide = FIXED[s.kind] ? fixed(s) * s.share : (s.share / all) * free;
      at += wide;
      const want = at;
      if (calm || s.x < 0 || i === slots.length - 1) [s.x, s.v] = [want, 0];
      else {
        s.v += ((want - s.x) * 300 - s.v * 19) * dt;
        // But never so much that a glyph is crushed.
        const loose = (Math.min(s.share, 1) / all) * free * 0.26;
        s.x = clamp(s.x + s.v * dt, want - loose, want + loose);
      }
    });
    if (first && !opened && !calm) {
      // The first time it opens like a yawn.
      for (const s of slots) s.x *= small / edge;
      edge = wave = small;
      opened = true;
    }
    first = false;
  };

  const paint = (dt: number, calm: boolean) => {
    const high = H * mix(1, body, 0.3);
    const heavy = clamp(body, 0.45, 1.2);
    const far = lead + edge;
    // It stands on the ground whatever happens. In a right-to-left page the far side is the left one.
    const origin = rtl ? total - far : lead;
    // Behind a currency there is no room to lean back.
    const tilt = lead ? Math.max(lean, -0.05) : lean;
    glyphs.setAttribute("transform", `translate(${origin.toFixed(2)} ${H.toFixed(2)}) matrix(1 0 ${(rtl ? tilt : -tilt).toFixed(4)} 1 0 0) translate(0 ${(-high).toFixed(2)})`);
    let from = 0;
    slots.forEach((s, i) => {
      const start = i ? Math.max(from, 0) + DIGIT.gap * k * clamp(slots[i - 1]!.share * 2) : 0;
      const wide = s.x - start;
      from = s.x;
      const x0 = rtl ? edge - s.x : start;
      s.g.style.opacity = s.leaving ? String(clamp(s.share * 1.6 - 0.3)) : "";
      const warm = hot < 0.004 ? 0 : clamp(hot * 2.4 - (1 - s.x / Math.max(1, edge)) * 1.3);
      s.path.style.color = warm ? `color-mix(in oklab, var(--su-stretch-glow) ${(warm * 100).toFixed(1)}%, currentColor)` : "";
      if (wide < 9 * k || s.kind === "space") return s.path.setAttribute("d", "");
      const thick = DIGIT.stem * heavy * k;
      if (FIXED[s.kind]) {
        const dot = Math.min(thick * 0.72, Math.max(1, wide));
        const foot = high - dot;
        s.g.removeAttribute("transform");
        s.path.setAttribute("fill", "currentColor");
        s.path.setAttribute("stroke-width", "0");
        const tail = `h${dot}v${dot}l${-dot * 0.5} ${dot * 0.55}h${-dot * 0.42}l${dot * 0.3} ${-dot * 0.55}h${-dot * 0.38}z`;
        s.path.setAttribute("d", s.kind === "point" ? `M${x0} ${foot}h${dot}v${dot}h${-dot}z` : `M${x0} ${s.kind === "quote" ? 0 : foot}${tail}`);
        return;
      }
      if (s.kind === "minus") {
        s.g.removeAttribute("transform");
        s.path.setAttribute("stroke-width", (DIGIT.bar * heavy * k).toFixed(2));
        s.path.setAttribute("d", `M${x0} ${high * 0.52}h${wide}`);
        return;
      }
      const stem = Math.min(thick, wide * (s.digit === 1 ? 0.5 : 0.37));
      const bar = Math.min(DIGIT.bar * heavy * k, stem * 0.92);
      const w = Math.max(wide - stem, 1);
      const h = high - bar;
      const goal = digitLine(s.digit, w, h, bar / 2, stem / 2);
      const { shape } = s;
      if (s.drawn !== s.digit) {
        s.way = nearestWay(shape, goal, s.digit);
        s.drawn = s.digit;
      }
      const q = calm ? 1 : 1 - Math.exp(-dt * 25);
      for (let i = 0; i < POINTS; i++) {
        const g = pointAt(i, s.digit, s.way) * 2;
        shape[i * 2] = shape[i * 2]! + (goal[g]! - shape[i * 2]!) * q;
        shape[i * 2 + 1] = shape[i * 2 + 1]! + (goal[g + 1]! - shape[i * 2 + 1]!) * q;
      }
      // Halfway between two digits it would get smaller, so it always fills its place.
      const [sx, sw] = reach(shape, 0);
      const [sy, sh] = reach(shape, 1);
      const [gx, gw] = reach(goal, 0);
      const [gy, gh] = reach(goal, 1);
      // The pen is wider than it is high, so stems get heavy and bars stay light.
      const pen = stem / bar;
      s.g.setAttribute("transform", `translate(${(x0 + stem / 2).toFixed(2)} ${(bar / 2).toFixed(2)}) scale(${pen.toFixed(4)} 1)`);
      s.path.setAttribute("stroke-width", bar.toFixed(2));
      let d = "";
      // 0 and 8 have no ends, so the last point goes over the first one.
      for (let i = 0; i < POINTS + (isLoop(s.digit) ? 1 : 0); i++) {
        const j = (i < POINTS ? i : 1) * 2;
        const x = ((gx + ((shape[j]! - sx) / sw) * gw) * w) / pen;
        const y = (gy + ((shape[j + 1]! - sy) / sh) * gh) * h;
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      s.path.setAttribute("d", d);
    });
    const [near, away] = rtl ? [after, before] : [before, after];
    near.style.transform = "";
    away.style.transform = `translateX(${((far + (away.textContent ? H * 0.07 : 0)) * (rtl ? -1 : 1)).toFixed(2)}px)`;
    // A small scale. It stands up where the number ends, and that runs along like a wave.
    const many = Math.max(8, Math.round(W / 14));
    let [on, off] = ["", ""];
    for (let i = 0; i <= many; i++) {
      const u = (i / many) * W;
      const rise = Math.exp(-(((u - Math.min(wave, W)) / 26) ** 2));
      const x = rtl ? total - lead - u : lead + u;
      const line = `M${x.toFixed(1)} 0v${(6 + 9 * rise).toFixed(1)}`;
      if (u <= edge) on += line;
      else off += line;
    }
    ticksOn.setAttribute("d", on);
    ticksOff.setAttribute("d", off);
    ticksOn.style.stroke = hot > 0.004 ? `color-mix(in oklab, var(--su-stretch-glow) ${(hot * 100).toFixed(1)}%, currentColor)` : "";
  };

  const tick = (time: number) => {
    raf = 0;
    if (!seen || !W) return;
    // The page can turn around without a new width.
    if (!last && (getComputedStyle(field).direction === "rtl") !== rtl) settle();
    const calm = prefersReducedMotion();
    const dt = clamp(last ? (time - last) / 1000 : 0.016, 0.001, 0.05);
    last = time;
    const parts = Math.ceil(dt / 0.004);
    for (let i = 0; i < parts; i++) move(dt / parts, calm);
    paint(dt, calm);
    const loose = slots.reduce((sum, s) => sum + Math.abs(s.v) + Math.abs(s.share - (s.leaving ? 0 : FIXED[s.kind] ? 1 : weight(s))) * 90, 0);
    const speed = Math.abs(v) + Math.abs(vWave) + loose + (Math.abs(vLean) + Math.abs(vBody) + hot) * 60;
    still = speed > 1.5 ? 0 : still + dt;
    if (calm || still > 0.12) last = 0;
    else raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    still = 0;
    if (!raf && seen) raf = requestAnimationFrame(tick);
  };
  /** Another width, another format: everything where it belongs, at once. */
  const settle = () => {
    if (!measure()) return;
    [v, vLean, vBody, vWave, lean, hot] = [0, 0, 0, 0, 0, 0];
    move(0.016, true);
    paint(9, true);
    field.setAttribute("data-ready", "");
  };

  /** Where a pointer is, from the side that stays put. */
  const spot = (e: { clientX: number }) => {
    const r = field.getBoundingClientRect();
    const x = (e.clientX - r.left) / layoutScale(field).x;
    return (rtl ? total - x : x) - lead;
  };
  settle();
  const eye = new IntersectionObserver(([entry]) => {
    seen = !!entry?.isIntersecting;
    last = 0;
    if (seen && !opened && !prefersReducedMotion()) first = true;
    if (seen) wake();
  });
  eye.observe(field);
  let width = field.clientWidth;
  const size = new ResizeObserver(() => {
    if (field.clientWidth === width) return;
    width = field.clientWidth;
    settle();
  });
  size.observe(field);
  // A page that is turned around keeps its width.
  const turned = new MutationObserver(wake);
  turned.observe(document.documentElement, { attributeFilter: ["dir"] });
  return {
    wake,
    settle,
    spot,
    /** Whether a press there takes hold of the number, and not the empty scale behind it. */
    holds: (u: number) => u < edge + 24,
    partAt: (u: number) => clamp((u - small) / (W - small || 1)),
    take(u: number) {
      hand = { u, du: u < edge + 24 ? u - edge : 0 };
      wake();
      return hand.du;
    },
    drag(u: number) {
      if (hand) hand.u = u;
      wake();
    },
    drop() {
      hand = null;
      wake();
    },
    hover(is: boolean) {
      if (over === is) return;
      over = is;
      wake();
    },
    /** A knock against a limit. */
    knock(dir: 1 | -1) {
      if (prefersReducedMotion()) return;
      kick = dir > 0 ? 260 + side * 7 : -240 * k;
      wake();
    },
    stop() {
      cancelAnimationFrame(raf);
      eye.disconnect();
      size.disconnect();
      turned.disconnect();
      for (const s of slots) s.g.remove();
      slots = [];
    },
  };
}

const PENCIL = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.8 2.7l2.5 2.5L5.500 13l-3.200.7.7-3.200zM9.200 4.300l2.500 2.500" />
  </svg>
);

/** A number to pull on. */
export function StretchNumber({ label, value, defaultValue, onValueChange, onValueCommit, min = 0, max = 100, step = 1, locale = "en-US", format, glow, disabled = false, name, labels, className }: StretchNumberProps) {
  const id = useId();
  const t = { ...LABELS, ...labels };
  const top = Math.max(min, max);
  const grid = step > 0 ? step : 1;
  const [own, setOwn] = useState(defaultValue ?? min);
  const raw = value ?? own;
  const now = Number.isFinite(raw) ? Math.min(top, Math.max(min, raw)) : min;
  const kind = JSON.stringify(format ?? null);
  const f = useMemo(() => makeFormat(locale, format, grid, min), [locale, kind, grid, min]); // eslint-disable-line react-hooks/exhaustive-deps
  const drawn = useMemo(() => drawNumber(f, now), [f, now]);
  const [low, high] = useMemo(() => [drawNumber(f, min), drawNumber(f, top)], [f, min, top]);
  const scene: Scene = { drawn, part: top > min ? (now - min) / (top - min) : 0, longest: low.glyphs.length > high.glyphs.length ? low.glyphs : high.glyphs };

  const latest = useRef(scene);
  const nowRef = useRef(now);
  useLayoutEffect(() => {
    latest.current = scene;
    nowRef.current = now;
  });
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const stretch = useRef<ReturnType<typeof createStretch> | null>(null);
  const [typing, setTyping] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  /** A pull: the value it began with, the pointer, and whether a finger has moved enough to mean it. */
  const pull = useRef<{ id: number; from: number; u: number; on: boolean; du: number } | null>(null);

  useLayoutEffect(() => {
    const s = createStretch(field.current!, () => latest.current);
    stretch.current = s;
    return () => {
      s.stop();
      stretch.current = null;
    };
  }, []);
  const around = `${drawn.before}|${drawn.after}`;
  // New room for the digits: another unit, another range, a late font.
  useLayoutEffect(() => stretch.current?.settle(), [around, low.text, high.text]);
  useEffect(() => stretch.current?.wake(), [now]);
  useEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => live && stretch.current?.settle());
    return () => {
      live = false;
    };
  }, []);

  /** Asks for a number and says which one was asked for. `exact`: one it had before, on the grid or not. */
  const set = (n: number, exact = false) => {
    const next = exact ? n : snap(n, min, top, grid);
    if (next === nowRef.current) return next;
    if (value === undefined) {
      setOwn(next);
      nowRef.current = next;
    }
    onValueChange?.(next);
    return next;
  };
  const asked = useRef(now);
  const done = useRef(onValueCommit);
  useEffect(() => {
    done.current = onValueCommit;
  });
  const owed = useRef(0);
  /** After the page has answered: a number it refused is not a finished change. A page that is slow to answer gets a moment. */
  const commit = (from: number, to: number) => {
    const turn = ++owed.current;
    const say = () => {
      if (turn === owed.current && nowRef.current !== from) done.current?.(nowRef.current);
    };
    setTimeout(() => (nowRef.current === to ? say() : setTimeout(say, 300)), 0);
  };

  const release = (keep: boolean) => {
    const p = pull.current;
    if (!p) return;
    pull.current = null;
    stretch.current?.drop();
    if (!p.on) return;
    if (!keep) {
      if (asked.current !== p.from) set(p.from, true);
    } else if (asked.current !== p.from) commit(p.from, asked.current);
  };
  const cancel = useRef(release);
  useEffect(() => {
    cancel.current = release;
  });
  useEffect(() => {
    if (disabled) cancel.current(false);
  }, [disabled]);
  useEffect(() => {
    const away = () => cancel.current(false);
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || !pull.current) return;
      e.preventDefault();
      e.stopPropagation();
      away();
    };
    window.addEventListener("blur", away);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("blur", away);
      window.removeEventListener("keydown", key, true);
    };
  }, []);

  const follow = (u: number) => {
    const p = pull.current;
    const s = stretch.current;
    if (!p || !s) return;
    s.drag(u);
    asked.current = set(min + s.partAt(u - p.du) * (top - min));
  };
  const begin = (u: number) => {
    const p = pull.current!;
    const s = stretch.current!;
    p.on = true;
    asked.current = p.from;
    // Wherever the number is taken, it is its far side that is pulled. Beside it, it comes to the hand.
    p.du = s.take(u);
    if (!p.du) follow(u);
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || pull.current || typing !== null || !stretch.current) return;
    const u = stretch.current.spot(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    pull.current = { id: e.pointerId, from: nowRef.current, u, on: false, du: 0 };
    if (e.pointerType !== "touch") begin(u);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = stretch.current;
    if (!s) return;
    const p = pull.current;
    if (!p) return void (e.pointerType !== "touch" && !disabled && s.hover(true));
    if (e.pointerId !== p.id) return;
    const u = s.spot(e);
    // A finger may only want to scroll the page.
    if (!p.on && Math.abs(u - p.u) > 4) begin(p.u);
    if (p.on) follow(u);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const p = pull.current;
    if (!p || p.id !== e.pointerId) return;
    // Only a tap beside the number: it goes there.
    if (!p.on && !stretch.current!.holds(p.u)) begin(p.u);
    release(true);
  };

  /** Only of the finger that pulls: a second one comes and goes. */
  const onLost = (e: PointerEvent<HTMLDivElement>) => {
    if (pull.current?.id === e.pointerId) release(false);
  };

  /** `text` is the number as it stands, or the first key of a new one. */
  const open = (text: string, first = false) => {
    release(false);
    setBad(false);
    begun.current = first;
    setTyping(text);
  };
  const begun = useRef(false);
  useLayoutEffect(() => {
    const el = input.current;
    if (typing === null || !el || document.activeElement === el) return;
    el.focus({ preventScroll: true });
    if (!begun.current) el.select();
  }, [typing]);
  const close = (back: boolean) => {
    setTyping(null);
    setBad(false);
    if (back) requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };
  const accept = (back: boolean) => {
    if (typing === null) return;
    const n = readNumber(typing, f);
    if (n === null) {
      if (back) {
        setBad(true);
        input.current?.select();
      } else close(false);
      return;
    }
    const was = nowRef.current;
    const next = set(n);
    if (next !== was) commit(was, next);
    close(back);
    if (n > top) stretch.current?.knock(1);
    if (n < min) stretch.current?.knock(-1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || e.altKey || e.ctrlKey || e.metaKey || pull.current) return;
    if (e.key === "Enter" || /^[\d.,-]$/.test(e.key)) {
      e.preventDefault();
      return e.key === "Enter" ? open(plain(now)) : open(e.key, true);
    }
    const flip = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const far = Math.max(grid, Math.round((top - min) / 10 / grid) * grid);
    const by: Record<string, number> = { ArrowUp: grid, ArrowDown: -grid, ArrowRight: grid * flip, ArrowLeft: -grid * flip, PageUp: far, PageDown: -far };
    const from = nowRef.current;
    const to = e.key === "Home" ? min : e.key === "End" ? top : by[e.key] !== undefined ? from + by[e.key]! : null;
    if (to === null) return;
    e.preventDefault();
    // At the end it gives way a little and comes back.
    if (to > top && from === top) stretch.current?.knock(1);
    if (to < min && from === min) stretch.current?.knock(-1);
    const next = set(to);
    if (next !== from) commit(from, next);
  };
  /** The number as it is typed: no currency, no unit, no groups. */
  const plain = (n: number) => {
    const o = f.resolvedOptions();
    return new Intl.NumberFormat(locale, { useGrouping: false, numberingSystem: "latn", minimumFractionDigits: 0, maximumFractionDigits: Math.max(o.maximumFractionDigits ?? 0, 0) }).format(o.style === "percent" ? n * 100 : n);
  };

  // A currency hangs from the top of the digits, a unit stands on their ground.
  const affix = "pointer-events-none absolute leading-none font-extrabold tracking-[-0.03em] whitespace-pre select-none";
  return (
    <div data-slot="stretch-number" className={cn("@container w-full min-w-0", disabled && "opacity-50", className)} style={{ "--su-stretch-glow": glow ?? "var(--chart-5)", "--su-stretch-h": "clamp(72px, 25cqi, 148px)" } as CSSProperties}>
      <div className="mb-4 flex min-h-8 items-center justify-between gap-3">
        <span id={`${id}-label`} className="min-w-0 text-[14.5px] leading-snug font-medium text-pretty">
          {label}
        </span>
        <Button variant="ghost" size="sm" disabled={disabled} aria-label={t.type} aria-describedby={`${id}-label`} aria-expanded={typing !== null} icon={PENCIL} className="-me-1.5 pointer-coarse:size-10" onPointerDown={(e) => typing !== null && e.preventDefault()} onClick={() => (typing === null ? open(plain(now)) : accept(true))} />
      </div>
      <div className="relative">
        <div
          ref={field}
          role="slider"
          tabIndex={disabled || typing !== null ? -1 : 0}
          aria-labelledby={`${id}-label`}
          aria-valuemin={min}
          aria-valuemax={top}
          aria-valuenow={now}
          aria-valuetext={drawn.text}
          aria-disabled={disabled || undefined}
          aria-hidden={typing !== null || undefined}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onLost}
          onLostPointerCapture={onLost}
          onPointerLeave={() => stretch.current?.hover(false)}
          onDoubleClick={() => !disabled && open(plain(now))}
          onKeyDown={onKeyDown}
          className={cn(
            "relative rounded-[8px] opacity-0 transition-opacity duration-(--su-dur) select-none data-ready:opacity-100 motion-reduce:transition-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]",
            disabled ? "cursor-not-allowed" : "cursor-ew-resize touch-pan-y",
            focusRing,
            "focus-visible:outline-offset-4",
            typing !== null && "invisible",
          )}
        >
          <svg data-stage="" aria-hidden="true" className="block h-(--su-stretch-h) w-full overflow-visible" strokeLinejoin="miter" strokeMiterlimit={1.7}>
            <g data-glyphs="" />
          </svg>
          <span data-before="" aria-hidden="true" className={cn(affix, "top-[-0.14em] start-0")}>
            <bdi>{drawn.before}</bdi>
          </span>
          <span data-after="" aria-hidden="true" className={cn(affix, "start-0")} style={{ top: "calc(var(--su-stretch-h) - 0.86em)" }}>
            <bdi>{drawn.after}</bdi>
          </span>
          <svg aria-hidden="true" className="mt-4 block h-[15px] w-full overflow-visible" strokeWidth="2" strokeLinecap="round" fill="none">
            <path data-off="" stroke="currentColor" className="opacity-20" />
            <path data-on="" stroke="currentColor" className="opacity-65" />
          </svg>
        </div>
        {typing !== null && (
          <input
            ref={input}
            value={typing}
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            aria-labelledby={`${id}-label`}
            aria-invalid={bad || undefined}
            aria-describedby={bad ? `${id}-bad` : undefined}
            dir="ltr"
            onChange={(e) => {
              setTyping(e.target.value);
              setBad(false);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter") {
                e.preventDefault();
                accept(true);
              } else if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                close(true);
              }
            }}
            onBlur={() => accept(false)}
            className="absolute inset-x-0 top-0 h-(--su-stretch-h) w-full min-w-0 border-0 border-b-2 border-foreground bg-transparent p-0 font-extrabold tracking-[-0.04em] tabular-nums outline-none aria-invalid:border-destructive text-start rtl:text-end"
            style={{ fontSize: "calc(var(--su-stretch-h) * 0.72)", lineHeight: 1 }}
          />
        )}
      </div>
      <div className="mt-2 flex min-h-5 justify-between gap-4 text-[12.5px] leading-5 text-muted-foreground tabular-nums">
        {bad ? (
          <p id={`${id}-bad`} role="alert" className="text-destructive">
            {t.invalid(low.text, high.text)}
          </p>
        ) : (
          <>
            <span aria-hidden="true" dir="auto">
              {low.text}
            </span>
            <span aria-hidden="true" dir="auto">
              {high.text}
            </span>
          </>
        )}
      </div>
      {name && <input type="hidden" name={name} value={now} disabled={disabled} />}
    </div>
  );
}

export default StretchNumber;
