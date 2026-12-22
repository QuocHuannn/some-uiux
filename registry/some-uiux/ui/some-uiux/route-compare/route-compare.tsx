"use client";
/** @registry name="route-compare" type="ui" title="Route Compare" description="Pick how work is routed by seeing it: one stream splits into branches as wide as their share, and switching between strategies re-splits it while the cost rolls and says how much more or less it is than the one in use. Then put the new one to use. For model routing, carriers, payment providers or regions." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/route-matrix at dae24ee. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, TickNumber, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";

export interface RouteTarget {
  id: string;
  label: string;
  /** A few words under the label. */
  detail?: string;
  /** Any CSS colour, including var(--token). Default: the chart palette in order. */
  color?: string;
}

export interface RouteStrategy {
  id: string;
  /** One or two words: it stands in the switch. */
  label: string;
  /** What it does, in a sentence. */
  description?: string;
  /** Parts by target id. They need not add up to 100; targets left out get nothing. */
  shares: Readonly<Record<string, number>>;
  /** Cost of one unit of work. */
  cost: number;
  /** Other figures worth comparing, such as speed. */
  facts?: readonly { label: string; value: string }[];
}

export interface RouteCompareLabels {
  /** Name of the switch, for screen readers. */
  strategy: (title: string) => string;
  inUseNow: string;
  sameCost: (label: string) => string;
  /** `difference` is a percentage, or an amount when the one in use costs nothing. */
  less: (difference: string, label: string) => string;
  more: (difference: string, label: string) => string;
  /** Name of the list, for screen readers. */
  shareOf: (source: string) => string;
  use: (label: string) => string;
  inUse: (label: string) => string;
  switching: (label: string) => string;
  /** When `onApply` throws without a message. */
  failed: (label: string) => string;
}

export interface RouteCompareProps {
  targets: readonly RouteTarget[];
  strategies: readonly RouteStrategy[];
  /** The strategy on show. */
  value?: string;
  /** Default: the one in use, else the first. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Id of the strategy in use: costs are compared with it. */
  current?: string;
  /** Puts the strategy on show to use. Return a promise to show it working; throw to say it failed. Without it there is no button. */
  onApply?: (id: string) => void | Promise<void>;
  /** Default "Routing". */
  title?: string;
  /** What flows in. Default "Requests". */
  source?: string;
  /** After the cost. Default "per 1,000 requests". */
  costLabel?: string;
  /** Default US dollars with two decimals. */
  formatCost?: (cost: number) => string;
  /** Every other word, for another language. */
  labels?: Partial<RouteCompareLabels>;
  className?: string;
}

const PALETTE = ["var(--chart-1, oklch(0.585 0.2 277))", "var(--chart-3, oklch(0.66 0.14 160))", "var(--chart-4, oklch(0.74 0.15 75))", "var(--chart-5, oklch(0.62 0.19 20))", "var(--chart-2, oklch(0.62 0 0))"];
/** Width of the whole stream, and the height of one row beside it. */
const STREAM = 30;
const ROW = 48;

const LABELS: RouteCompareLabels = {
  strategy: (title) => `${title} strategy`,
  inUseNow: "In use now",
  sameCost: (label) => `Same cost as ${label}`,
  less: (difference, label) => `${difference} less than ${label}`,
  more: (difference, label) => `${difference} more than ${label}`,
  shareOf: (source) => `Share of ${source.toLowerCase()}`,
  use: (label) => `Use ${label}`,
  inUse: (label) => `${label} is in use`,
  switching: (label) => `Switching to ${label}`,
  failed: (label) => `${label} was not put to use. Try again.`,
};

/** Whole percents that add up to exactly 100, largest remainder first. */
export function sharesOf(targets: readonly RouteTarget[], shares: Readonly<Record<string, number>>): number[] {
  const raw = targets.map((t) => Math.max(0, Number(shares[t.id]) || 0));
  const total = raw.reduce((a, b) => a + b, 0);
  if (!total) return raw.map(() => 0);
  const exact = raw.map((r) => (r / total) * 100);
  const out = exact.map(Math.floor);
  const order = exact.map((e, i) => ({ i, rest: e - Math.floor(e) })).sort((a, b) => b.rest - a.rest);
  for (let k = 0, left = 100 - out.reduce((a, b) => a + b, 0); k < left; k++) out[order[k]!.i]!++;
  return out;
}

const dollars = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

/** The stream and its branches. The shares ride springs that write the paths, so a switch mid-flight turns smoothly. */
function Branches({ parts, colors }: { parts: number[]; colors: string[] }) {
  const svg = useRef<SVGSVGElement>(null);
  const springs = useRef<SpringHandle[]>([]);
  const height = parts.length * ROW;
  const now = parts.join(",");
  const count = parts.length;

  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const start = now.split(",").map(Number);
    const paint = () => {
      const w = el.clientWidth;
      if (!w) return;
      const values = springs.current.map((s) => Math.max(0, s.value));
      const sum = values.reduce((a, b) => a + b, 0) || 1;
      let y = height / 2 - STREAM / 2;
      values.forEach((v, i) => {
        const thick = (v / sum) * STREAM;
        const from = v > 0.05 ? y + thick / 2 : height / 2;
        y += thick;
        const to = i * ROW + ROW / 2;
        const d = `M0 ${from.toFixed(2)} C${(w * 0.5).toFixed(1)} ${from.toFixed(2)} ${(w * 0.42).toFixed(1)} ${to} ${w} ${to}`;
        const idle = el.querySelectorAll<SVGPathElement>("[data-su-idle]")[i]!;
        const band = el.querySelectorAll<SVGPathElement>("[data-su-band]")[i]!;
        const dots = el.querySelectorAll<SVGPathElement>("[data-su-beads]")[i]!;
        for (const p of [idle, band, dots]) p.setAttribute("d", d);
        band.style.strokeWidth = `${thick > 0.05 ? Math.max(1.5, thick) : 0}`;
        band.style.opacity = `${Math.min(1, v * 2)}`;
        dots.style.opacity = `${Math.min(0.85, Math.max(0, (thick - 3) / 4))}`;
      });
    };
    springs.current = Array.from({ length: count }, (_, i) => createSpring(start[i]!, { config: { stiffness: 210, damping: 27, rest: 0.05 }, onUpdate: paint }));
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    const all = springs.current;
    return () => {
      ro.disconnect();
      all.forEach((s) => s.stop());
    };
    // The springs are made once per number of targets; new shares retarget them below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, height]);
  useEffect(() => {
    now.split(",").forEach((p, i) => springs.current[i]?.set(Number(p)));
  }, [now]);

  // The beads run along the branches while the card is on screen.
  useEffect(() => {
    const el = svg.current;
    if (!el || prefersReducedMotion()) return;
    const runs = [...el.querySelectorAll<SVGPathElement>("[data-su-beads]")].map((p, i) => p.animate([{ strokeDashoffset: 22 }, { strokeDashoffset: 0 }], { duration: 900, iterations: Infinity, delay: -i * 230 }));
    const io = new IntersectionObserver((entries) => {
      const on = entries.some((e) => e.isIntersecting);
      runs.forEach((r) => (on ? r.play() : r.pause()));
    });
    io.observe(el);
    return () => {
      io.disconnect();
      runs.forEach((r) => r.cancel());
    };
  }, [count]);

  return (
    <svg ref={svg} aria-hidden="true" className="block w-full rtl:-scale-x-100" height={height} fill="none">
      {/* Every empty branch lies under every full one. */}
      {colors.map((_, i) => (
        <path key={`idle-${i}`} data-su-idle="" stroke="var(--border)" strokeWidth="1.5" strokeDasharray="3 4" />
      ))}
      {colors.map((c, i) => (
        <g key={i}>
          <path data-su-band="" stroke={c} />
          <path data-su-beads="" stroke="var(--card)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="0.1 21.9" className="motion-reduce:hidden" />
        </g>
      ))}
    </svg>
  );
}

/** RouteCompare: a switch over one diagram, so every strategy is read in the same place against the one in use. */
export function RouteCompare({ targets, strategies, value, defaultValue, onValueChange, current, onApply, title = "Routing", source = "Requests", costLabel = "per 1,000 requests", formatCost = dollars, labels, className }: RouteCompareProps) {
  const words = { ...LABELS, ...labels };
  const uid = useId();
  const [ownValue, setOwnValue] = useState(defaultValue ?? current ?? strategies[0]?.id);
  const [pending, setPending] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ id: string; text: string } | null>(null);
  const [said, setSaid] = useState("");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const shown = strategies.find((s) => s.id === (value ?? ownValue)) ?? strategies[0];
  if (!shown) return null;
  const inUse = strategies.find((s) => s.id === current);
  const parts = sharesOf(targets, shown.shares);
  const colors = targets.map((t, i) => t.color ?? PALETTE[i % PALETTE.length]!);
  // A share that rounds to 0% still gets work: it keeps a thin branch and reads "<1%".
  const trace = targets.map((t, i) => !parts[i] && Number(shown.shares[t.id]) > 0);
  const flows = parts.map((p, i) => (trace[i] ? 0.5 : p));
  const against = () => {
    if (!inUse) return "";
    if (inUse.id === shown.id) return words.inUseNow;
    const gap = Math.abs(shown.cost - inUse.cost);
    if (!gap) return words.sameCost(inUse.label);
    // A percentage of nothing means nothing: next to a free strategy the difference is an amount.
    const percent = inUse.cost > 0 ? Math.round((gap / inUse.cost) * 100) : null;
    return (shown.cost < inUse.cost ? words.less : words.more)(percent === null ? formatCost(gap) : percent ? `${percent}%` : "<1%", inUse.label);
  };
  const compared = against();
  const trouble = problem?.id === shown.id ? problem.text : "";

  const pick = (id: string) => {
    if (value === undefined) setOwnValue(id);
    setProblem(null);
    setSaid("");
    if (id !== shown.id) onValueChange?.(id);
  };
  const apply = async () => {
    if (!onApply || pending || shown.id === current) return;
    const { id, label } = shown;
    setPending(id);
    setProblem(null);
    setSaid(words.switching(label));
    try {
      await onApply(id);
      if (alive.current) setSaid(words.inUse(label));
    } catch (e) {
      if (!alive.current) return;
      setSaid("");
      setProblem({ id, text: e instanceof Error && e.message ? e.message : words.failed(label) });
    } finally {
      if (alive.current) setPending(null);
    }
  };

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5", className)}>
      <MotionStyle />
      <div className="flex flex-col gap-3 @md:flex-row @md:items-center @md:justify-between">
        <h3 id={`${uid}-title`} className="text-[14px] font-medium">
          {title}
        </h3>
        <SegmentedControl aria-label={words.strategy(title)} options={strategies.map((s) => ({ value: s.id, label: s.label }))} value={shown.id} onValueChange={pick} disabled={!!pending} className="w-full @md:w-auto" />
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <bdi className="text-[28px] leading-8 font-semibold tracking-tight">
              <Odometer value={shown.cost} format={formatCost} />
            </bdi>
            <span className="text-[13px] text-muted-foreground">{costLabel}</span>
          </p>
          {compared ? <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground"><bdi>{compared}</bdi></p> : null}
        </div>
        {shown.facts?.length ? (
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] leading-5">
            {shown.facts.map((f) => (
              <div key={f.label}>
                <dt className="text-muted-foreground">{f.label}</dt>
                <dd className="m-0 font-medium tabular-nums">
                  <bdi>{f.value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>

      <div className="relative mt-4 grid grid-cols-[minmax(72px,1fr)_minmax(0,max-content)] gap-x-3 @md:grid-cols-[minmax(120px,1fr)_minmax(0,max-content)]">
        <span className="absolute start-0 top-0 text-[12.5px] leading-4 text-muted-foreground @md:top-(--su-at)" style={{ "--su-at": `${(targets.length * ROW) / 2 - STREAM / 2 - 22}px` } as CSSProperties}>
          {source}
        </span>
        <Branches parts={flows} colors={colors} />
        <ul aria-label={words.shareOf(source)}>
          {targets.map((t, i) => (
            <li key={t.id} className="flex items-center gap-3" style={{ height: ROW }}>
              <span aria-hidden="true" className="h-6 w-1 flex-none rounded-full transition-colors duration-(--su-dur-slow) motion-reduce:transition-none" style={{ background: flows[i] ? colors[i] : "var(--border)" }} />
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-[13.5px] leading-5 font-medium transition-colors duration-(--su-dur-slow) motion-reduce:transition-none", !flows[i] && "text-muted-foreground")}>{t.label}</span>
                {t.detail ? <span className="block truncate text-[12.5px] leading-[18px] text-muted-foreground">{t.detail}</span> : null}
              </span>
              <bdi className={cn("w-11 flex-none text-end text-[14px] font-medium", !flows[i] && "text-muted-foreground")}>
                {trace[i] ? "<1%" : <TickNumber value={parts[i]!} format={(n) => `${Math.round(n)}%`} ms={420} />}
              </bdi>
            </li>
          ))}
        </ul>
      </div>

      {shown.description || onApply ? (
        <div className="mt-4 flex flex-col gap-x-6 gap-y-3 border-t border-border pt-4 @md:flex-row @md:items-center @md:justify-between">
          <p role={trouble ? "alert" : undefined} className={cn("min-w-0 text-[13px] leading-5 text-pretty", trouble ? "text-destructive" : "text-muted-foreground")}>
            {trouble || shown.description}
          </p>
          {onApply ? (
            <Button loading={!!pending} aria-disabled={shown.id === current || undefined} onClick={apply} className="self-end aria-disabled:cursor-default aria-disabled:opacity-50 aria-disabled:active:scale-100 @md:self-auto">
              {shown.id === current ? words.inUse(shown.label) : words.use(shown.label)}
            </Button>
          ) : null}
        </div>
      ) : null}
      <p role="status" className="sr-only">
        {said}
      </p>
    </section>
  );
}

export default RouteCompare;
