"use client";
/** @registry name="multi-region-failover" type="ui" title="Multi-Region Failover" description="Requests stream through a traffic manager to two regions; the primary loses instances, fails three health checks and is taken out of rotation, the secondary absorbs the load, and after three passing checks the primary's share ramps back." */

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, MapPin, Split, Users, X } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { cubic, type Pt } from "@/components/ui/some-uiux/illustrations/illust-utils";
import { useStory } from "@/components/ui/some-uiux/illustration-story/use-story";
import { StepScrubber, type ScrubberStep } from "@/components/ui/some-uiux/illustration-story/step-scrubber";
import { FAILOVER_DURATIONS, POOL, failoverFrame, failoverStarts, failureOrder, requestsAt, type RegionFrame } from "./multi-region-failover-plan";

export type FailoverNodeKey = "clients" | "manager" | "primary" | "secondary";

export interface FailoverNode {
  /** One or two words. */
  label?: string;
  /** A short second line, e.g. a region code. Hidden on narrow cards. */
  meta?: string;
  icon?: ReactNode;
}

export interface MultiRegionFailoverProps {
  /** The name the traffic manager answers for; the manager's second line. */
  hostname?: string;
  /** Requests per second from all clients. */
  rps?: number;
  /** Primary share of traffic while both regions are healthy, 0.5–0.95. */
  primaryShare?: number;
  /** Instances per region, 4–12. */
  instances?: number;
  /** Primary instances that go down during the outage, 1 to instances. */
  failing?: number;
  /** Median latency of the primary and the secondary in ms; the secondary climbs about 30% while it takes the whole load. */
  latency?: [number, number];
  /** Overrides per node. */
  nodes?: Partial<Record<FailoverNodeKey, FailoverNode>>;
  /** Heading; also names the group. */
  title?: string;
  /** Pace multiplier; 0 holds the frame. */
  speed?: number;
  /** Holds the story; turning it off plays again. */
  paused?: boolean;
  /** Starts once half the card is on screen. With reduced motion it opens on the moment of failover and waits. */
  autoPlay?: boolean;
  /** Starts over after the ramp back (the last frame equals the first). */
  loop?: boolean;
  /** Shows the step scrubber and caption. */
  controls?: boolean;
  /** Accessible description of the drawing; written from the props when left out. */
  label?: string;
  className?: string;
  /** --su-failover-accent colours requests, lit routes and the primary's share (default --chart-1); --su-failover-second the secondary's share (default sky-500). */
  style?: CSSProperties;
}

const REGIONS = ["primary", "secondary"] as const;
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const pct = (v: number) => `${Math.round(v * 100)}%`;
const glide = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function setText(el: Element | null | undefined, v: string) {
  if (el && el.textContent !== v) el.textContent = v;
}
function setAttr(el: Element | null | undefined, k: string, v: string) {
  if (el && el.getAttribute(k) !== v) el.setAttribute(k, v);
}

interface Geo {
  w: number;
  h: number;
  /** Clients bottom → manager top, and manager bottom → each region top (cubic control points). */
  inA: Pt;
  inB: Pt;
  out: Record<(typeof REGIONS)[number], [Pt, Pt, Pt, Pt]>;
}

interface RegionEls {
  card?: HTMLElement;
  status?: HTMLElement;
  inst: HTMLElement[];
  checks: HTMLElement[];
  rps?: HTMLElement;
  lat?: HTMLElement;
}

const STATUS_WORDS: Record<RegionFrame["status"]["kind"], (n: number) => string> = {
  healthy: () => "In service",
  failing: (n) => `Check ${n} of 3 failed`,
  out: () => "Removed from pool",
  repairing: () => "Replacing instances",
  passing: (n) => `Check ${n} of 3 passed`,
  warming: (n) => (n > 0 ? `Slow start ${n}%` : "Slow start"),
};

export function MultiRegionFailover({
  hostname = "api.copperline.app",
  rps = 4800,
  primaryShare = 0.7,
  instances = 8,
  failing = 5,
  latency = [41, 47],
  nodes,
  title = "Regional failover",
  speed = 1,
  paused = false,
  autoPlay = true,
  loop = true,
  controls = true,
  label,
  className,
  style,
}: MultiRegionFailoverProps) {
  const share = Math.min(0.95, Math.max(0.5, primaryShare));
  const count = Math.round(Math.min(12, Math.max(4, instances)));
  const down = Math.round(Math.min(count, Math.max(1, failing)));
  const order = useMemo(() => failureOrder(count, down), [count, down]);
  const input = useMemo(() => ({ share, instances: count, order }), [share, count, order]);
  const [latA, latB] = latency;
  const starts = useMemo(() => failoverStarts(FAILOVER_DURATIONS), []);
  const total = FAILOVER_DURATIONS.reduce((a, b) => a + b, 0);

  const defaults: Record<FailoverNodeKey, Required<FailoverNode>> = {
    clients: { label: "Clients", meta: "Web and mobile", icon: <Users /> },
    manager: { label: "Traffic manager", meta: hostname, icon: <Split /> },
    primary: { label: "Osaka", meta: "Primary", icon: <MapPin /> },
    secondary: { label: "Sydney", meta: "Secondary", icon: <MapPin /> },
  };
  const node = (k: FailoverNodeKey) => ({ ...defaults[k], ...nodes?.[k] });
  const A = node("primary").label;
  const B = node("secondary").label;

  const steps: ScrubberStep[] = [
    { label: "Steady", text: `The traffic manager sends ${pct(share)} of requests to ${A} and ${pct(1 - share)} to ${B}.` },
    { label: "Trouble", text: `${A} loses ${down} of its ${count} instances. Requests that land on them come back as errors, and its health probe starts reporting failures.` },
    { label: "Out", text: `A third failed check removes ${A} from the pool, and the traffic manager hands its share to ${B}.` },
    { label: "Absorb", text: `${B} serves every request, a little slower, while ${A} replaces its broken instances.` },
    { label: "Recover", text: `${A} has to pass three checks in a row before it may take traffic again.` },
    { label: "Ramp back", text: `Its share returns gradually, so fresh instances warm up before the full ${pct(share)} arrives.` },
  ];
  const description =
    label ??
    `${title}. Clients send ${compact.format(rps)} requests a second to ${hostname}. A traffic manager splits them, ${pct(share)} to ${A} and ${pct(1 - share)} to ${B}. ${down} of ${A}'s ${count} instances fail, requests there start returning errors, and after three failed health checks ${A} is taken out of rotation while ${B} takes all traffic. Once ${A} is repaired and passes three checks, its share ramps back to ${pct(share)}.`;

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const els = useRef<{ region: Record<(typeof REGIONS)[number], RegionEls>; splitA?: HTMLElement; splitB?: HTMLElement; share: Partial<Record<(typeof REGIONS)[number], HTMLElement>>; lit: Partial<Record<(typeof REGIONS)[number], SVGPathElement>>; dots: SVGCircleElement[] }>({ region: { primary: { inst: [], checks: [] }, secondary: { inst: [], checks: [] } }, lit: {}, share: {}, dots: [] });
  const readout = useRef<HTMLSpanElement>(null);
  const [geo, setGeo] = useState<Geo | null>(null);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const q = <T extends Element>(s: string, from: ParentNode = el) => from.querySelector<T>(s) ?? undefined;
    const E = els.current;
    for (const r of REGIONS) {
      const card = q<HTMLElement>(`[data-node="${r}"]`);
      E.region[r] = {
        card,
        status: card && q<HTMLElement>("[data-status]", card),
        inst: card ? [...card.querySelectorAll<HTMLElement>("[data-inst]")] : [],
        checks: card ? [...card.querySelectorAll<HTMLElement>("[data-check]")] : [],
        rps: card && q<HTMLElement>("[data-rps]", card),
        lat: card && q<HTMLElement>("[data-lat]", card),
      };
    }
    E.splitA = q("[data-split=a]");
    E.splitB = q("[data-split=b]");
    const read = () => {
      const box = el.getBoundingClientRect();
      const rect = (s: string) => el.querySelector(s)?.getBoundingClientRect();
      const c = rect('[data-node="clients"]');
      const m = rect('[data-node="manager"]');
      const a = rect('[data-node="primary"]');
      const b = rect('[data-node="secondary"]');
      if (!c || !m || !a || !b) return;
      const pt = (x: number, y: number) => ({ x: Math.round((x - box.left) * 10) / 10, y: Math.round((y - box.top) * 10) / 10 });
      const mid = (r: DOMRect) => r.left + r.width / 2;
      const from = pt(mid(m), m.bottom);
      const curve = (r: DOMRect): [Pt, Pt, Pt, Pt] => {
        const to = pt(mid(r), r.top);
        const dy = to.y - from.y;
        return [from, { x: from.x, y: from.y + dy * 0.55 }, { x: to.x, y: to.y - dy * 0.55 }, to];
      };
      const next: Geo = { w: box.width, h: box.height, inA: pt(mid(c), c.bottom), inB: pt(mid(m), m.top), out: { primary: curve(a), secondary: curve(b) } };
      setGeo((g) => (g && JSON.stringify(g) === JSON.stringify(next) ? g : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count]);

  const draw = useCallback(
    (at: number) => {
      const f = failoverFrame(at, starts, total, input);
      const E = els.current;
      setText(readout.current, f.errors > 0.0005 ? `${(f.errors * 100).toFixed(1)}% of requests failing` : "All requests served");
      setAttr(readout.current, "data-bad", String(f.errors > 0.0005));
      if (E.splitA) E.splitA.style.transform = `scaleX(${f.weight.toFixed(4)})`;
      if (E.splitB) E.splitB.style.transform = `scaleX(${(1 - f.weight).toFixed(4)})`;
      setText(E.share.primary, pct(f.weight));
      setText(E.share.secondary, pct(1 - f.weight));
      for (const r of REGIONS) {
        const R = E.region[r];
        const rf = r === "primary" ? f.primary : f.secondary;
        const w = r === "primary" ? f.weight : 1 - f.weight;
        setAttr(R.card, "data-tone", rf.status.tone);
        setAttr(R.status, "data-tone", rf.status.tone);
        setText(R.status?.lastElementChild, STATUS_WORDS[rf.status.kind](rf.status.n));
        R.inst.forEach((el, k) => setAttr(el, "data-up", String(rf.up[k] ?? true)));
        R.checks.forEach((el, k) => setAttr(el, "data-check", rf.checks[k] ?? "pass"));
        const load = rps * w;
        setText(R.rps, load < 1 ? "No traffic" : `${compact.format(load)} requests/s`);
        const ms = r === "primary" ? latA : latB * (1 + 0.3 * Math.max(0, (f.secondaryLoad - (1 - share)) / share));
        setText(R.lat, load < 1 ? "" : `${Math.round(ms)} ms median`);
        setAttr(E.lit[r], "stroke-opacity", (0.15 + 0.85 * w).toFixed(3));
      }
      if (!geo) return;
      const dots = requestsAt(at, starts, total, input);
      const used = new Set<number>();
      for (const d of dots) {
        const slot = ((d.k % POOL) + POOL) % POOL;
        used.add(slot);
        const c = E.dots[slot];
        if (!c) continue;
        let p: Pt;
        let o = 1;
        if (d.leg === "in") {
          const t = glide(d.t);
          p = { x: geo.inA.x + (geo.inB.x - geo.inA.x) * t, y: geo.inA.y + (geo.inB.y - geo.inA.y) * t };
          o = Math.min(1, d.t / 0.15);
        } else {
          const [p0, p1, p2, p3] = geo.out[d.to];
          p = cubic(p0, p1, p2, p3, glide(d.t));
          o = d.error ? 1 - Math.max(0, (d.t - 0.75) / 0.25) : 1 - Math.max(0, (d.t - 0.85) / 0.15);
        }
        setAttr(c, "cx", p.x.toFixed(1));
        setAttr(c, "cy", p.y.toFixed(1));
        setAttr(c, "opacity", o.toFixed(3));
        setAttr(c, "data-error", String(d.leg === "out" && d.error && d.t > 0.55));
      }
      E.dots.forEach((c, k) => {
        if (!used.has(k)) setAttr(c, "opacity", "0");
      });
    },
    [geo, input, starts, total, rps, share, latA, latB],
  );

  const story = useStory({ root, durations: FAILOVER_DURATIONS, draw, speed, paused, autoPlay, loop, initialStep: 2 });

  const nodeHead = (k: FailoverNodeKey, extra?: ReactNode) => {
    const n = node(k);
    return (
      <span className="flex min-w-0 items-center gap-2">
        <span aria-hidden="true" className="flex size-6 flex-none items-center justify-center rounded-[7px] bg-muted text-muted-foreground [&_svg]:size-3.5">
          {n.icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] leading-4 font-medium @min-[560px]:text-[13px]">{n.label}</span>
          <span className="hidden truncate font-mono text-[11px] leading-4 text-muted-foreground @min-[440px]:block">{n.meta}</span>
        </span>
        {extra}
      </span>
    );
  };

  const region = (r: (typeof REGIONS)[number]) => (
    <div
      key={r}
      data-node={r}
      data-tone="ok"
      className="group/reg flex min-w-0 flex-col gap-2.5 rounded-[10px] bg-card p-2.5 shadow-[0_0_0_1px_var(--border)] transition-shadow duration-(--su-dur-slow) data-[tone=bad]:shadow-[0_0_0_1.5px_var(--destructive)] motion-reduce:transition-none @min-[560px]:p-3"
    >
      {nodeHead(r)}
      <span data-status="" data-tone="ok" className="group/st flex min-h-8 items-start gap-1.5 text-[11.5px] leading-4 @min-[440px]:min-h-4">
        <span className="mt-[5px] size-1.5 flex-none rounded-full transition-colors duration-(--su-dur) group-data-[tone=bad]/st:bg-destructive group-data-[tone=busy]/st:bg-(--su-failover-accent) group-data-[tone=ok]/st:bg-emerald-600 group-data-[tone=warn]/st:bg-amber-500 dark:group-data-[tone=ok]/st:bg-emerald-400 motion-reduce:transition-none" />
        <span className="line-clamp-2 min-w-0 text-foreground group-data-[tone=bad]/st:text-red-600 group-data-[tone=ok]/st:text-emerald-700 group-data-[tone=warn]/st:text-amber-700 dark:group-data-[tone=bad]/st:text-red-400 dark:group-data-[tone=ok]/st:text-emerald-400 dark:group-data-[tone=warn]/st:text-amber-400" />
      </span>
      <span className="flex flex-col gap-2.5 @min-[600px]:flex-row @min-[600px]:items-end @min-[600px]:justify-between @min-[600px]:gap-3">
        <span aria-hidden="true" className="grid w-max grid-cols-4 gap-1">
          {Array.from({ length: count }, (_, k) => (
            <span
              key={k}
              data-inst=""
              data-up="true"
              className="size-3.5 rounded-[3px] bg-muted shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_22%,transparent)] transition-[background-color,box-shadow] duration-(--su-dur) data-[up=false]:bg-[color-mix(in_oklab,var(--destructive)_18%,transparent)] data-[up=false]:shadow-[inset_0_0_0_1.5px_var(--destructive)] motion-reduce:transition-none @min-[600px]:size-[18px]"
            />
          ))}
        </span>
        <span className="flex flex-col gap-2.5 @min-[600px]:items-end">
          <span className="flex items-center gap-1.5 text-[11.5px] leading-4 text-muted-foreground">
            Checks
            {[0, 1, 2].map((k) => (
              <span key={k} data-check="pass" className="group/ck flex size-4 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--color-emerald-600)_14%,transparent)] text-emerald-700 data-[check=fail]:bg-[color-mix(in_oklab,var(--destructive)_14%,transparent)] data-[check=fail]:text-red-600 dark:text-emerald-400 dark:data-[check=fail]:text-red-400 [&_svg]:size-2.5">
                <Check className="group-data-[check=fail]/ck:hidden" strokeWidth={3} />
                <X className="hidden group-data-[check=fail]/ck:block" strokeWidth={3} />
              </span>
            ))}
          </span>
          <span className="flex min-h-8 flex-wrap gap-x-2 text-[11.5px] leading-4 tabular-nums @min-[440px]:min-h-4">
            <span data-rps="" className="text-foreground" />
            <span data-lat="" className="text-muted-foreground" />
          </span>
        </span>
      </span>
    </div>
  );

  return (
    <div
      ref={root}
      role="group"
      aria-label={title}
      data-su-ill="multi-region-failover"
      data-live={story.live}
      style={{ "--su-failover-accent": "var(--chart-1)", "--su-failover-second": "var(--color-sky-500)", "--su-story-accent": "var(--su-failover-accent)", ...style } as CSSProperties}
      className={cn("@container w-full max-w-[680px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <div className="p-4 @min-[480px]:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="min-w-0 text-[15px] font-semibold">{title}</h3>
          <span ref={readout} aria-hidden="true" data-bad="false" className="flex-none text-[12.5px] text-muted-foreground tabular-nums data-[bad=true]:text-red-600 dark:data-[bad=true]:text-red-400" />
        </div>

        <div ref={stage} role="img" aria-label={description} className="relative mt-4">
          <div className="flex justify-center">
            <div data-node="clients" className="w-[min(100%,18rem)] rounded-[10px] bg-card p-2.5 shadow-[0_0_0_1px_var(--border)]">
              {nodeHead("clients", <span className="flex-none text-[12px] text-muted-foreground tabular-nums">{compact.format(rps)} requests/s</span>)}
            </div>
          </div>
          <div className="h-10" />
          <div className="flex justify-center">
            <div data-node="manager" className="flex w-[min(100%,20rem)] flex-col gap-2.5 rounded-[10px] bg-card p-2.5 shadow-[0_0_0_1px_var(--border)] @min-[560px]:p-3">
              {nodeHead("manager")}
              <span aria-hidden="true" className="relative block h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]">
                <span data-split="a" className="absolute inset-0 origin-left rounded-full bg-(--su-failover-accent)" style={{ transform: `scaleX(${share})` }} />
                <span data-split="b" className="absolute inset-0 origin-right rounded-full bg-(--su-failover-second)" style={{ transform: `scaleX(${1 - share})` }} />
              </span>
            </div>
          </div>
          <div className="h-12" />
          <div className="grid grid-cols-2 gap-2 @min-[560px]:gap-6">{REGIONS.map(region)}</div>

          {geo && (
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible" width={geo.w} height={geo.h}>
              <line x1={geo.inA.x} y1={geo.inA.y} x2={geo.inB.x} y2={geo.inB.y} stroke="var(--border)" strokeWidth={1.5} />
              {REGIONS.map((r) => {
                const [p0, p1, p2, p3] = geo.out[r];
                const d = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y} ${p2.x} ${p2.y} ${p3.x} ${p3.y}`;
                return (
                  <g key={r}>
                    <path d={d} fill="none" stroke="var(--border)" strokeWidth={1.5} />
                    <path
                      ref={(el) => {
                        if (el) els.current.lit[r] = el;
                      }}
                      d={d}
                      fill="none"
                      stroke={r === "primary" ? "var(--su-failover-accent)" : "var(--su-failover-second)"}
                      strokeWidth={1.5}
                      strokeOpacity={0.15}
                    />
                  </g>
                );
              })}
              {Array.from({ length: POOL }, (_, k) => (
                <circle
                  key={k}
                  ref={(el) => {
                    if (el) els.current.dots[k] = el;
                  }}
                  r={3}
                  opacity={0}
                  data-error="false"
                  className="fill-(--su-failover-accent) data-[error=true]:fill-destructive"
                />
              ))}
            </svg>
          )}
          {geo &&
            REGIONS.map((r) => {
              const p = cubic(...geo.out[r], 0.5);
              return (
                <span
                  key={r}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 flex items-center gap-1 rounded-full bg-card py-px pr-1.5 pl-1 text-[11px] leading-4 font-medium tabular-nums shadow-[0_0_0_1px_var(--border)]"
                  style={{ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)` }}
                >
                  <span className={cn("size-1.5 rounded-full", r === "primary" ? "bg-(--su-failover-accent)" : "bg-(--su-failover-second)")} />
                  <span
                    ref={(el) => {
                      if (el) els.current.share[r] = el;
                    }}
                  >
                    {pct(r === "primary" ? share : 1 - share)}
                  </span>
                </span>
              );
            })}
        </div>
      </div>
      {controls && (
        <div className="border-t border-border px-4 py-3 @min-[480px]:px-6">
          <StepScrubber
            steps={steps}
            step={story.step}
            playing={story.playing}
            onToggle={story.toggle}
            onStep={story.go}
            labels={{ play: "Play", pause: "Pause", group: "Failover steps" }}
            stepName={(i, n, l) => `Step ${i + 1} of ${n}: ${l}`}
          />
        </div>
      )}
    </div>
  );
}
