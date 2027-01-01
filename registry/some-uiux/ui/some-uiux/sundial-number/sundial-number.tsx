"use client";
/** @registry name="sundial-number" type="ui" title="Sundial Number" description="A number with a dial under it, and its shadow spells another number: the forecast. Drag the shadow round the dial, or press the arrow keys, to read it stop by stop; a doubtful value has a blurred shadow, and an empty one turns the card dark. Any number format, and every forecast value as text." */

/**
 * SundialNumber. The number is ordinary text in an SVG that scales with its box. Its shadow is a second number, drawn
 * by one shader from distance fields (see sundial-shadow.ts) over the whole card, only while something moves. A spring
 * carries the shadow between the hours, so it passes through every value on the way. Until the first frame, and without
 * WebGL2, the shadow is the same text skewed onto the floor in SVG.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";
import { createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import { ShaderCanvas, type ShaderCanvasHandle, type ShaderStatus } from "../shader-canvas/shader-canvas";
import { DIAL, makeSheet, REACH, SHADOW_FRAGMENT, TURN, type ShadowSheet } from "./sundial-shadow";

export interface SundialPoint {
  /** The moment, as people read it: "Now", "3 PM", "Thursday". */
  label: string;
  value: number;
  /** How far off the value may be, in its own unit. Shown as "± 4", and softens the shadow. */
  spread?: number;
}

export interface SundialNumberProps {
  /** What the number is, such as "Battery". Names the slider. */
  label: string;
  /** The first point is now, the number that stands. The rest are the forecast, one stop of the dial each (up to 48). */
  points: readonly SundialPoint[];
  /** The stop the shadow points at, 0 is now. Controlled. */
  index?: number;
  /** The stop at first, uncontrolled. Default: about two thirds of the way. */
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Any Intl number format, such as `{ style: "currency", currency: "EUR" }`. */
  format?: Intl.NumberFormatOptions;
  /** The locale the numbers are written in. Default "en-US". */
  locale?: string;
  /** The values of the shortest and the longest mark. Default: zero (or the lowest value below it) to the highest value. */
  domain?: readonly [number, number];
  /** At this value or below nothing is left, and the light goes out. Left out, it never does. */
  emptyAt?: number;
  /** The light on the floor: a theme token such as "chart-2", a CSS variable or any CSS colour. Default the theme's accent. */
  color?: string;
  /** Shown while there is no forecast. Default "No forecast yet". */
  emptyLabel?: string;
  /** Under the dial: something that changes the forecast, such as a switch. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const MOST = 48;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const token = (c: string) => (/^[a-z]+(-\w+)+$/i.test(c) ? `var(--${c})` : c.startsWith("--") ? `var(${c})` : c);

/** Font size of the number in dial units, from a rough width of its characters: the same on the server and in the browser. */
function sizeOf(text: string): number {
  let em = 0;
  for (const c of text) em += /[\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 1 : /[\s.,'’:·٫٬]/.test(c) ? 0.3 : /[%‰₫@MW]/.test(c) ? 0.95 : /[-−+()il1|/]/.test(c) ? 0.48 : 0.63;
  return Math.min(160, 385 / Math.max(em, 0.1));
}
/** Letter spacing of the number, in em. Joined scripts keep their own. */
const spacingOf = (text: string) => (/\p{Script=Arabic}|\p{Script=Devanagari}/u.test(text) ? 0 : -0.03);
/** Which way a number runs, from its own first letter and not from the page: "-6" keeps its sign in front on every page. */
const runs = (text: string) => (/^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\u200f\u061c]/u.test(text) ? "rtl" : "ltr");
/** The marks start here, and the words sit outside them. */
const MARKS = 234;
const WORDS = 284;

/** Where a share of the arc is, 0 to 1. `side` is -1 when the page runs right to left. */
const angleAt = (share: number, side: number) => side * (share * 2 - 1) * TURN;
/** Words around the arc, never outside the dial's box. */
const around = (angle: number): string => {
  const x = ((DIAL.x + Math.sin(angle) * WORDS) / DIAL.w) * 100;
  const y = ((DIAL.base + Math.cos(angle) * WORDS) / DIAL.w) * 100;
  return `translate(calc(clamp(50% + 4px, ${x.toFixed(2)}cqw, 100cqw - 50% - 4px) - 50%), calc(${y.toFixed(2)}cqw - 50%))`;
};
/** The shadow as skewed text, for the first paint and where there is no WebGL2. */
const lying = (angle: number, cap: number) =>
  `translate(${DIAL.x} ${DIAL.base}) matrix(1.08 0 ${(REACH * Math.sin(angle)).toFixed(4)} ${(REACH * Math.cos(angle)).toFixed(4)} 0 0) translate(0 ${cap.toFixed(1)})`;

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3, Home: -MOST, End: MOST };
/** How far a held shadow leaves its stop before the next one takes it: near enough to always show one whole number. */
const LEAN = 0.3;
const SWING = { stiffness: 210, damping: 26 };
const DUSK = { stiffness: 34, damping: 12 };

export function SundialNumber({
  label,
  points: given,
  index,
  defaultIndex,
  onIndexChange,
  format,
  locale = "en-US",
  domain,
  emptyAt,
  color = "var(--su-brand, var(--chart-1))",
  emptyLabel = "No forecast yet",
  children,
  className,
  style,
}: SundialNumberProps) {
  const points = given.length > MOST ? given.slice(0, MOST) : given;
  const last = Math.max(0, points.length - 1);
  const [picked, setPicked] = useState<number | null>(null);
  const wanted = index ?? picked ?? defaultIndex ?? Math.round(last * 0.65);
  const at = Number.isFinite(wanted) ? clamp(Math.round(wanted), 0, last) : 0;
  const now = points[0];
  const here = points[at];
  const id = useId();

  const formatKey = JSON.stringify(format);
  const write = useMemo(() => {
    const f = new Intl.NumberFormat(locale, format);
    return (n: number) => f.format(n);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the format by value: callers write it inline
  }, [locale, formatKey]);
  const texts = points.map((p) => write(p.value));
  const standing = texts[0] ?? "–";
  const size = sizeOf(standing);
  const spacing = spacingOf(standing);
  const night = !!here && emptyAt !== undefined && here.value <= emptyAt;

  const values = points.map((p) => p.value);
  const low = domain?.[0] ?? Math.min(0, ...values);
  const high = domain?.[1] ?? Math.max(...values, low + 1e-9);
  const share = (v: number) => clamp((v - low) / (high - low || 1), 0, 1);
  /** Softness of a shadow, in digit heights: a little more with time, and more for an unsure value. */
  const soft = points.map((p, i) => clamp(0.016 + (0.045 * i) / Math.max(1, last) + (p.spread ? Math.abs(p.spread / (high - low || 1)) * 0.75 : 0), 0, 0.17));

  const root = useRef<HTMLDivElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLDivElement>(null);
  const number = useRef<SVGTextElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const flat = useRef<SVGGElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const [status, setStatus] = useState<ShaderStatus>("idle");
  const [side, setSide] = useState(1);
  const [near, setNear] = useState(false);
  /** The words turn light once the dark has reached them, not before. */
  const [dark, setDark] = useState(night);
  const [sheet, setSheet] = useState<ShadowSheet | null>(null);

  /** What every draw reads: the last render's numbers and the box as it was measured. */
  const live = useRef({ last, side, size, soft, sheet, x: 0, y: 0, unit: 1, far: 700, night: 0, swap: 0, shown: 0 });
  useLayoutEffect(() => {
    Object.assign(live.current, { last, side, size, soft, sheet });
  });
  const swing = useRef<SpringHandle | null>(null);
  const dusk = useRef<SpringHandle | null>(null);
  const swap = useRef<SpringHandle | null>(null);

  const paint = useCallback((t: number) => {
    const l = live.current;
    const angle = angleAt(l.last ? t / l.last : 0, l.side);
    if (tip.current) tip.current.style.transform = around(angle);
    flat.current?.setAttribute("transform", lying(angle, l.size * 0.72));
    l.shown = clamp(Math.round(t), 0, l.last);
    if (!l.sheet) return;
    const a = clamp(Math.floor(t), 0, l.last);
    const b = Math.min(a + 1, l.last);
    const part = clamp((t - a - 0.14) / 0.72, 0, 1);
    const fresh = [l.sheet.need(a), l.sheet.need(b)].some(Boolean);
    shader.current?.setUniforms({
      ...(fresh ? { u_sheet: l.sheet.canvas } : null),
      u_origin: [l.x, l.y],
      u_unit: l.unit,
      u_cap: l.size * l.sheet.ratio,
      u_turn: angle,
      u_soft: (l.soft[a] ?? 0) + ((l.soft[b] ?? 0) - (l.soft[a] ?? 0)) * (t - a),
      u_pair: [a, b, part * part * (3 - 2 * part), l.swap],
      u_night: l.night,
      u_far: l.far,
    });
  }, []);

  useLayoutEffect(() => {
    const l = live.current;
    const again = () => paint(swing.current?.value ?? 0);
    swing.current = createSpring(at, { config: SWING, onUpdate: paint });
    dusk.current = createSpring(night ? 1 : 0, {
      config: DUSK,
      onUpdate: (v) => {
        l.night = clamp(v, 0, 1);
        setDark(v > 0.42);
        again();
      },
    });
    swap.current = createSpring(0, { config: SWING, onUpdate: (v) => ((l.swap = clamp(v, 0, 1)), again()) });
    l.night = night ? 1 : 0;
    paint(at);
    return () => [swing, dusk, swap].forEach((s) => s.current?.stop());
    // The springs live as long as the card; the effects below send them on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paint]);

  /* Where the light falls: the dial's place in the card. */
  useLayoutEffect(() => {
    const el = root.current;
    const box = dial.current;
    if (!el || !box) return;
    const measure = () => {
      const l = live.current;
      l.unit = box.clientWidth / DIAL.w || 1;
      l.x = box.offsetLeft + DIAL.x * l.unit;
      l.y = box.offsetTop + DIAL.base * l.unit;
      l.far = Math.hypot(Math.max(l.x, el.clientWidth - l.x), Math.max(l.y, el.clientHeight - l.y)) / l.unit;
      paint(swing.current?.value ?? 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(box);
    const offPaper = onPaper(measure);
    const io = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "300px" });
    io.observe(el);
    return () => {
      ro.disconnect();
      offPaper();
      io.disconnect();
    };
  }, [paint]);

  // Read after every render: a page can turn round without a new size.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a number that seldom changes: the same value renders nothing
  useLayoutEffect(() => {
    if (root.current) setSide(getComputedStyle(root.current).direction === "rtl" ? -1 : 1);
  });

  // Off screen the canvas goes; when it is back, the skewed text stands in until its first frame.
  useEffect(() => (near ? () => setStatus((s) => (s === "ready" || s === "lost" ? "idle" : s)) : undefined), [near]);
  // The shader reads its colours once: a new colour has to be read again.
  useEffect(() => shader.current?.refreshColors(), [color]);

  /* The numbers as distance fields, once the card is near. New numbers melt out of the shadow of the old ones. */
  const textKey = texts.join("\n");
  const softKey = soft.join();
  const [font, setFont] = useState("");
  useEffect(() => {
    const el = number.current;
    if (!el || !near) return;
    let gone = false;
    const read = () => {
      const cs = getComputedStyle(el);
      if (!gone) setFont(`${cs.fontWeight}|${cs.fontFamily}`);
    };
    const cs = getComputedStyle(el);
    // The font may still be on its way; the skewed text stands in until it is there.
    void document.fonts.load(`${cs.fontWeight} 100px ${cs.fontFamily}`, "0123456789").then(read, read);
    return () => {
      gone = true;
    };
  }, [near]);
  useEffect(() => {
    if (!font) return;
    if (!textKey.includes("\n")) {
      // Nothing ahead, no shadow. The next forecast starts afresh.
      live.current.sheet = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the sheet is made here, in the browser
      setSheet(null);
      return;
    }
    const [weight = "600", family = "sans-serif"] = font.split("|");
    const l = live.current;
    const before = l.sheet ? { sheet: l.sheet, at: l.shown } : undefined;
    const next = makeSheet(textKey.split("\n"), { weight, family, spacing: spacingOf(textKey) }, runs(textKey) === "rtl", before);
    if (!next) return;
    l.sheet = next;
    if (before) {
      swap.current?.jump(1);
      swap.current?.set(0);
    }
    paint(swing.current?.value ?? 0);
    setSheet(next);
    shader.current?.setUniforms({ u_sheet: next.canvas, u_grid: [next.cols, next.rows], u_cell: next.cell });
    // The rest of the numbers a few at a time, so the page never waits for them.
    let i = 0;
    let timer = 0;
    const count = textKey.split("\n").length;
    const more = () => {
      let made = false;
      for (let n = 0; n < 3 && i < count; n++) made = next.need(i++) || made;
      if (made) shader.current?.setUniforms({ u_sheet: next.canvas });
      if (i < count) timer = window.setTimeout(more, 30);
    };
    timer = window.setTimeout(more, 200);
    return () => window.clearTimeout(timer);
  }, [font, textKey, paint]);

  /* The shadow goes where the stop is. A parent that refuses a stop gets at most a lean towards it. */
  const drag = useRef<{ id: number; from: number; sent: number; to: number | null; x: number; y: number } | null>(null);
  const [held, setHeld] = useState(false);
  const aim = useCallback(() => {
    const d = drag.current;
    swing.current?.set(d && d.to !== null ? clamp(d.to, at - LEAN, at + LEAN) : at);
  }, [at]);
  useLayoutEffect(aim, [aim, last]);
  useLayoutEffect(() => paint(swing.current?.value ?? 0), [paint, at, side, size, textKey, softKey]);
  useEffect(() => dusk.current?.set(night ? 1 : 0), [night]);

  const send = (next: number) => {
    if (index === undefined) setPicked(next);
    onIndexChange?.(next);
  };
  const reach = (e: PointerEvent) => {
    const d = drag.current;
    const box = dial.current?.getBoundingClientRect();
    if (!d || !box || !last) return;
    const unit = box.width / DIAL.w;
    const x = (e.clientX - box.left) / unit - DIAL.x;
    const y = (e.clientY - box.top) / unit - DIAL.base;
    d.to = clamp(((Math.atan2(x * side, Math.max(y, 34)) + TURN) / (2 * TURN)) * last, 0, last);
    const stop = Math.round(d.to);
    if (stop !== d.sent) {
      d.sent = stop;
      send(stop);
    }
    aim();
  };
  const end = (keep: boolean) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setHeld(false);
    if (!keep && d.sent !== d.from) send(clamp(d.from, 0, last));
    swing.current?.set(keep ? at : d.from);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || drag.current || !last) return;
    drag.current = { id: e.pointerId, from: at, sent: at, to: null, x: e.clientX, y: e.clientY };
    // A finger may only want to scroll: it has to move sideways, or tap.
    if (e.pointerType === "touch") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(true);
    reach(e);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    if (d.to === null) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setHeld(true);
    }
    reach(e);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    if (drag.current.to === null) reach(e);
    end(true);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape" && drag.current) {
      e.preventDefault();
      e.stopPropagation();
      return end(false);
    }
    const step = STEPS[e.key];
    if (!step || drag.current) return;
    e.preventDefault();
    const next = clamp(at + (e.key === "ArrowLeft" || e.key === "ArrowRight" ? step * side : step), 0, last);
    if (next !== at) send(next);
  };

  /* With nothing ahead there is no slider: a drag ends there, and its focus waits on the card for the next forecast. */
  const focused = useRef(false);
  useLayoutEffect(() => {
    if (!last) drag.current = null;
    if (focused.current && document.activeElement !== slider.current) (slider.current ?? root.current)?.focus({ preventScroll: true });
  }, [last]);

  const angle = angleAt(last ? at / last : 0, side);
  const drawn = near && !!sheet && status === "ready";
  const off = (p: SundialPoint) => (p.spread ? ` ± ${write(Math.abs(p.spread))}` : "");
  const step = last ? (2 * TURN) / last : 0;
  const fine = last > 0 && last <= 16;
  const floor = token(color);
  const uniforms = useMemo(
    () => sheet && { u_sheet: sheet.canvas, u_grid: [sheet.cols, sheet.rows], u_cell: sheet.cell, u_shade: "var(--su-sundial-shade)", u_dusk: "var(--su-sundial-dusk)" },
    [sheet],
  );

  return (
    <div
      ref={root}
      role="group"
      aria-labelledby={`${id}-name`}
      tabIndex={last ? undefined : -1}
      onFocus={(e) => {
        focused.current = e.target === slider.current || e.target === e.currentTarget;
      }}
      onBlur={() => {
        focused.current = false;
      }}
      data-su-sundial=""
      data-night={dark || undefined}
      style={{ "--su-sundial-light": floor, ...style } as CSSProperties}
      className={cn(
        "relative isolate w-full max-w-xl overflow-hidden rounded-2xl border bg-(--su-sundial-floor) text-(--su-sundial-ink) has-[[role=slider]:focus-visible]:outline-2 has-[[role=slider]:focus-visible]:outline-offset-2 has-[[role=slider]:focus-visible]:outline-ring",
        focusRing,
        "[--su-sundial-dusk:color-mix(in_oklab,var(--su-sundial-light)_24%,black)] [--su-sundial-ink:var(--foreground)] [--su-sundial-quiet:color-mix(in_oklab,var(--foreground)_72%,var(--su-sundial-floor))]",
        "[--su-sundial-floor:color-mix(in_oklab,var(--su-sundial-light)_24%,white)] [--su-sundial-shade:color-mix(in_oklab,color-mix(in_oklab,var(--su-sundial-light)_72%,black)_82%,transparent)]",
        "dark:[--su-sundial-floor:color-mix(in_oklab,var(--su-sundial-light)_62%,var(--card))] dark:[--su-sundial-shade:color-mix(in_oklab,color-mix(in_oklab,var(--su-sundial-light)_18%,black)_86%,transparent)] dark:[--su-sundial-quiet:color-mix(in_oklab,var(--foreground)_86%,var(--su-sundial-floor))]",
        "data-night:[--su-sundial-ink:color-mix(in_oklab,white_86%,black)] data-night:[--su-sundial-quiet:color-mix(in_oklab,white_76%,black)]",
        className,
      )}
    >
      {/* The light comes from behind the number, at the top. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(90%_62%_at_50%_0%,color-mix(in_oklab,white_75%,transparent),transparent)] dark:bg-[radial-gradient(90%_62%_at_50%_0%,color-mix(in_oklab,white_16%,transparent),transparent)]" />
      {uniforms && near && (
        <ShaderCanvas
          ref={shader}
          fragment={SHADOW_FRAGMENT}
          uniforms={uniforms}
          speed={0}
          onStatus={(s) => {
            setStatus(s);
            if (s === "ready") paint(swing.current?.value ?? at);
          }}
          className="pointer-events-none !absolute inset-0 -z-10 [&>div]:!duration-150"
        />
      )}
      {!drawn && dark && <div aria-hidden="true" className="absolute inset-0 -z-10 bg-(--su-sundial-dusk)" />}

      <div className="flex items-start justify-between gap-4 px-5 pt-4 transition-colors duration-300 motion-reduce:transition-none sm:px-6 sm:pt-5">
        <p id={`${id}-name`} className="m-0 min-w-0 text-[15px] font-medium">
          {label}
        </p>
        <p className="m-0 min-w-0 text-end text-[13px] leading-5 text-(--su-sundial-quiet)">
          {here && last > 0 ? (
            <>
              <span className="block">{here.label}</span>
              <span className="block text-[15px] font-medium text-(--su-sundial-ink) tabular-nums">
                <bdi dir={runs(texts[at] ?? "")}>
                  {texts[at]}
                  <span className="font-normal text-(--su-sundial-quiet)">{off(here)}</span>
                </bdi>
              </span>
            </>
          ) : (
            emptyLabel
          )}
        </p>
      </div>

      <div ref={dial} className="relative mx-auto w-full max-w-[560px] [container-type:inline-size]" style={{ aspectRatio: `${DIAL.w} / ${DIAL.h}` }}>
        <svg viewBox={`0 0 ${DIAL.w} ${DIAL.h}`} className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-near`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.2" stopColor="var(--su-sundial-shade)" />
              <stop offset="0.85" stopColor="var(--su-sundial-shade)" stopOpacity="0.15" />
            </linearGradient>
            <linearGradient id={`${id}-far`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.3" stopColor="var(--su-sundial-shade)" stopOpacity="0" />
              <stop offset="0.8" stopColor="var(--su-sundial-shade)" />
            </linearGradient>
            <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation={(size * 0.72 * (soft[at] ?? 0.02) * 0.6).toFixed(2)} />
            </filter>
          </defs>
          {last > 0 && (
            <g ref={flat} transform={lying(angle, size * 0.72)} opacity={drawn || dark ? 0 : 1} direction={runs(texts[at] ?? "")} textAnchor="middle" fontWeight={700} fontSize={size} letterSpacing={spacing ? `${spacing}em` : undefined}>
              <text fill={`url(#${id}-far)`} filter={`url(#${id}-soft)`}>
                {texts[at]}
              </text>
              <text fill={`url(#${id}-near)`}>{texts[at]}</text>
            </g>
          )}
          <text ref={number} direction={runs(standing)} x={DIAL.x} y={DIAL.base} textAnchor="middle" fontWeight={700} fontSize={size} letterSpacing={spacing ? `${spacing}em` : undefined} fill="currentColor" className="[font-kerning:none] transition-[fill] duration-300 motion-reduce:transition-none">
            {standing}
          </text>
          {points.map((p, i) => {
            if (!last) return null;
            const deg = (-angleAt(i / last, side) * 180) / Math.PI;
            const on = i === at;
            return (
              <g key={i} transform={`translate(${DIAL.x} ${DIAL.base}) rotate(${deg.toFixed(2)})`}>
                <rect
                  x={-2}
                  y={MARKS}
                  width={4}
                  height={28}
                  rx={2}
                  fill="currentColor"
                  style={{ transformOrigin: `0 ${MARKS}px`, transform: `scaleY(${on ? 1 : (0.18 + 0.7 * share(p.value)).toFixed(3)})` }}
                  className={cn("transition-[transform,opacity] duration-300 ease-(--su-ease-out) motion-reduce:transition-none", on ? "opacity-100" : "opacity-45")}
                />
                {fine && i < last && [1, 2, 3].map((n) => <circle key={n} r={1.5} cy={MARKS + 2} fill="currentColor" className="opacity-30" transform={`rotate(${((-side * step * n * 45) / Math.PI).toFixed(3)})`} />)}
              </g>
            );
          })}
        </svg>
        {last > 0 && (
          <>
            {[0, last].map((i) => (
              <span
                key={i ? "end" : "now"}
                aria-hidden="true"
                style={{ transform: around(angleAt(i ? 1 : 0, side)) }}
                className={cn("absolute top-0 left-0 text-[13px] whitespace-nowrap text-(--su-sundial-quiet) transition-opacity duration-200 motion-reduce:transition-none", Math.abs(at - i) / last < 0.17 && "opacity-0")}
              >
                {points[i]?.label}
              </span>
            ))}
            <span ref={tip} aria-hidden="true" style={{ transform: around(angle) }} className="absolute top-0 left-0 text-[15px] font-semibold whitespace-nowrap">
              {here?.label}
            </span>
            <div
              ref={slider}
              role="slider"
              tabIndex={0}
              aria-labelledby={`${id}-name`}
              aria-describedby={`${id}-now`}
              aria-valuemin={0}
              aria-valuemax={last}
              aria-valuenow={at}
              aria-valuetext={here ? `${here.label}: ${texts[at]}${off(here)}` : undefined}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => end(false)}
              onLostPointerCapture={() => end(false)}
              onBlur={() => end(false)}
              onKeyDown={onKeyDown}
              className={cn(
                "absolute inset-x-2 inset-y-0 touch-pan-y select-none [-webkit-tap-highlight-color:transparent] outline-none",
                held ? "cursor-grabbing" : "cursor-grab",
              )}
            />
          </>
        )}
      </div>
      <p id={`${id}-now`} className="sr-only">
        {now ? `${now.label}: ${standing}` : emptyLabel}
      </p>
      {last > 0 && (
        <ol aria-label={label} className="sr-only">
          {points.map((p, i) => (
            <li key={i}>{`${p.label}: ${texts[i]}${off(p)}`}</li>
          ))}
        </ol>
      )}
      {children && <div className="relative flex flex-wrap items-center justify-center gap-3 px-5 pt-1 pb-5">{children}</div>}
    </div>
  );
}

export default SundialNumber;
