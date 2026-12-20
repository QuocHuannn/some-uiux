"use client";
/** @registry name="tool-beam" type="ui" title="Tool beam" description="Your product between the tools it connects, with data flowing along curved beams; hover to focus, click to pause." */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { initials } from "@/lib/some-uiux/status";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { cubic, cubicPath, hueAt, type Pt } from "./illust-utils";
import { MOTION_GATE, useLive } from "./use-in-view";

export interface BeamTool {
  name: string;
  icon?: ReactNode;
  /**
   * Right-side tools with `records` only: the fraction of hub output delivered here, 0 to 1 (default 1). At 0.25 the
   * tool gets records 4, 8, 12 and so on, and a "1 in 4" tag appears under its tile.
   */
  share?: number;
}

/** Opt-in record flow: discrete records replace the beam pulses and the hub counts them. */
export interface BeamRecords {
  /** Initial value of the counter. Default 0. */
  start?: number;
  /** Noun shown beside the number in the hub's pill. Default "records". */
  label?: string;
  /** Locale for the count's digit grouping. Default "en-US", so the server and the browser agree. */
  locale?: string;
}

export interface ToolBeamProps {
  /** Tools on the left: they feed your product (pulses flow in). Up to 4. */
  left?: BeamTool[];
  /** Tools on the right: your product acts on them (pulses flow out). Up to 4. */
  right?: BeamTool[];
  /** Your product's tile in the middle. */
  hub?: ReactNode;
  /** Name of the hub, for the accessible label. Default "Your app". */
  hubLabel?: string;
  /** Pill under the hub. Default "N connected". */
  caption?: ReactNode;
  /** Playback speed. 1 = a pulse every 2.4s per beam. */
  speed?: number;
  paused?: boolean;
  /**
   * Draw individual records instead of pulses. Inbound beams carry rings, the hub counts each arrival in its pill, and
   * outbound beams carry filled squares to the right tools (thinned by `share`). A held tool neither sends nor
   * receives. `true` uses the defaults.
   */
  records?: boolean | BeamRecords;
  className?: string;
}

const W = 560;
const H = 300;
const HUB: Pt = { x: W / 2, y: H / 2 };

/** A coloured letter tile for the demo tools, which are invented products without logos. */
const mono = (letter: string, bg: string) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill={bg} />
    <text x="12" y="16.5" textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff" fontFamily="inherit">{letter}</text>
  </svg>
);

const DEFAULT_LEFT: BeamTool[] = [{ name: "Mail", icon: mono("M", "#0369a1") }, { name: "Pagebook", icon: mono("P", "#334155") }, { name: "Files" }];
const DEFAULT_RIGHT: BeamTool[] = [{ name: "Huddle", icon: mono("H", "#7c3aed") }, { name: "Forge", icon: mono("F", "#1f2937") }, { name: "Ticketry", icon: mono("T", "#c2410c") }, { name: "Main DB" }];

export interface BeamSeat {
  side: "left" | "right";
  at: Pt;
  /** Path from the tool to the hub's edge. */
  d: string;
  /** The cubic's four points, in drawing order (left: tool to hub, right: hub to tool). */
  pts: [Pt, Pt, Pt, Pt];
}

/**
 * Seats for up to 4 tools per side. Each side is a gentle arc (outer tools tuck in toward the hub), and
 * every beam leaves its tool horizontally, then eases into the hub's side.
 */
export function beamLayout(left: number, right: number): BeamSeat[] {
  const side = (count: number, dir: -1 | 1): BeamSeat[] => {
    const n = Math.max(0, Math.min(4, count));
    const gap = n > 3 ? 64 : 76;
    return Array.from({ length: n }, (_, i) => {
      const off = (i - (n - 1) / 2) * gap;
      const at = { x: HUB.x + dir * (196 - Math.abs(off) * 0.32), y: HUB.y + off };
      const edge = { x: HUB.x + dir * 38, y: HUB.y + off * 0.18 };
      const mid = (at.x + edge.x) / 2;
      const p: [Pt, Pt, Pt, Pt] = dir < 0 ? [at, { x: mid, y: at.y }, { x: mid, y: edge.y }, edge] : [edge, { x: mid, y: edge.y }, { x: mid, y: at.y }, at];
      return { side: dir < 0 ? "left" : "right", at, d: cubicPath(...p), pts: p } as BeamSeat;
    });
  };
  return [...side(left, -1), ...side(right, 1)];
}

const CSS = `
@keyframes sutb-flow { from { stroke-dashoffset: 0 } to { stroke-dashoffset: -100 } }
@keyframes sutb-dot { 0%, 100% { transform: scale(.9); opacity: .6 } 50% { transform: scale(1.15); opacity: 1 } }
@keyframes sutb-halo { 0%, 100% { opacity: .5; transform: scale(.96) } 50% { opacity: .85; transform: scale(1.04) } }
[data-su-ill="tool-beam"] [data-beam][data-hold="true"] * { animation-play-state: paused !important; }
${MOTION_GATE}
`;

const SURFACE =
  "bg-card [border:1px_solid_color-mix(in_srgb,var(--foreground)_10%,transparent)] shadow-[0_1px_2px_rgb(0_0_0/0.06),0_6px_18px_-10px_rgb(0_0_0/0.25)] dark:[background:color-mix(in_srgb,var(--card)_78%,#000)]";

function HubGlyph() {
  // A neutral stacked-layers mark; pass `hub` for your own logo.
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5 20.5 8 12 12.5 3.5 8Z" />
      <path d="M3.5 12 12 16.5 20.5 12" strokeOpacity={0.6} />
      <path d="M3.5 16 12 20.5 20.5 16" strokeOpacity={0.35} />
    </svg>
  );
}

const pct = (p: Pt): CSSProperties => ({ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` });

/* ── Records (opt-in) ── */

/** Pool sizes: enough for four sources and four destinations at any speed, since a record's trip scales with the period. */
const IN_POOL = 10;
const OUT_POOL = 20;
const easeInOut = (u: number) => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, u))) / 2;
/** "1 in 4" for even fractions, a percentage otherwise. */
const shareTag = (s: number) => (Math.abs(1 / s - Math.round(1 / s)) < 0.02 ? `1 in ${Math.round(1 / s)}` : `${Math.round(s * 100)}%`);
const shareOf = (t: BeamTool) => (t.share !== undefined && Number.isFinite(t.share) ? Math.min(1, Math.max(0, t.share)) : 1);

/** 41 points along a beam with their cumulative distance, so `pointOn` can map a fraction of length to a position. */
interface Leg {
  pts: Pt[];
  lens: number[];
}
function legOf(p: [Pt, Pt, Pt, Pt]): Leg {
  const pts: Pt[] = [];
  const lens: number[] = [];
  let total = 0;
  for (let i = 0; i <= 40; i++) {
    const q = cubic(...p, i / 40);
    const prev = pts[i - 1];
    if (prev) total += Math.hypot(q.x - prev.x, q.y - prev.y);
    pts.push(q);
    lens.push(total);
  }
  return { pts, lens };
}
function pointOn(leg: Leg, u: number): Pt {
  const total = leg.lens[leg.lens.length - 1] ?? 0;
  const want = Math.min(1, Math.max(0, u)) * total;
  let i = 1;
  while (i < leg.lens.length - 1 && (leg.lens[i] ?? 0) < want) i++;
  const a = leg.pts[i - 1] ?? leg.pts[0]!;
  const b = leg.pts[i] ?? a;
  const la = leg.lens[i - 1] ?? 0;
  const span = (leg.lens[i] ?? la) - la || 1;
  const f = (want - la) / span;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

interface FlowConfig {
  inKeys: string[];
  outKeys: string[];
  inLegs: Leg[];
  outLegs: Leg[];
  shares: number[];
  held: Set<string>;
  focus: string | null;
  period: number;
  start: number;
  locale: string;
}

/**
 * Record scheduler. Its clock advances by at most 64ms a frame (a hidden tab never jumps). Left tools emit in turn;
 * an arrival at the hub bumps the counter and spawns one copy per right tool whose share admits it. A fixed set of
 * pooled SVG nodes is positioned by attribute writes, so the component itself re-renders only on prop or state changes.
 */
class RecordFlow {
  private cfg: FlowConfig = { inKeys: [], outKeys: [], inLegs: [], outLegs: [], shares: [], held: new Set(), focus: null, period: 2.4, start: 0, locale: "en-US" };
  private t = 0;
  private nextAt = 0;
  private k = 0;
  private m = 0;
  private count = 0;
  private shown = "";
  private inbound: { src: number; born: number }[] = [];
  private outbound: { dst: number; born: number }[] = [];
  private dots: SVGElement[] = [];
  private squares: SVGElement[] = [];
  private counter: HTMLElement | null = null;
  private hub: HTMLElement | null = null;
  private tiles = new Map<string, HTMLElement>();
  private raf = 0;
  private last = 0;
  private warm = false;
  private fmt = new Intl.NumberFormat("en-US");

  bind(root: HTMLElement | null) {
    if (!root) return;
    this.dots = [...root.querySelectorAll<SVGElement>("[data-record=in]")];
    this.squares = [...root.querySelectorAll<SVGElement>("[data-record=out]")];
    this.counter = root.querySelector<HTMLElement>("[data-record-count]");
    this.hub = root.querySelector<HTMLElement>("[data-record-hub]");
    this.tiles = new Map([...root.querySelectorAll<HTMLElement>("[data-tool]")].map((el) => [el.dataset.tool ?? "", el]));
  }

  configure(next: FlowConfig) {
    const shape = next.inKeys.join("|") !== this.cfg.inKeys.join("|") || next.outKeys.join("|") !== this.cfg.outKeys.join("|");
    if (next.start !== this.cfg.start || next.locale !== this.cfg.locale) {
      this.count = next.start;
      this.fmt = new Intl.NumberFormat(next.locale);
    }
    if (next.period !== this.cfg.period) {
      // A speed change keeps every record where it is on its beam (ages scale with the period), so nothing jumps
      // ahead and no batch of records lands at once.
      const k = next.period / this.cfg.period;
      for (const r of this.inbound) r.born = this.t - (this.t - r.born) * k;
      for (const r of this.outbound) r.born = this.t - (this.t - r.born) * k;
      this.nextAt = this.t + (this.nextAt - this.t) * k;
    }
    this.cfg = next;
    if (shape) {
      this.inbound = this.inbound.filter((r) => r.src < next.inKeys.length);
      this.outbound = this.outbound.filter((r) => r.dst < next.outKeys.length);
    }
  }

  start() {
    if (this.raf) return;
    if (!this.warm) {
      // Fill the beams before the first frame, without counting, so the flow does not start empty.
      this.warm = true;
      const keep = this.count;
      for (let i = 0; i < 60; i++) this.step(this.cfg.period / 25, true);
      this.count = keep;
    }
    this.last = performance.now();
    const loop = (now: number) => {
      this.step(Math.min(64, now - this.last) / 1000, false);
      this.last = now;
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Still frame for reduced motion: a ring part way along every live inbound beam and a square on every live outbound one. */
  still() {
    this.stop();
    const c = this.cfg;
    this.inbound = c.inKeys.flatMap((key, src) => (c.held.has(key) ? [] : [{ src, born: this.t - this.legIn() * 0.55 }]));
    this.outbound = c.outKeys.flatMap((key, dst) => (c.held.has(key) || !c.shares[dst] ? [] : [{ dst, born: this.t - this.legOut() * 0.45 }]));
    this.draw();
  }

  private legIn() {
    return this.cfg.period * 0.6;
  }
  private legOut() {
    return this.cfg.period * 0.6;
  }

  private step(dt: number, quiet: boolean) {
    const c = this.cfg;
    const nIn = c.inKeys.length;
    this.t += dt;
    const gap = c.period / Math.max(1, nIn);
    if (this.nextAt < this.t - gap * 4) this.nextAt = this.t; // a long pause: do not burst on resume
    while (nIn && this.t >= this.nextAt) {
      const src = this.k++ % nIn;
      if (!c.held.has(c.inKeys[src] ?? "") && this.inbound.length < IN_POOL) this.inbound.push({ src, born: this.nextAt });
      this.nextAt += gap;
    }
    const inDur = this.legIn();
    const outDur = this.legOut();
    for (let i = this.inbound.length - 1; i >= 0; i--) {
      const r = this.inbound[i]!;
      if (this.t - r.born < inDur) continue;
      this.inbound.splice(i, 1);
      this.m++;
      this.count++;
      if (!quiet) this.hub?.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.06)", offset: 0.35 }, { transform: "scale(1)" }], { duration: 300, easing: "ease-out" });
      c.outKeys.forEach((key, dst) => {
        const s = c.shares[dst] ?? 1;
        if (c.held.has(key) || Math.floor(this.m * s) === Math.floor((this.m - 1) * s) || this.outbound.length >= OUT_POOL) return;
        this.outbound.push({ dst, born: r.born + inDur });
      });
    }
    for (let i = this.outbound.length - 1; i >= 0; i--) {
      const r = this.outbound[i]!;
      if (this.t - r.born < outDur) continue;
      this.outbound.splice(i, 1);
      if (!quiet) this.tiles.get(c.outKeys[r.dst] ?? "")?.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.07)", offset: 0.3 }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    }
  }

  private draw() {
    const c = this.cfg;
    const place = (el: SVGElement | undefined, leg: Leg | undefined, u: number, key: string, fadeIn: number, fadeOut: number) => {
      if (!el || !leg) return;
      const p = pointOn(leg, easeInOut(u));
      const edge = Math.min(1, u / fadeIn, (1 - u) / fadeOut);
      const dim = c.focus !== null && c.focus !== key ? 0.25 : 1;
      el.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
      el.style.opacity = (Math.max(0, edge) * dim).toFixed(3);
    };
    const inDur = this.legIn();
    const outDur = this.legOut();
    this.dots.forEach((el, i) => {
      const r = this.inbound[i];
      if (!r) return void (el.style.opacity = "0");
      place(el, c.inLegs[r.src], (this.t - r.born) / inDur, c.inKeys[r.src] ?? "", 0.08, 0.1);
    });
    this.squares.forEach((el, i) => {
      const r = this.outbound[i];
      if (!r) return void (el.style.opacity = "0");
      place(el, c.outLegs[r.dst], (this.t - r.born) / outDur, c.outKeys[r.dst] ?? "", 0.1, 0.08);
    });
    const text = this.fmt.format(this.count);
    if (text !== this.shown && this.counter) {
      this.shown = text;
      this.counter.textContent = text;
    }
  }
}

/**
 * Your product in the middle, the tools it connects to on both sides. Pulses flow in from the left and
 * out to the right along curved beams. Hover or focus a tool to bring its beam forward; click it to pause
 * that beam. CSS-only motion that pauses offscreen; reduced motion shows the still scene.
 */
export function ToolBeam({ left = DEFAULT_LEFT, right = DEFAULT_RIGHT, hub, hubLabel = "Your app", caption, speed = 1, paused, records, className }: ToolBeamProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(root, paused);
  const [focus, setFocus] = useState<string | null>(null);
  const [held, setHeld] = useState<Set<string>>(() => new Set());
  const l = left.slice(0, 4);
  const r = right.slice(0, 4);
  const seats = beamLayout(l.length, r.length);
  const tools = [...l, ...r].flatMap((t, i) => {
    const seat = seats[i];
    return seat ? [{ ...t, key: `${i < l.length ? "l" : "r"}:${t.name}`, seat, hue: hueAt(i) }] : [];
  });
  const period = 2.4 / Math.max(0.1, speed);
  const count = tools.length;
  const rec = records ? (records === true ? {} : records) : null;
  const recStart = rec?.start ?? 0;
  const recLocale = rec?.locale ?? "en-US";
  const [flow] = useState(() => new RecordFlow());
  const inKeys = tools.filter((t) => t.seat.side === "left").map((t) => t.key);
  const outTools = tools.filter((t) => t.seat.side === "right");
  const flowShape = rec ? `${inKeys.join("|")}>${outTools.map((t) => `${t.key}@${shareOf(t)}`).join("|")}` : "";
  useLayoutEffect(() => {
    if (flowShape) flow.bind(root.current);
  }, [flow, flowShape]);
  useEffect(() => {
    if (!flowShape) return;
    const seatsNow = beamLayout(l.length, r.length);
    flow.configure({
      inKeys,
      outKeys: outTools.map((t) => t.key),
      inLegs: seatsNow.filter((s) => s.side === "left").map((s) => legOf(s.pts)),
      outLegs: seatsNow.filter((s) => s.side === "right").map((s) => legOf(s.pts)),
      shares: outTools.map(shareOf),
      held,
      focus,
      period,
      start: recStart,
      locale: recLocale,
    });
    if (reduced) flow.still();
    else if (live) flow.start();
    else flow.stop();
    return () => flow.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the tool lists matter through flowShape
  }, [flow, flowShape, held, focus, period, recStart, recLocale, live, reduced]);
  const toggle = (k: string) =>
    setHeld((h) => {
      const next = new Set(h);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  return (
    <div
      ref={root}
      data-su-ill="tool-beam"
      data-live={live}
      role="group"
      aria-label={
        rec
          ? `${hubLabel} takes records from ${l.map((t) => t.name).join(", ")} and sends them to ${r.map((t) => (shareOf(t) < 1 ? `${t.name} (gets ${shareOf(t) === 0 ? "none" : shareTag(shareOf(t))})` : t.name)).join(", ")}`
          : `${hubLabel} connected to ${tools.map((t) => t.name).join(", ")}`
      }
      className={cn("relative mx-auto w-full max-w-[560px] select-none [container-type:inline-size]", className)}
    >
      <style href="su-tool-beam" precedence="default">
        {CSS}
      </style>
      <div className="relative aspect-[560/300] w-full">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="absolute inset-0 size-full" fill="none">
          {tools.map((t, i) => {
            const dim = focus !== null && focus !== t.key;
            const on = focus === t.key;
            const hold = held.has(t.key);
            return (
              <g key={t.key} data-beam={t.key} data-hold={hold} style={{ opacity: dim ? 0.25 : 1, transition: "opacity 300ms var(--su-ease-out)" }}>
                <path d={t.seat.d} stroke="currentColor" strokeOpacity={on ? 0.28 : rec ? 0.18 : 0.13} strokeWidth={on ? 1.6 : 1.25} />
                {/* Two pulses per beam: a soft wide one and a bright core, running the same dash. Records replace them. */}
                {!rec && [6, 2].map((w) => (
                  <path
                    key={w}
                    d={t.seat.d}
                    pathLength={100}
                    stroke={t.hue}
                    strokeWidth={w}
                    strokeOpacity={w === 6 ? 0.16 : hold ? 0.45 : 0.9}
                    strokeLinecap="round"
                    strokeDasharray="10 40"
                    style={{ animation: `sutb-flow ${(on ? period * 0.7 : period) * 2}s linear ${(-i * period * 0.37).toFixed(2)}s infinite` }}
                  />
                ))}
              </g>
            );
          })}
          {rec && (
            // Pooled record nodes. Before the hub a record is a ring, after it a filled square, so the change reads without colour.
            <g data-records="">
              {Array.from({ length: IN_POOL }, (_, i) => (
                <circle key={`i${i}`} data-record="in" r={3.6} fill="var(--card)" stroke={hueAt(0)} strokeWidth={1.6} style={{ opacity: 0 }} />
              ))}
              {Array.from({ length: OUT_POOL }, (_, i) => (
                <rect key={`o${i}`} data-record="out" x={-3.6} y={-3.6} width={7.2} height={7.2} rx={1.6} fill={hueAt(0)} style={{ opacity: 0 }} />
              ))}
            </g>
          )}
        </svg>

        {/* Hub */}
        <div className="absolute -translate-x-1/2 -translate-y-1/2" style={pct(HUB)} aria-hidden="true">
          <div
            className="absolute -inset-[5cqw] rounded-full [animation:sutb-halo_4s_ease-in-out_infinite]"
            style={{ background: `radial-gradient(closest-side, color-mix(in srgb, ${hueAt(0)} 22%, transparent), transparent)` }}
          />
          <div data-record-hub={rec ? "" : undefined} className={cn("relative grid size-[13cqw] place-items-center rounded-[3.8cqw] text-foreground", SURFACE)}>
            <span className="grid size-[6cqw] place-items-center [&>*]:size-full [&_svg]:size-full">{hub ?? <HubGlyph />}</span>
          </div>
        </div>
        <div className="absolute -translate-x-1/2" style={{ left: "50%", top: `${((HUB.y + 46) / H) * 100}%` }}>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-card px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_9%,transparent)] tabular-nums dark:[background:color-mix(in_srgb,var(--card)_78%,#000)]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500 [animation:sutb-dot_2.4s_ease-in-out_infinite]" />
            {caption ??
              (rec ? (
                <>
                  <span data-record-count="">{new Intl.NumberFormat(recLocale).format(recStart)}</span> {rec.label ?? "records"}
                </>
              ) : (
                `${count} connected`
              ))}
          </span>
        </div>

        {/* Tools */}
        {tools.map((t) => {
          const dim = focus !== null && focus !== t.key;
          const hold = held.has(t.key);
          return (
            <button
              key={t.key}
              type="button"
              data-tool={rec ? t.key : undefined}
              aria-pressed={hold}
              aria-label={`${t.name}: ${hold ? "resume" : "pause"} its beam`}
              onPointerEnter={() => setFocus(t.key)}
              onPointerLeave={() => setFocus((f) => (f === t.key ? null : f))}
              onFocus={() => setFocus(t.key)}
              onBlur={() => setFocus((f) => (f === t.key ? null : f))}
              onClick={() => toggle(t.key)}
              style={{ ...pct(t.seat.at), ["--hue" as string]: t.hue }}
              className={cn(
                "absolute grid size-[9.4cqw] -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-[2.8cqw]",
                "transition-[opacity,scale,box-shadow] duration-(--su-dur-slow) ease-(--su-ease-out) hover:scale-105 motion-reduce:transition-none",
                SURFACE,
                focusRing,
                dim && "opacity-40",
                hold && "[box-shadow:0_0_0_1.5px_color-mix(in_srgb,var(--hue)_55%,transparent)]",
              )}
            >
              {t.icon || toolIcon(t.name) ? (
                <span className="grid size-[4.4cqw] place-items-center [&>*]:size-full [&_svg]:size-full">{t.icon ?? toolIcon(t.name)}</span>
              ) : (
                <span className="text-[2.6cqw] font-semibold text-muted-foreground">{initials(t.name)}</span>
              )}
              {hold && (
                <span aria-hidden="true" className="absolute -right-[1cqw] -top-[1cqw] grid size-[3.6cqw] place-items-center rounded-full bg-foreground text-background">
                  <svg viewBox="0 0 12 12" className="size-[2cqw]" fill="currentColor">
                    <rect x="3" y="2.5" width="2" height="7" rx=".6" />
                    <rect x="7" y="2.5" width="2" height="7" rx=".6" />
                  </svg>
                </span>
              )}
            </button>
          );
        })}

        {/* Share tags under the tools that take only some records. */}
        {rec &&
          outTools
            .filter((t) => shareOf(t) < 1)
            .map((t) => (
              <span
                key={`share:${t.key}`}
                aria-hidden="true"
                className="pointer-events-none absolute -translate-x-1/2 translate-y-[5.6cqw] whitespace-nowrap rounded-full bg-card px-1.5 py-px text-[10.5px] font-medium tabular-nums text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_9%,transparent)] dark:[background:color-mix(in_srgb,var(--card)_78%,#000)]"
                style={pct(t.seat.at)}
              >
                {shareOf(t) === 0 ? "none" : shareTag(shareOf(t))}
              </span>
            ))}
      </div>
    </div>
  );
}

export default ToolBeam;
