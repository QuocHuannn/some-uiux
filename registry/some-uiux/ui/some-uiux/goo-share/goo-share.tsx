"use client";
/** @registry name="goo-share" type="ui" title="Goo Share" description="Shares of a total as glowing drops that cling to each other. Point at a row and its drop pulls free, drag a drop and it stretches like honey, change the numbers and mass runs from one drop to the next. The area of a drop is always its share, and a real list carries every name, value and percentage." */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { AnimatedNumber } from "../animated-number";
import { ShaderCanvas, type ShaderCanvasHandle, type ShaderFrame, type ShaderStatus } from "../shader-canvas/shader-canvas";
import { allocate } from "../waffle-chart/waffle-utils";
import { GooFlat, type GooFlatHandle } from "./goo-flat";
import { GOO_FRAGMENT, MAX_SHAPES } from "./goo-shader";
import { createGoo, MAX_DROPS, MAX_THREADS, ROOM_X, ROOM_Y, type Goo } from "./goo-sim";

export interface GooShareItem {
  /** Stable identity: a drop follows its key when the data changes. */
  key: string;
  label: string;
  /** Raw amount. Shares come from the total; zero, negative and missing amounts hold nothing. */
  value: number;
  /** Any CSS colour. Default: the theme's chart colours, then mixes of them. */
  color?: string;
}

export interface GooShareProps {
  /** The parts, up to 8. With nine or more, the first seven stay and the others are poured together into one, named `restLabel`. */
  data: readonly GooShareItem[];
  /** What the whole is, such as "Electricity by source". Names the chart. */
  label: string;
  /** Unit after each amount, such as "MW". */
  unit?: string;
  /** How an amount is written. Default: the locale's number format, one decimal at most, short from a trillion on. */
  format?: (value: number, item: GooShareItem) => string;
  /** Locale of numbers and percentages. Default "en-US", so the server and the browser write the same text. */
  locale?: string;
  /** Decimal places of the percentages. They always add up to 100. Default 0. */
  decimals?: number;
  /** The part that is held apart, controlled or not. Its row pins and unpins it. */
  activeKey?: string | null;
  defaultActiveKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Drops can be dragged by mouse, pen or finger. Default true. */
  draggable?: boolean;
  /** Percentages on the drops that have room for them. Default true. */
  marks?: boolean;
  /** Name of the last part when there are more than eight. Default "Other". */
  restLabel?: string;
  /** Shown while there is nothing to share out. Default "No data". */
  empty?: ReactNode;
  /** Classes for the drawing, such as a height. */
  stageClassName?: string;
  className?: string;
}

const MAX_PARTS = 8;
const REST_KEY = "su-goo-rest";
/** The theme's chart colours with the neutral one last, and mixes of neighbours between them. */
const COLORS = [
  "var(--chart-1, oklch(0.585 0.2 277))",
  "var(--chart-4, oklch(0.74 0.15 75))",
  "var(--chart-3, oklch(0.66 0.14 160))",
  "var(--chart-5, oklch(0.62 0.19 20))",
  "color-mix(in oklch, var(--chart-1, oklch(0.585 0.2 277)), var(--chart-3, oklch(0.66 0.14 160)))",
  "color-mix(in oklch, var(--chart-1, oklch(0.585 0.2 277)), var(--chart-5, oklch(0.62 0.19 20)))",
  "color-mix(in oklch, var(--chart-3, oklch(0.66 0.14 160)), var(--chart-4, oklch(0.74 0.15 75)))",
  "var(--chart-2, oklch(0.62 0 0))",
] as const;
/** What can be read on a drop: almost black, white only on deep colours. By luminance, as contrast is measured. */
const inkOn = (color: string) => `color(from ${color} srgb-linear ${["r", "g", "b"].map((c) => `max(clamp(0, (0.15 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000, 1), 0.002 + ${c} * 0.005)`).join(" ")})`;
/** About how wide a percentage is, in its own text size. */
const wide = (text: string) => text.length * 0.62 + 0.35;
const MAX_DPR = 2;
/** A press that moves less than this is a tap. */
const SLOP = 5;

interface Part extends GooShareItem {
  color: string;
  amount: number;
  share: number;
}

function partsOf(data: readonly GooShareItem[], restLabel: string): Part[] {
  const amountOf = (d: GooShareItem) => (Number.isFinite(d.value) && d.value > 0 ? d.value : 0);
  let items = [...data];
  if (items.length > MAX_PARTS) {
    const rest = items.slice(MAX_PARTS - 1);
    items = [...items.slice(0, MAX_PARTS - 1), { key: REST_KEY, label: restLabel, value: rest.reduce((s, d) => s + amountOf(d), 0) }];
  }
  // Each amount against the largest first, so that even a sum past the largest number stays finite.
  const top = Math.max(0, ...items.map(amountOf));
  const total = top > 0 ? items.reduce((s, d) => s + amountOf(d) / top, 0) : 0;
  return items.map((d, i) => ({ ...d, color: d.color ?? COLORS[i % COLORS.length] ?? COLORS[0], amount: amountOf(d), share: total > 0 ? amountOf(d) / top / total : 0 }));
}

/**
 * GooShare: the list is the chart for everyone who reads it; the drawing beside it is for the eye and the hand. A small
 * simulation moves the drops and a shader melts them together; both stop once the goo lies still. Without WebGL2 the
 * same drops are drawn as plain SVG, and with reduced motion they lie in their final place.
 */
export function GooShare({
  data,
  label,
  unit = "",
  format,
  locale = "en-US",
  decimals = 0,
  activeKey,
  defaultActiveKey = null,
  onActiveChange,
  draggable = true,
  marks = true,
  restLabel = "Other",
  empty = "No data",
  stageClassName,
  className,
}: GooShareProps) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const row = useRef<{ key: string; index: number } | null>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const flat = useRef<GooFlatHandle>(null);
  const tags = useRef(new Map<string, HTMLSpanElement>());
  const [goo] = useState<Goo>(createGoo);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const [near, setNear] = useState(false);
  const [status, setStatus] = useState<ShaderStatus>("idle");

  const parts = useMemo(() => partsOf(data, restLabel), [data, restLabel]);
  const some = parts.some((p) => p.share > 0);
  const places = Math.min(3, Math.max(0, Math.round(decimals) || 0));
  const points = 100 * 10 ** places;
  const counts = useMemo(() => allocate(parts.map((p) => p.share), points), [parts, points]);

  const percent = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: places, maximumFractionDigits: places }), [locale, places]);
  const plain = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }), [locale]);
  // A part that is there but rounds to nothing says so, rather than 0%.
  const shareText = (count: number, p: Part) => (count === 0 && p.share > 0 ? `<${percent.format(1 / points)}` : percent.format(count / points));
  const amountText = (v: number, p: Part) => format?.(v, p) ?? (v < 1e12 ? plain : new Intl.NumberFormat(locale, { notation: v < 1e15 ? "compact" : "scientific", maximumFractionDigits: 1 })).format(v);

  const [ownActive, setOwnActive] = useState<string | null>(defaultActiveKey);
  const pinned = activeKey !== undefined ? activeKey : ownActive;
  const pin = (key: string | null) => {
    if (activeKey === undefined) setOwnActive(key);
    onActiveChange?.(key);
  };
  const [pointed, setPointed] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [touched, setTouched] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  // A row that goes away tells nobody that the pointer or the focus has left it.
  const known = (key: string | null) => key === null || parts.some((p) => p.key === key);
  if (!known(pointed)) setPointed(null);
  if (!known(focused)) setFocused(null);
  const has = (key: string | null) => (key !== null && parts.some((p) => p.key === key && p.share > 0) ? key : null);
  const pulled = has(pointed) ?? has(focused) ?? has(pinned);
  const lit = has(held) ?? has(touched) ?? pulled;

  const sim = useRef({ raf: 0, last: 0, seen: false, scale: 1, w: 0, h: 0, press: null as { id: number; key: string; x: number; y: number; moved: boolean } | null });
  const live = useRef({ reduced, visible, percent, texts: new Map<string, string>() });

  /** Puts the percentages, and the drawing where there is no WebGL2, where the drops are. */
  const show = useCallback(() => {
    const s = sim.current;
    const { drops, fill } = goo.read();
    // Three decimals would stand over the edge of a small drop: then only larger ones carry a number, never a smaller one alone.
    const widest = Math.max(0, ...Array.from(live.current.texts.values(), wide));
    const least = Math.max(21, (widest * 12) / 1.6);
    for (const [key, el] of tags.current) {
      const d = drops.find((o) => o.key === key);
      if (!d) {
        el.style.opacity = "0";
        continue;
      }
      const r = d.r * s.scale;
      // A drop that is held back is nearer to the page than to its own colour.
      el.toggleAttribute("data-dim", d.dim > 0.5);
      // While mass is on its way a drop says what it holds, like a scale.
      const text = (Math.abs(d.mass - d.share) < 1e-6 ? live.current.texts.get(key) : undefined) ?? live.current.percent.format(d.mass);
      if (el.textContent !== text) el.textContent = text;
      const size = Math.min(26, Math.max(12, r * 0.36), (r * 1.6) / wide(text));
      el.style.opacity = r > least && fill > 0.7 ? "1" : "0";
      el.style.transform = `translate(-50%, -50%) translate(${(s.w / 2 + d.x * s.scale).toFixed(2)}px, ${(s.h / 2 - d.y * s.scale).toFixed(2)}px)`;
      el.style.fontSize = `${size.toFixed(1)}px`;
    }
    shader.current?.render();
    flat.current?.draw(goo.read(), s);
  }, [goo]);

  const wake = useCallback(() => {
    const s = sim.current;
    if (live.current.reduced) {
      goo.settle();
      show();
      return;
    }
    if (s.raf || !s.seen || !live.current.visible) return;
    const tick = (now: number) => {
      const on = goo.advance(Math.min(50, Math.max(0, now - s.last)) / 1000);
      s.last = now;
      show();
      s.raf = on ? requestAnimationFrame(tick) : 0;
    };
    s.last = performance.now();
    s.raf = requestAnimationFrame(tick);
  }, [goo, show]);

  const letGo = useCallback(() => {
    sim.current.press = null;
    goo.release();
    setHeld(null);
    wake();
  }, [goo, wake]);

  useLayoutEffect(() => {
    live.current.reduced = reduced;
    live.current.visible = visible;
    const s = sim.current;
    if (reduced || !visible) {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    }
    wake();
  }, [reduced, visible, wake]);

  useLayoutEffect(() => {
    live.current.percent = percent;
    live.current.texts = new Map(parts.map((p, i) => [p.key, shareText(counts[i] ?? 0, p)]));
  });

  // New data that takes the focused row away hands the focus to the one that stands there now, or to the chart.
  useLayoutEffect(() => {
    const at = row.current;
    if (!at) return;
    const now = parts.findIndex((p) => p.key === at.key);
    if (now >= 0) {
      at.index = now;
      return;
    }
    row.current = null;
    if (document.activeElement && document.activeElement !== document.body) return;
    const rows = root.current?.querySelectorAll<HTMLElement>("li > button");
    (rows?.[Math.min(at.index, rows.length - 1)] ?? root.current)?.focus({ preventScroll: true });
  }, [parts]);

  useEffect(() => {
    goo.setParts(parts);
    wake();
  }, [goo, parts, wake]);

  useEffect(() => {
    goo.pull(reduced ? null : pulled);
    goo.light(lit);
    wake();
  }, [goo, pulled, lit, reduced, wake]);

  useEffect(() => {
    const el = stage.current;
    const s = sim.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      s.w = el.clientWidth;
      s.h = el.clientHeight;
      if (!s.w || !s.h) return;
      s.scale = Math.min(s.w / 2 / ROOM_X, s.h / 2 / ROOM_Y);
      goo.setRoom(s.w / 2 / s.scale, s.h / 2 / s.scale);
      show();
      wake();
    });
    ro.observe(el);
    const close = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "200px" });
    close.observe(el);
    const on = new IntersectionObserver(
      ([e]) => {
        s.seen = !!e?.isIntersecting;
        if (s.seen) wake();
        else {
          cancelAnimationFrame(s.raf);
          s.raf = 0;
        }
      },
      { threshold: 0.15 },
    );
    on.observe(el);
    return () => {
      ro.disconnect();
      close.disconnect();
      on.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [goo, show, wake]);

  // Other words for the same shares, or the SVG coming in: draw again.
  useEffect(() => show(), [show, status, marks, parts, percent]);

  // A drag ends when the window is left or Escape is pressed. It never changes anything but the picture.
  useEffect(() => {
    if (held === null) return;
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      letGo();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("blur", letGo);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", letGo);
    };
  }, [held, letGo]);

  const placeOf = (e: PointerEvent<HTMLDivElement>): [number, number] => {
    const s = sim.current;
    const r = e.currentTarget.getBoundingClientRect();
    const k = r.width / (s.w || 1) || 1;
    return [((e.clientX - r.left) / k - s.w / 2) / s.scale, -((e.clientY - r.top) / k - s.h / 2) / s.scale];
  };
  const hitOf = (e: PointerEvent<HTMLDivElement>) => goo.hit(...placeOf(e), (e.pointerType === "mouse" ? 6 : 16) / sim.current.scale);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    if (e.button !== 0 || s.press) return;
    const key = hitOf(e);
    if (!key) return;
    s.press = { id: e.pointerId, key, x: e.clientX, y: e.clientY, moved: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is already gone.
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    const press = s.press;
    if (!press) {
      if (e.pointerType === "mouse") setTouched(hitOf(e));
      return;
    }
    if (press.id !== e.pointerId) return;
    if (!press.moved) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < SLOP) return;
      press.moved = true;
      if (!draggable || reduced) return;
      goo.grab(press.key, ...placeOf(e));
      setHeld(press.key);
    }
    goo.drag(...placeOf(e));
    wake();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const press = sim.current.press;
    if (press?.id !== e.pointerId) return;
    if (!press.moved) pin(pinned === press.key ? null : press.key);
    letGo();
  };
  const onPointerGone = (e: PointerEvent<HTMLDivElement>) => {
    if (sim.current.press?.id === e.pointerId) letGo();
  };

  const onFrame = (f: ShaderFrame) => {
    const { drops, beads, threads } = goo.read();
    const body: number[][] = [];
    const skin: number[][] = [];
    const color: string[] = [];
    drops.slice(0, MAX_DROPS).forEach((d, i) => {
      body.push([d.x, d.y, d.r, d.dim]);
      skin.push([d.sx, d.sy, i + 16 * i, 0]);
      color.push(d.color);
    });
    for (const b of beads) {
      const from = drops.indexOf(b.from);
      const to = drops.indexOf(b.to);
      if (b.r <= 0 || from < 0 || to < 0 || from >= MAX_DROPS || to >= MAX_DROPS || body.length >= MAX_SHAPES) continue;
      body.push([b.x, b.y, b.r, Math.min(b.from.dim, b.to.dim)]);
      // It keeps the colour it left with and shrinks into its new drop: half way between two colours is often grey.
      skin.push([0, 0, from + 16 * to, b.taken * b.taken * 0.5]);
    }
    const count = body.length;
    while (body.length < MAX_SHAPES) {
      body.push([0, 0, 0, 0]);
      skin.push([0, 0, 0, 0]);
    }
    while (color.length < MAX_DROPS) color.push("transparent");
    const line = threads.map((t) => [t.x1, t.y1, t.x2, t.y2]);
    const cord = threads.map((t) => [t.width, t.waist, drops.indexOf(t.a) + t.a.dim * 0.499, drops.indexOf(t.b) + t.b.dim * 0.499]);
    while (line.length < MAX_THREADS) {
      line.push([0, 0, 0, 0]);
      cord.push([0, 0, 0, 0]);
    }
    f.setUniforms({ u_scale: sim.current.scale, u_shapes: count, u_drops: Math.min(drops.length, MAX_DROPS), u_threads: threads.length, u_body: body, u_skin: skin, u_color: color, u_line: line, u_cord: cord });
  };
  const uniforms = useMemo(() => ({ u_page: "var(--card, var(--background))" }), []);

  const noGl = status === "unsupported" || status === "error" || status === "lost";

  return (
    <figure ref={root} tabIndex={-1} data-su-goo="" aria-label={label} className={cn("@container m-0 min-w-0 outline-none", className)}>
      <div className={cn("grid grid-cols-[minmax(0,1fr)] items-center gap-x-8 gap-y-4", parts.length > 0 && "@[560px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]")}>
        <div
          ref={stage}
          data-su-goo-stage=""
          data-held={held ?? undefined}
          data-state={some ? (noGl ? "flat" : "goo") : "empty"}
          className={cn("relative h-72 w-full touch-pan-y select-none [-webkit-touch-callout:none]", draggable && !reduced && touched !== null && "cursor-grab", held !== null && "cursor-grabbing", stageClassName)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerGone}
          onLostPointerCapture={onPointerGone}
          onPointerLeave={() => setTouched(null)}
        >
          {near ? <ShaderCanvas ref={shader} fragment={GOO_FRAGMENT} uniforms={uniforms} speed={0} maxDpr={MAX_DPR} onFrame={onFrame} onStatus={setStatus} className="pointer-events-none !absolute inset-0 forced-color-adjust-none [&>div]:!duration-300" /> : null}
          {noGl ? <GooFlat ref={flat} /> : null}
          {marks
            ? parts.map((p) => (
                <span
                  key={p.key}
                  aria-hidden="true"
                  dir="ltr"
                  ref={(el) => {
                    if (el) tags.current.set(p.key, el);
                    else tags.current.delete(p.key);
                  }}
                  className="pointer-events-none absolute top-0 left-0 font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums opacity-0 data-dim:!text-foreground/75 motion-safe:transition-[color,opacity] motion-safe:duration-150 [unicode-bidi:bidi-override] forced-color-adjust-none forced-colors:data-dim:!text-[CanvasText]"
                  style={{ color: inkOn(p.color) }}
                />
              ))
            : null}
          {some ? null : (
            // The whole without anything in it: a ring of the size one drop of 100% has.
            <div className="absolute inset-0 grid place-items-center opacity-100 motion-safe:transition-opacity motion-safe:delay-700 motion-safe:duration-300 motion-safe:starting:opacity-0">
              <div className="grid aspect-square h-[77%] max-w-full place-items-center rounded-full border border-dashed border-foreground/25 px-8 text-center text-[13.5px] text-pretty text-muted-foreground">{empty}</div>
            </div>
          )}
        </div>
        {parts.length ? (
          <ul
            role="list"
            className="m-0 grid w-full min-w-0 list-none grid-cols-[auto_minmax(min(6rem,32%),1fr)_auto_auto] gap-y-0.5 p-0"
            onPointerLeave={() => setPointed(null)}
            onKeyDown={(e: KeyboardEvent<HTMLUListElement>) => {
              if (e.key !== "Escape" || pinned === null) return;
              e.preventDefault();
              pin(null);
            }}
          >
            {parts.map((p, i) => (
              <li key={p.key} className="col-span-full grid min-w-0 grid-cols-subgrid">
                <button
                  type="button"
                  aria-pressed={pinned === p.key}
                  onClick={() => pin(pinned === p.key ? null : p.key)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(p.key)}
                  onFocus={(e) => {
                    row.current = { key: p.key, index: i };
                    if (e.currentTarget.matches(":focus-visible")) setFocused(p.key);
                  }}
                  onBlur={() => {
                    row.current = null;
                    setFocused(null);
                  }}
                  className={cn(
                    "col-span-full grid min-h-10 cursor-pointer grid-cols-subgrid items-center rounded-lg px-2.5 py-1.5 text-start text-[14px] outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-inset",
                    lit === p.key && "bg-muted",
                    p.share === 0 && "text-muted-foreground",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn("me-3 size-3 rounded-full transition-[scale] duration-(--su-dur-glide) ease-(--su-ease-glide) forced-color-adjust-none motion-reduce:transition-none", lit === p.key && "scale-125")}
                    style={p.share > 0 ? { background: p.color } : { boxShadow: `inset 0 0 0 1.5px ${p.color}` }}
                  />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{p.label}</span>
                  {/* Rolling digits are laid out one by one: from left to right, also on a right-to-left page. */}
                  <span className="ps-4 text-end text-[13px] text-muted-foreground">
                    <span className="inline-block text-right [direction:ltr] rtl:text-left">
                      <AnimatedNumber value={p.amount} format={(v) => amountText(v, p)} className="[direction:ltr]" />
                      {unit ? ` ${unit}` : null}
                    </span>
                  </span>
                  <span className="min-w-[3.4em] ps-4 text-end font-semibold">
                    <AnimatedNumber value={counts[i] ?? 0} format={(v) => shareText(v, p)} className="[direction:ltr]" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </figure>
  );
}

export default GooShare;
