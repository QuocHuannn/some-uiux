"use client";
/** @registry name="observability-trace" type="ui" title="Observability Trace" description="How to read a distributed trace: a playhead sweeps the waterfall as spans start and grow, a service map below carries the request from service to service, then the slow span, the failed call and the critical path are pointed out one step at a time." */

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { cubic, type Pt } from "@/components/ui/some-uiux/illustrations/illust-utils";
import { useStory } from "@/components/ui/some-uiux/illustration-story/use-story";
import { StepScrubber, type ScrubberStep } from "@/components/ui/some-uiux/illustration-story/step-scrubber";
import { criticalPath, traceFrame, traceRows, traceSteps, type StoryStep, type TraceRow, type TraceSpan } from "./observability-trace-plan";

export type { TraceSpan } from "./observability-trace-plan";

export interface ObservabilityTraceProps {
  /** The spans of one trace, start and duration in ms. One span has no parent: the root. */
  spans?: TraceSpan[];
  /** Display names per service id; a service without one shows its id. */
  services?: Record<string, string>;
  /** Span to point out as slow. Default: whichever span has the largest self time. */
  slow?: string;
  /** Heading. Default the root span's name. */
  title?: string;
  /** Hides the service map. */
  hideMap?: boolean;
  /** Pace multiplier; 0 holds the frame. */
  speed?: number;
  /** Holds the story; turning it off plays again. */
  paused?: boolean;
  /** Starts once half the card is on screen. With reduced motion it opens on the critical path and waits. */
  autoPlay?: boolean;
  /** Starts over after the critical path. */
  loop?: boolean;
  /** Shows the step scrubber and caption. */
  controls?: boolean;
  /** Accessible description of the drawing; written from the spans when left out. */
  label?: string;
  className?: string;
  /** --su-trace-accent colours the playhead, running and slow spans, packets and the critical path (default --chart-1). Failures keep the destructive colour. */
  style?: CSSProperties;
}

const DEFAULT_SPANS: TraceSpan[] = [
  { id: "r", name: "GET /feed", service: "edge", start: 0, duration: 612 },
  { id: "a", name: "session.check", service: "auth", parent: "r", start: 9, duration: 31 },
  { id: "f", name: "feed.build", service: "feed", parent: "r", start: 44, duration: 552 },
  { id: "c", name: "timeline.get", service: "cache", parent: "f", start: 49, duration: 7 },
  { id: "p", name: "profile.load", service: "profiles", parent: "f", start: 52, duration: 40 },
  { id: "k", name: "posts.rank", service: "ranking", parent: "f", start: 60, duration: 362 },
  { id: "v", name: "vector.search", service: "vectors", parent: "k", start: 71, duration: 318 },
  { id: "d", name: "ads.pick", service: "ads", parent: "f", start: 63, duration: 250, error: "timeout" },
  { id: "m", name: "media.sign", service: "media", parent: "f", start: 428, duration: 156 },
];
const DEFAULT_SERVICES: Record<string, string> = { edge: "Edge", auth: "Auth", feed: "Feed", cache: "Cache", profiles: "Profiles", ranking: "Ranking", vectors: "Vectors", ads: "Ads", media: "Media" };

const PILL_ROW = 30;
const badge = (r: TraceRow) => (typeof r.error === "string" ? r.error : "Error");

function setText(el: Element | null | undefined, v: string) {
  if (el && el.textContent !== v) el.textContent = v;
}
function setAttr(el: Element | null | undefined, k: string, v: string) {
  if (el && el.getAttribute(k) !== v) el.setAttribute(k, v);
}

interface MapLayout {
  services: string[];
  /** Grid position per service: depth (column) and slot (row) in it. */
  at: Record<string, { d: number; k: number; n: number }>;
  depths: number;
  rows: number;
  edges: { from: string; to: string }[];
}

/** Services laid out by call depth, left to right, in order of first call. */
function mapLayout(rows: readonly TraceRow[]): MapLayout {
  const services: string[] = [];
  const depth: Record<string, number> = {};
  const edges: { from: string; to: string }[] = [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  for (const r of rows) {
    const p = r.parent ? byId.get(r.parent) : undefined;
    const d = p ? (depth[p.service] ?? 0) + (p.service === r.service ? 0 : 1) : 0;
    if (!(r.service in depth)) {
      depth[r.service] = d;
      services.push(r.service);
    }
    if (p && p.service !== r.service && !edges.some((e) => e.from === p.service && e.to === r.service)) edges.push({ from: p.service, to: r.service });
  }
  const at: MapLayout["at"] = {};
  const count: number[] = [];
  for (const s of services) {
    const d = depth[s] ?? 0;
    at[s] = { d, k: count[d] ?? 0, n: 0 };
    count[d] = (count[d] ?? 0) + 1;
  }
  for (const s of services) at[s]!.n = count[at[s]!.d] ?? 1;
  return { services, at, depths: count.length, rows: Math.max(1, ...count), edges };
}

const NO_NAMES: Record<string, string> = {};

export function ObservabilityTrace(props: ObservabilityTraceProps) {
  // The sample request shows when no trace is given.
  const data = orSample(props, { spans: DEFAULT_SPANS, services: DEFAULT_SERVICES });
  return <ObservabilityTraceView key={data === props ? "data" : "sample"} data={data} />;
}

function ObservabilityTraceView({ data }: { data: ObservabilityTraceProps }) {
  const {
    spans = NONE,
    services: names = NO_NAMES,
    slow: slowIn,
    title: titleIn,
    hideMap = false,
    speed = 1,
    paused = false,
    autoPlay = true,
    loop = true,
    controls = true,
    label,
    className,
    style,
  } = data;
  const rows = useMemo(() => traceRows(spans), [spans]);
  const root = rows[0];
  const total = root?.end ?? 0;
  const slowId = slowIn && rows.some((r) => r.id === slowIn) ? slowIn : rows.slice(1).reduce<TraceRow | undefined>((best, r) => (!best || r.self > best.self ? r : best), undefined)?.id;
  const slowRow = rows.find((r) => r.id === slowId);
  const errRow = rows.find((r) => r.error);
  const path = useMemo(() => criticalPath(rows), [rows]);
  const steps = useMemo(() => traceSteps(rows, slowId), [rows, slowId]);
  const durations = useMemo(() => steps.map((s) => s.duration), [steps]);
  const starts = useMemo(() => durations.map((_, i) => durations.slice(0, i).reduce((a, b) => a + b, 0)), [durations]);
  const map = useMemo(() => mapLayout(rows), [rows]);
  // Edge a span's request travels on the map (from its parent's service), or -1.
  const edgeOf = useMemo(() => {
    const byId = new Map(rows.map((r) => [r.id, r]));
    return rows.map((r) => {
      const p = r.parent ? byId.get(r.parent) : undefined;
      return p ? map.edges.findIndex((e) => e.from === p.service && e.to === r.service) : -1;
    });
  }, [rows, map]);
  const svc = (id: string) => names[id] ?? id;
  const title = titleIn ?? root?.name ?? "Trace";
  const ticks = useMemo(() => {
    const step = [1, 2, 2.5, 5, 10].map((m) => m * 10 ** Math.floor(Math.log10(Math.max(1, total / 4)))).find((s) => total / s <= 4.5) ?? total / 4;
    const out: number[] = [];
    for (let t = 0; t <= total * 0.92; t += step) out.push(t);
    return out;
  }, [total]);

  const pathNames = rows.filter((r) => path.has(r.id)).map((r) => r.name);
  const captions: Record<StoryStep["kind"], ScrubberStep> = {
    request: { label: "Request", text: `${title} reaches ${svc(root?.service ?? "")} and opens the root span. Every other call nests under it.` },
    fanout: { label: "Fan-out", text: `${rows.filter((r) => r.depth > 0 && r.start < (slowRow?.start ?? total)).length} calls start, several side by side, each a bar on one shared time axis.` },
    slow: { label: "Slow span", text: slowRow ? `${slowRow.name} in ${svc(slowRow.service)} spends ${Math.round(slowRow.self)} ms on its own, more than any other call.` : "No single call stands out." },
    finish: { label: "Finish", text: `The remaining calls end and the response goes back after ${Math.round(total)} ms.` },
    error: { label: "Error", text: errRow ? `${errRow.name} failed (${badge(errRow)}), yet its caller carried on, so the request still completed.` : "" },
    path: { label: "Critical path", text: `The highlighted spans ran one after another and set the ${Math.round(total)} ms; speeding up anything else would not shorten it.` },
  };
  const scrubSteps = steps.map((s) => captions[s.kind]);
  const description =
    label ??
    `${title}: a trace of ${rows.length} spans across ${map.services.length} services, ${Math.round(total)} ms in total. ${slowRow ? `The slowest work is ${slowRow.name} in ${svc(slowRow.service)}, ${Math.round(slowRow.self)} ms of its own. ` : ""}${errRow ? `${errRow.name} failed with ${badge(errRow)}. ` : ""}The critical path runs through ${pathNames.join(", ")}.`;

  const rootEl = useRef<HTMLDivElement>(null);
  const fall = useRef<HTMLDivElement>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const R = useRef<{ row: HTMLElement[]; bar: HTMLElement[]; dur: HTMLElement[]; pill: Record<string, HTMLElement>; dots: SVGCircleElement[] }>({ row: [], bar: [], dur: [], pill: {}, dots: [] });
  const headLine = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const [geo, setGeo] = useState<{ trackX: number; trackW: number; top: number; h: number; mapW: number } | null>(null);

  useLayoutEffect(() => {
    const el = fall.current;
    if (!el) return;
    const read = () => {
      const box = el.getBoundingClientRect();
      const track = el.querySelector("[data-track]")?.getBoundingClientRect();
      const first = el.querySelector("[data-row]")?.getBoundingClientRect();
      if (!track || !first) return;
      const next = { trackX: track.left - box.left, trackW: track.width, top: first.top - box.top, h: box.bottom - first.top, mapW: mapBox.current?.getBoundingClientRect().width ?? 0 };
      setGeo((g) => (g && JSON.stringify(g) === JSON.stringify(next) ? g : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (mapBox.current) ro.observe(mapBox.current);
    return () => ro.disconnect();
  }, [rows, hideMap]);

  const pillAt = useCallback(
    (s: string): Pt => {
      const a = map.at[s]!;
      const w = geo?.mapW ?? 0;
      return { x: ((a.d + 0.5) / map.depths) * w, y: (a.k + (map.rows - a.n) / 2 + 0.5) * PILL_ROW };
    },
    [map, geo],
  );
  const edgePts = useMemo(
    () =>
      map.edges.map((e) => {
        const a = pillAt(e.from);
        const b = pillAt(e.to);
        const mx = (a.x + b.x) / 2;
        return [a, { x: mx, y: a.y }, { x: mx, y: b.y }, b] as [Pt, Pt, Pt, Pt];
      }),
    [map, pillAt],
  );

  const draw = useCallback(
    (at: number) => {
      if (!rows.length) return;
      const f = traceFrame(at, steps, starts, rows, edgeOf);
      const E = R.current;
      setText(clock.current, `${Math.round(f.head)} ms`);
      if (headLine.current && geo) {
        headLine.current.style.transform = `translateX(${(geo.trackX + (f.head / Math.max(1, total)) * geo.trackW).toFixed(1)}px)`;
        headLine.current.style.opacity = f.path ? "0" : "1";
      }
      const svcState: Record<string, string> = {};
      rows.forEach((r, k) => {
        const fr = f.rows[k]!;
        const state = fr.p <= 0 ? "idle" : fr.p < 1 ? "running" : "done";
        const row = E.row[k];
        const dim = f.path ? !path.has(r.id) : f.step === "error" && !r.error;
        if (row) row.style.opacity = fr.shown.toFixed(3);
        setAttr(row, "data-dim", String(dim));
        setAttr(row, "data-state", state);
        setAttr(row, "data-flag", state === "done" && r.error ? "error" : state === "done" && r.id === slowId ? "slow" : f.path && path.has(r.id) ? "path" : "none");
        if (E.bar[k]) E.bar[k]!.style.transform = `scaleX(${fr.p.toFixed(4)})`;
        setText(E.dur[k], state === "done" && r.error ? badge(r) : state === "idle" ? "" : `${Math.round(r.duration * fr.p)} ms`);
        const prev = svcState[r.service];
        const mine = state === "running" ? "running" : state === "done" && r.error ? "error" : state === "done" && r.id === slowId ? "slow" : state === "done" ? "done" : "idle";
        const rank = ["idle", "done", "slow", "error", "running"];
        if (!prev || rank.indexOf(mine) > rank.indexOf(prev)) svcState[r.service] = mine;
      });
      for (const s of map.services) setAttr(E.pill[s], "data-state", svcState[s] ?? "idle");
      const used = new Set<number>();
      for (const p of f.packets) {
        const c = E.dots[p.edge];
        const pts = edgePts[p.edge];
        if (!c || !pts || used.has(p.edge)) continue;
        used.add(p.edge);
        const q = cubic(...pts, p.t);
        setAttr(c, "cx", q.x.toFixed(1));
        setAttr(c, "cy", q.y.toFixed(1));
        setAttr(c, "opacity", Math.min(1, Math.min(p.t, 1 - p.t) * 6).toFixed(3));
      }
      E.dots.forEach((c, k) => {
        if (!used.has(k)) setAttr(c, "opacity", "0");
      });
    },
    [rows, steps, starts, edgeOf, geo, total, path, slowId, map, edgePts],
  );

  const story = useStory({ root: rootEl, durations, draw, speed, paused, autoPlay, loop });

  return (
    <div
      ref={rootEl}
      role="group"
      aria-label={title}
      data-su-ill="observability-trace"
      data-live={story.live}
      style={{ "--su-trace-accent": "var(--chart-1)", "--su-story-accent": "var(--su-trace-accent)", ...style } as CSSProperties}
      className={cn("@container w-full max-w-[720px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <div className="p-4 @min-[480px]:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="min-w-0 truncate font-mono text-[14px] font-semibold">{title}</h3>
          <span ref={clock} aria-hidden="true" className="flex-none font-mono text-[12.5px] text-muted-foreground tabular-nums" />
        </div>

        <div role="img" aria-label={description} className="mt-4">
          <div ref={fall} className="relative">
            <div aria-hidden="true" className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_3.75rem] gap-x-3 pb-1 text-[11px] leading-4 text-muted-foreground tabular-nums @min-[560px]:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_4.25rem]">
              <span />
              <span className="relative h-4">
                {ticks.map((t) => (
                  <span key={t} className="absolute top-0" style={{ left: `${(t / Math.max(1, total)) * 100}%` }}>
                    {Math.round(t)}
                  </span>
                ))}
              </span>
              <span />
            </div>
            {rows.map((r, k) => (
              <div
                key={r.id}
                data-row=""
                data-state="idle"
                data-flag="none"
                data-dim="false"
                ref={(el) => {
                  if (el) R.current.row[k] = el;
                }}
                style={{ opacity: 0 }}
                className="group/row grid h-7 grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_3.75rem] items-center gap-x-3 @min-[560px]:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_4.25rem]"
              >
                <span className="flex min-w-0 items-baseline gap-1.5" style={{ paddingLeft: Math.min(r.depth, 4) * 8 }}>
                  <span className="truncate font-mono text-[11.5px] leading-4 transition-colors duration-(--su-dur) group-data-[dim=true]/row:text-muted-foreground motion-reduce:transition-none @min-[560px]:text-[12px]">{r.name}</span>
                  <span className="hidden flex-none text-[11px] leading-4 text-muted-foreground @min-[560px]:inline">{svc(r.service)}</span>
                </span>
                <span data-track="" className="relative h-full">
                  {ticks.map((t) => (
                    <span key={t} aria-hidden="true" className="absolute inset-y-0 w-px bg-border/60" style={{ left: `${(t / Math.max(1, total)) * 100}%` }} />
                  ))}
                  <span className="absolute top-1/2 h-2 -translate-y-1/2" style={{ left: `${(r.start / Math.max(1, total)) * 100}%`, width: `max(2px, ${(r.duration / Math.max(1, total)) * 100}%)` }}>
                    <span
                      ref={(el) => {
                        if (el) R.current.bar[k] = el;
                      }}
                      style={{ transform: "scaleX(0)" }}
                      className="absolute inset-0 origin-left rounded-[3px] bg-[color-mix(in_oklab,var(--muted-foreground)_45%,transparent)] group-data-[dim=true]/row:opacity-35 transition-[background-color,opacity] duration-(--su-dur) group-data-[flag=error]/row:bg-destructive group-data-[flag=path]/row:bg-(--su-trace-accent) group-data-[flag=slow]/row:bg-(--su-trace-accent) group-data-[state=running]/row:bg-(--su-trace-accent) motion-reduce:transition-none"
                    />
                  </span>
                </span>
                <span
                  ref={(el) => {
                    if (el) R.current.dur[k] = el;
                  }}
                  className="justify-self-end truncate font-mono text-[11.5px] leading-4 text-muted-foreground tabular-nums group-data-[flag=error]/row:rounded-full group-data-[flag=error]/row:bg-[color-mix(in_oklab,var(--destructive)_12%,transparent)] group-data-[flag=error]/row:px-1.5 group-data-[flag=error]/row:font-sans group-data-[flag=error]/row:font-medium group-data-[flag=error]/row:text-red-700 group-data-[flag=slow]/row:font-semibold group-data-[flag=slow]/row:text-foreground dark:group-data-[flag=error]/row:text-red-400"
                />
              </div>
            ))}
            {geo && <div ref={headLine} aria-hidden="true" className="pointer-events-none absolute left-0 w-px bg-(--su-trace-accent) transition-opacity duration-(--su-dur) motion-reduce:transition-none" style={{ top: geo.top - 4, height: geo.h + 4 }} />}
          </div>

          {!hideMap && (
            <div className="mt-4 border-t border-border pt-4">
              <div ref={mapBox} aria-hidden="true" className="relative" style={{ height: map.rows * PILL_ROW }}>
                {geo && geo.mapW > 0 && (
                  <svg className="absolute inset-0 overflow-visible" width={geo.mapW} height={map.rows * PILL_ROW}>
                    {edgePts.map((p, k) => (
                      <path key={k} d={`M ${p[0].x} ${p[0].y} C ${p[1].x} ${p[1].y} ${p[2].x} ${p[2].y} ${p[3].x} ${p[3].y}`} fill="none" stroke="var(--border)" strokeWidth={1.5} />
                    ))}
                    {edgePts.map((_, k) => (
                      <circle
                        key={k}
                        ref={(el) => {
                          if (el) R.current.dots[k] = el;
                        }}
                        r={3}
                        opacity={0}
                        className="fill-(--su-trace-accent)"
                      />
                    ))}
                  </svg>
                )}
                {geo &&
                  geo.mapW > 0 &&
                  map.services.map((s) => {
                    const p = pillAt(s);
                    return (
                      <span
                        key={s}
                        ref={(el) => {
                          if (el) R.current.pill[s] = el;
                        }}
                        data-state="idle"
                        className="group/pill absolute top-0 left-0 flex items-center gap-1.5 rounded-full bg-card px-2 py-0.5 text-[11.5px] leading-4 shadow-[0_0_0_1px_var(--border)] transition-shadow duration-(--su-dur) data-[state=error]:shadow-[0_0_0_1.5px_var(--destructive)] data-[state=running]:shadow-[0_0_0_1.5px_var(--su-trace-accent)] data-[state=slow]:shadow-[0_0_0_1.5px_var(--su-trace-accent)] motion-reduce:transition-none"
                        style={{ maxWidth: `min(7.5rem, ${Math.max(48, geo.mapW / map.depths - 12).toFixed(0)}px)`, transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)` }}
                      >
                        <span className="size-1.5 flex-none rounded-full bg-muted-foreground/40 transition-colors duration-(--su-dur) group-data-[state=done]/pill:bg-muted-foreground group-data-[state=error]/pill:bg-destructive group-data-[state=running]/pill:bg-(--su-trace-accent) group-data-[state=slow]/pill:bg-(--su-trace-accent)" />
                        <span className="truncate">{svc(s)}</span>
                      </span>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>
      {controls && rows.length > 0 && (
        <div className="border-t border-border px-4 py-3 @min-[480px]:px-6">
          <StepScrubber
            steps={scrubSteps}
            step={story.step}
            playing={story.playing}
            onToggle={story.toggle}
            onStep={story.go}
            labels={{ play: "Play", pause: "Pause", group: "Trace steps" }}
            stepName={(i, n, l) => `Step ${i + 1} of ${n}: ${l}`}
          />
        </div>
      )}
    </div>
  );
}
