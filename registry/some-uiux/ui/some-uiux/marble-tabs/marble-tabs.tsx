"use client";
/** @registry name="marble-tabs" type="ui" title="Marble Tabs" description="Tabs in large type where a small glass marble fills the letter o of the open one. Choose another word and the marble leaves its hole, bounces across the letters in between and settles in the new o, while the page below takes on its colour strip by strip. Labels without an o end in the marble instead." */
/* Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/missing-o-tabs.tsx at f353814.
   Rewritten for some-uiux: a React tabs pattern with values, controlled or not; the hole is laid out by the browser, so
   nothing is measured at rest and any font or number of lines works; the marble turns midway; content changes at once. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { nextTabIndex, type TabsActivation } from "../tabs";
import { alongHop, fall, labelDir, labelEms, labelPieces, planHops, STRIPE, stripeClip, stripeTimes, type Ball, type Hop, type Key } from "./marble-tabs-utils";

export interface MarbleTab {
  value: string;
  /** The word. Its first o is where the marble goes; without one the marble is its full stop. */
  label: string;
  /** The page of this tab. */
  content?: ReactNode;
  /** Any CSS colour. Tints the page; the tint falls down in stripes when the tab is picked. */
  color?: string;
  disabled?: boolean;
}

export interface MarbleTabsProps {
  tabs: MarbleTab[];
  /** The accessible name of the tab list. */
  label: string;
  value?: string;
  /** Which tab is open first. Default: the first one that is not disabled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** "automatic" (default): arrow keys open the tab they reach. "manual": they only move, Enter or Space opens. */
  activationMode?: TabsActivation;
  /** Keep every page in the DOM (hidden), so what was typed or scrolled in it survives. */
  keepMounted?: boolean;
  /** Smallest and largest size of the words, in px. Between the two they are as big as one line allows. Default [28, 60]. */
  textSize?: [number, number];
  /** The colour of the marble. Default `--su-marble`, or the theme's fifth chart colour. */
  marble?: string;
  className?: string;
  panelClassName?: string;
}

const NO_TABS: MarbleTab[] = [];
const HOLE = {
  small: "mx-[0.035em] size-[1.04ex]",
  capital: "mx-[0.035em] size-[0.72em] supports-[width:1cap]:size-[1.02cap]",
  stop: "ms-[0.07em] size-[0.24em]",
} as const;
/** A tint of the page, light enough for the theme's text. */
const tint = (color: string | undefined) => (color ? `color-mix(in oklab, ${color} 20%, var(--card))` : "var(--card)");

/** A glass marble. The band inside turns as it rolls, the light on it stays. */
function Marble({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn("block overflow-visible", className)}>
      <circle cx="20" cy="20" r="20" style={{ fill: "var(--su-marble)" }} />
      <g data-band="" style={{ transformOrigin: "20px 20px" }}>
        <path d="M20 2.5c9.500 3.500 10.500 13 1 17.500S9 31 20 37.500C8.500 38 1.800 28.500 3 18.500 4 9.500 11 3 20 2.500z" style={{ fill: "color-mix(in oklab, var(--su-marble) 58%, white)" }} opacity="0.75" />
        <path d="M27 5.500c5.500 4 8 9.500 7 16.500s-5 11.500-10 13.500c7-7.500 8-19 3-30z" style={{ fill: "color-mix(in oklab, var(--su-marble) 72%, black)" }} opacity="0.55" />
      </g>
      <ellipse cx="13.500" cy="11" rx="4.600" ry="2.900" transform="rotate(-38 13.500 11)" fill="white" opacity="0.85" />
    </svg>
  );
}

/** A letter that goes down like the key of a piano: how far, and how fast. */
interface Press {
  p: number;
  v: number;
}
interface Layer {
  el: HTMLElement;
  color: string;
  times: number[];
}

/** Moves the marble from hole to hole. Draws straight to the DOM; at rest it is off and the hole itself shows the marble. */
function createTravel(root: HTMLElement, ball: HTMLElement, back: () => HTMLElement | null) {
  const band = ball.querySelector<SVGGElement>("[data-band]")!;
  const presses = new Map<HTMLElement, Press>();
  let hops: Hop[] = [];
  let hit = 0;
  let clock = 0;
  let raf = 0;
  let last = 0;
  let now: Ball = { x: 0, y: 0, r: 0 };
  let turn = 0;
  let squash: Press = { p: 0, v: 0 };
  let layers: Layer[] = [];
  let base = 1;

  const ballAt = (hole: HTMLElement): Ball => {
    const s = layoutScale(root);
    const R = root.getBoundingClientRect();
    const r = hole.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - R.left) / s.x, y: (r.top + r.height / 2 - R.top) / s.y, r: r.width / s.x / 2 };
  };
  const measureKeys = (): Key[] => {
    const pen = document.createElement("canvas").getContext("2d");
    const els = [...root.querySelectorAll<HTMLElement>("[data-key]")];
    if (!pen || !els.length) return [];
    for (const el of els) el.style.transform = "";
    const s = layoutScale(root);
    const R = root.getBoundingClientRect();
    const font = getComputedStyle(els[0]!);
    pen.font = `${font.fontStyle} ${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    return els.map((el) => {
      const r = el.getBoundingClientRect();
      const m = pen.measureText(el.textContent ?? "");
      const top = (r.top - R.top) / s.y;
      const line = r.height / s.y;
      const rise = m.fontBoundingBoxAscent ?? line * 0.78;
      const drop = m.fontBoundingBoxDescent ?? line * 0.2;
      const foot = top + (line - rise - drop) / 2 + rise;
      return { el, x: (r.left + r.width / 2 - R.left) / s.x, y: foot - m.actualBoundingBoxAscent, w: r.width / s.x, base: foot };
    });
  };
  let keys: Key[] = [];

  const paint = () => {
    const q = Math.min(0.4, Math.max(-0.3, squash.p));
    const k = now.r / base;
    ball.style.transform = `translate3d(${(now.x - base).toFixed(2)}px,${(now.y - base + q * now.r * 0.55).toFixed(2)}px,0) scale(${(k * (1 + q * 0.45)).toFixed(4)},${(k * (1 - q * 0.55)).toFixed(4)})`;
    band.style.transform = `rotate(${turn.toFixed(3)}rad)`;
    for (const [el, { p }] of presses) {
      const down = Math.min(0.62, Math.max(0, p));
      const up = Math.max(0, -p);
      el.style.transform = p ? `translateY(${(-up * 26).toFixed(2)}px) scale(${(1 + down * 0.14).toFixed(3)},${(1 - down * 0.66 + Math.min(up, 0.3) * 0.16).toFixed(3)})` : "";
    }
    for (const one of layers) one.el.style.clipPath = stripeClip(one.times.map((t) => fall((clock - t) / STRIPE)));
  };

  const push = (x: number, much: number, wide: number, line: number) => {
    for (const k of keys) {
      if (Math.abs(k.base - line) > k.w + 6) continue;
      const v = much * Math.exp(-(((k.x - x) / wide) ** 2));
      if (Math.abs(v) < 0.2) continue;
      const one = presses.get(k.el) ?? { p: 0, v: 0 };
      one.v += v;
      presses.set(k.el, one);
    }
  };

  /** Everything where it ends up. */
  const finish = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    for (const el of presses.keys()) el.style.transform = "";
    presses.clear();
    const top = layers[layers.length - 1];
    const host = back();
    if (top && host) host.style.background = top.color;
    for (const one of layers) one.el.remove();
    layers = [];
    hops = [];
    squash = { p: 0, v: 0 };
    turn = 0;
    root.removeAttribute("data-travel");
  };

  const frame = (at: number) => {
    const dt = Math.min(0.04, Math.max(0.001, (at - last) / 1000));
    last = at;
    clock += dt;
    const end = hops[hops.length - 1]!;
    while (hit < hops.length && clock >= hops[hit]!.at + hops[hit]!.long) {
      const hop = hops[hit++]!;
      if (hop.key) {
        push(hop.to.x, 15, hop.key.w * 0.6, hop.key.base);
        squash.v += 8;
      } else {
        // An o again, and the word is glad of it.
        push(hop.to.x, -9, Math.max(hop.to.r, 8) * 5, hop.to.y + hop.to.r);
        squash.v += 13;
      }
    }
    const before = now.x;
    if (hit < hops.length) {
      const hop = hops[hit]!;
      const t = Math.min(1, Math.max(0, (clock - hop.at) / hop.long));
      now = alongHop(hop, t);
      turn += (now.x - before) / Math.max(now.r, 1);
      // Into the hole it turns on to where its band lies at rest.
      if (!hop.key) turn += (Math.round(turn / (Math.PI * 2)) * Math.PI * 2 - turn) * t * t;
    } else {
      now = end.to;
      turn = 0;
    }
    const n = Math.ceil(dt / 0.006);
    const h = dt / n;
    let moving = Math.abs(squash.p) * 40 + Math.abs(squash.v);
    for (let i = 0; i < n; i++) {
      squash.v += (-squash.p * 480 - squash.v * 17) * h;
      squash.p += squash.v * h;
      for (const one of presses.values()) {
        one.v += (-one.p * 520 - one.v * 17) * h;
        one.p += one.v * h;
      }
    }
    for (const [el, one] of presses) {
      const left = Math.abs(one.p) * 40 + Math.abs(one.v);
      if (left < 0.12) {
        el.style.transform = "";
        presses.delete(el);
      }
      moving = Math.max(moving, left);
    }
    // A tint that has come down all the way is the ground for the next.
    const down = layers.findLastIndex((one) => clock > Math.max(...one.times) + STRIPE);
    if (down >= 0) {
      const host = back();
      if (host) host.style.background = layers[down]!.color;
      for (const one of layers.splice(0, down + 1)) one.el.remove();
    }
    paint();
    if (hit < hops.length || moving > 0.12 || layers.length) raf = requestAnimationFrame(frame);
    else finish();
  };

  return {
    finish,
    get running() {
      return raf !== 0;
    },
    go(from: HTMLElement, to: HTMLElement, color: string | null) {
      if (prefersReducedMotion() || document.hidden) {
        finish();
        const host = back();
        if (color && host) host.style.background = color;
        return;
      }
      const b = ballAt(to);
      // Midway the marble finishes the jump it is in, and turns from there.
      const flying = raf !== 0 && hit < hops.length ? hops[hit]! : null;
      const fresh = raf === 0;
      if (fresh) {
        clock = 0;
        now = ballAt(from);
      }
      keys = measureKeys();
      if (raf !== 0) paint();
      const a = flying ? flying.to : now;
      const more = planHops(a, b, keys, flying ? flying.at + flying.long : clock + (fresh ? 0.03 : 0));
      hops = flying ? [flying, ...more] : more;
      hit = 0;
      const need = Math.max(a.r, b.r, now.r);
      if (need > base || fresh) {
        base = Math.max(1, need);
        ball.style.width = ball.style.height = `${base * 2}px`;
      }
      const host = back();
      if (color && host) {
        const el = document.createElement("div");
        el.style.cssText = `position:absolute;inset:0;background:${color}`;
        host.append(el);
        layers.push({ el, color, times: stripeTimes(more, root.clientWidth, root.clientWidth < 520 ? 7 : 12) });
        while (layers.length > 5) layers.shift()!.el.remove();
      }
      root.setAttribute("data-travel", "");
      paint();
      if (fresh) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
  };
}

/** Tabs in big type with one marble, and the marble is the letter o. */
export function MarbleTabs({ tabs = NO_TABS, label, value, defaultValue, onValueChange, activationMode = "automatic", keepMounted = false, textSize = [28, 60], marble, className, panelClassName }: MarbleTabsProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const travel = useRef<ReturnType<typeof createTravel> | null>(null);
  const [own, setOwn] = useState(defaultValue);
  const wanted = value ?? own;
  // A tab that is not there (yet, or any more) falls back to the first open one, and comes back when it does.
  const open = tabs.find((t) => t.value === wanted) ?? tabs.find((t) => !t.disabled) ?? tabs[0];
  const current = open?.value;
  const words = useMemo(() => tabs.map((t) => labelPieces(t.label)), [tabs]);
  const tinted = tabs.some((t) => t.color);
  const color = tinted ? tint(open?.color) : null;
  // Only for the first paint and the server; after that the falling stripes own the ground.
  const [firstColor] = useState(color);

  // The gap between two words is 0.62em; a word has 0.12em on either side.
  const ems = tabs.reduce((sum, t) => sum + labelEms(t.label) + 0.24, 0) + Math.max(0, tabs.length - 1) * 0.38;
  const [small, big] = textSize;
  const size = `clamp(${small}px, ${(100 / Math.max(1, ems)).toFixed(3)}cqi, ${Math.max(small, big)}px)`;

  const holeOf = (v: string | undefined) => (v === undefined ? null : ([...(root.current?.querySelectorAll<HTMLElement>("[data-hole]") ?? [])].find((el) => el.dataset.hole === v) ?? null));

  useLayoutEffect(() => {
    if (!root.current || !ball.current) return;
    const el = root.current;
    const t = createTravel(el, ball.current, () => ground.current);
    travel.current = t;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      if (t.running) t.finish();
    });
    ro.observe(el);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => calm.matches && t.finish();
    calm.addEventListener("change", stop);
    return () => {
      ro.disconnect();
      calm.removeEventListener("change", stop);
      t.finish();
      travel.current = null;
    };
  }, []);

  // The words changed under the marble: what was measured is gone.
  const key = tabs.map((t) => `${t.value}\u0000${t.label}`).join("\u0001");
  const seen = useRef({ current, key, color });
  useLayoutEffect(() => {
    const was = seen.current;
    seen.current = { current, key, color };
    const t = travel.current;
    if (!t) return;
    // The first page is simply there; only a change of page rises.
    if (was.current !== current) root.current?.setAttribute("data-changed", "");
    const from = was.key === key && was.current !== current ? holeOf(was.current) : null;
    const to = holeOf(current);
    if (from && to) return t.go(from, to, color);
    if (was.key !== key) t.finish();
    if (color && was.color !== color) {
      if (t.running) t.finish();
      if (ground.current) ground.current.style.background = color;
    }
  }, [current, key, color]);

  // The focused tab was taken away: the open one takes the focus instead of the page.
  const focused = useRef<string | null>(null);
  useEffect(() => {
    if (focused.current === null || tabs.some((t) => t.value === focused.current && !t.disabled)) return;
    focused.current = null;
    // A tab that was turned off may still count as focused, and hears no key.
    const at = document.activeElement;
    if (at && at !== document.body && !(at instanceof HTMLButtonElement && at.disabled && root.current?.contains(at))) return;
    root.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
  }, [tabs]);

  const pick = (next: string) => {
    if (next === current) return;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const at = all.indexOf(e.target as HTMLButtonElement);
    if (at < 0) return;
    const next = nextTabIndex(
      all.map((b) => b.disabled),
      at,
      e.key,
      "horizontal",
      getComputedStyle(e.currentTarget).direction === "rtl",
    );
    if (next === null) return;
    e.preventDefault();
    all[next]!.focus();
    if (activationMode === "automatic") pick(tabs[next]!.value);
  };

  if (!open) return null;
  // An open tab that is disabled cannot take the Tab key: then the first one that can does.
  const stop = open.disabled ? tabs.find((t) => !t.disabled)?.value : current;
  const pages = keepMounted ? tabs : [open];
  const hasPages = tabs.some((t) => t.content !== undefined && t.content !== null);

  return (
    <div
      ref={root}
      data-slot="marble-tabs"
      className={cn("group/marble @container relative w-full min-w-0", className)}
      style={{ "--su-marble": marble ?? "var(--su-marble-color, var(--chart-5))" } as CSSProperties}
    >
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="flex flex-wrap items-baseline gap-x-[0.38em] gap-y-0 pt-[0.62em] font-extrabold tracking-[-0.035em] select-none"
        style={{ fontSize: size, marginInline: "-0.12em" }}
      >
        {tabs.map((tab, i) => {
          const selected = tab.value === current;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={selected}
              aria-controls={hasPages && (keepMounted || selected) ? `${id}-panel-${i}` : undefined}
              tabIndex={tab.value === stop ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => pick(tab.value)}
              onFocus={() => (focused.current = tab.value)}
              onBlur={() => (focused.current = null)}
              className={cn(
                "group/tab min-h-11 min-w-0 max-w-full cursor-pointer rounded-[0.16em] px-[0.12em] py-[0.08em] text-start leading-[1.12] transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                selected ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                "disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:text-muted-foreground [-webkit-tap-highlight-color:transparent]",
                focusRing,
              )}
            >
              <span className="sr-only">{tab.label}</span>
              {/* Letters that can move are boxes, and boxes follow the page's direction, not the script's: so the word says its own. */}
              <span aria-hidden="true" dir={labelDir(tab.label)}>
                {words[i]!.map((word, w) => (
                  <span key={w}>
                    {w > 0 && " "}
                    <span className="inline-block whitespace-nowrap">
                      {word.map((piece, n) =>
                        piece.hole ? (
                          <span key={n} data-hole={tab.value} className={cn("relative inline-block", HOLE[piece.hole])}>
                            <span
                              className={cn(
                                "absolute inset-0 rounded-full border-current transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
                                piece.hole === "stop" ? "border-[0.045em]" : "border-[0.085em]",
                                !selected && "group-enabled/tab:group-hover/tab:scale-[1.14]",
                              )}
                            />
                            {selected && <Marble className="absolute inset-0 size-full group-data-[travel]/marble:invisible" />}
                          </span>
                        ) : (
                          <span key={n} data-key="" className="inline-block origin-[50%_82%] whitespace-pre">
                            {piece.text}
                          </span>
                        ),
                      )}
                    </span>
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {hasPages && (
        <div className={cn("relative mt-4 min-w-0", tinted && "overflow-hidden rounded-[min(20px,calc(var(--radius,1rem)*99))]")}>
          {tinted && <div ref={ground} aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ background: firstColor ?? undefined }} />}
          {pages.map((tab) => {
            const i = tabs.indexOf(tab);
            const selected = tab.value === current;
            return (
              <div
                key={tab.value}
                role="tabpanel"
                id={`${id}-panel-${i}`}
                aria-labelledby={`${id}-tab-${i}`}
                hidden={!selected}
                tabIndex={0}
                className={cn("relative min-w-0 rounded-[inherit]", focusRing, tinted && "p-5 focus-visible:-outline-offset-2 @xl:p-7", panelClassName)}
              >
                <div className="group-data-changed/marble:animate-[su-marble-tabs-in_260ms_var(--su-ease-out)] motion-reduce:animate-none!">{tab.content}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* The marble on its way. At rest it is hidden and the hole of the open tab shows one. */}
      <div ref={ball} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 z-10 will-change-transform group-data-[travel]/marble:visible">
        <Marble className="size-full" />
      </div>
    </div>
  );
}

export default MarbleTabs;
