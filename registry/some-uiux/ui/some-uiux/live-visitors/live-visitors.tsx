"use client";

/**
 * LiveVisitors: a single dashboard tile for the people currently on the site. The visitor count rolls digit by digit, arrivals blink
 * onto a dotted world map (conversions with a stronger ring and the city's name for a moment), the most viewed pages
 * re-sort with each bar sized against the top page, and the latest sign-ups and upgrades slide in at the top of a short list.
 * It draws only what you pass from your realtime source; Pause holds the last snapshot so it can be read.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Odometer, RowShell, useFlip, useMotionList } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { landDots, mapGeometry } from "@/lib/some-uiux/world-land";

export interface LivePage {
  path: string;
  visitors: number;
}

/** One arrival on the map. Keep a rolling window of a few seconds; new ids blink in, removed ids fade out. */
export interface LivePing {
  id: string;
  lat: number;
  lon: number;
  /** A conversion: a stronger ring, and `label` (a city) shown beside it for a moment. */
  strong?: boolean;
  label?: string;
}

/** One conversion in the list, newest first. Never put personal data here. */
export interface LiveEvent {
  id: string;
  /** Short and past tense: "Created a workspace". */
  label: string;
  /** City and country in words: "Lisbon, Portugal". */
  place: string;
  /** Two-letter country code shown in a small chip. */
  country?: string;
  /** Already phrased: "now", "12s". */
  time: string;
  /** The time in words for screen readers: "12 seconds ago". */
  timeLabel?: string;
}

export type LiveConnection = "live" | "connecting" | "reconnecting";

export interface LiveVisitorsProps {
  count: number;
  pages: LivePage[];
  pings: LivePing[];
  events: LiveEvent[];
  /** Socket state: placeholders while connecting; the last numbers under an amber status while reconnecting. */
  connection?: LiveConnection;
  paused?: boolean;
  defaultPaused?: boolean;
  /** From the Pause button: hold your own subscription too. */
  onPausedChange?: (paused: boolean) => void;
  /** Shows the Pause / Resume button. Default true. */
  pauseButton?: boolean;
  /** The phrase that follows the count. Default "visitor right now" / "visitors right now". */
  label?: (count: number) => string;
  pageRows?: number;
  eventRows?: number;
  /** The card's name. Default "Live visitors". */
  title?: string;
  /** A small tag beside the status, such as "Demo stream". */
  tag?: string;
  className?: string;
}

interface Snapshot {
  count: number;
  pages: LivePage[];
  pings: LivePing[];
  events: LiveEvent[];
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const defaultLabel = (n: number) => (n === 1 ? "visitor right now" : "visitors right now");
const GEO = mapGeometry("equal-earth", [-170, -56, 190, 78]);
const LAND = landDots(GEO, 92)
  .map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`)
  .join("");

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PAUSE = (
  <svg {...svg}>
    <path d="M6 4.25v7.5M10 4.25v7.5" />
  </svg>
);
const PLAY = (
  <svg {...svg}>
    <path d="M5.5 4.1v7.8a.4.4 0 0 0 .6.35l6.2-3.9a.4.4 0 0 0 0-.7L6.1 3.75a.4.4 0 0 0-.6.35z" />
  </svg>
);

const STATUS: Record<LiveConnection | "paused", { word: string; dot: string; text: string }> = {
  live: { word: "Live", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400" },
  paused: { word: "Paused", dot: "bg-muted-foreground", text: "text-muted-foreground" },
  connecting: { word: "Connecting", dot: "bg-muted-foreground", text: "text-muted-foreground" },
  reconnecting: { word: "Reconnecting", dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400" },
};

export function LiveVisitors({
  count,
  pages,
  pings,
  events,
  connection = "live",
  paused: pausedProp,
  defaultPaused = false,
  onPausedChange,
  pauseButton = true,
  label = defaultLabel,
  pageRows = 4,
  eventRows = 4,
  title = "Live visitors",
  tag,
  className,
}: LiveVisitorsProps) {
  const uid = useId();
  const [own, setOwn] = useState(defaultPaused);
  const paused = pausedProp ?? own;
  const [note, setNote] = useState("");
  const [onScreen, setOnScreen] = useState(true);
  const rootRef = useRef<HTMLElement>(null);
  const pagesRef = useRef<HTMLOListElement>(null);

  // Paused: show the snapshot taken at the moment of pausing and ignore newer props until resumed.
  const [frozen, setFrozen] = useState<Snapshot | null>(null);
  if (paused && !frozen) setFrozen({ count, pages, pings, events });
  if (!paused && frozen) setFrozen(null);
  const data = (paused && frozen) || { count, pages, pings, events };

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const next = !paused;
    if (pausedProp === undefined) setOwn(next);
    onPausedChange?.(next);
    setNote(next ? "Live updates paused" : "Live updates resumed");
  };

  const top = useMemo(() => [...data.pages].sort((a, b) => b.visitors - a.visitors || a.path.localeCompare(b.path)).slice(0, pageRows), [data.pages, pageRows]);
  const busiest = Math.max(1, ...top.map((p) => p.visitors));
  useFlip(pagesRef, { selector: ":scope > li[data-su-flip]" });
  const eventList = useMotionList(data.events.slice(0, eventRows), (e) => e.id);
  const pingRows = useMotionList(data.pings, (p) => p.id, 400);

  const state = paused ? "paused" : connection;
  const s = STATUS[state];
  const loading = connection === "connecting" && !paused;
  const words = label(data.count);

  return (
    <section
      ref={rootRef}
      aria-labelledby={`${uid}-title`}
      className={cn("@container w-full max-w-[640px] overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}
    >
      <h3 id={`${uid}-title`} className="sr-only">
        {title}
      </h3>
      <div className="flex flex-col gap-1 px-4 pt-4 @[520px]:px-5">
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 text-[12.5px]">
            <span className={cn("flex items-center gap-1.5 font-medium", s.text)}>
              <span aria-hidden="true" className="relative grid size-2 place-items-center">
                {state === "live" && (
                  <span
                    className="absolute inset-0 rounded-full bg-emerald-500 motion-safe:animate-[su-live-visitors-pulse_1.6s_ease-out_infinite]"
                    style={{ animationPlayState: onScreen ? "running" : "paused" }}
                  />
                )}
                <span className={cn("relative size-2 rounded-full transition-colors duration-(--su-dur-slow)", s.dot)} />
              </span>
              <span className="inline-grid">
                {(["live", "paused", "connecting", "reconnecting"] as const).map((k) => (
                  <span key={k} aria-hidden={k !== state || undefined} className={cn("col-start-1 row-start-1 transition-opacity duration-150 motion-reduce:transition-none", k === state ? "opacity-100" : "opacity-0")}>
                    {STATUS[k].word}
                  </span>
                ))}
              </span>
            </span>
          </p>
          <div className="flex min-w-0 items-center gap-2">
            {tag && <span className="truncate rounded-full border px-1.5 py-px text-[11px] leading-4 text-muted-foreground">{tag}</span>}
            {pauseButton && (
              <button
                type="button"
                aria-pressed={paused}
                aria-label={paused ? "Resume live updates" : "Pause live updates"}
                onClick={toggle}
                className={cn(
                  "inline-flex h-7 flex-none items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground pointer-coarse:h-9 [&_svg]:size-3",
                  focusRing,
                )}
              >
                {paused ? PLAY : PAUSE}
                <span aria-hidden="true">{paused ? "Resume" : "Pause"}</span>
              </button>
            )}
          </div>
        </div>
        <p className="flex min-h-10 items-baseline gap-2">
          {loading ? (
            <span aria-hidden="true" className="my-1.5 h-7 w-40 rounded-md bg-muted" />
          ) : (
            <>
              <span className="sr-only">{`${fmt(data.count)} ${words}`}</span>
              <span aria-hidden="true" className="text-[32px] leading-10 font-semibold tracking-tight">
                <Odometer value={data.count} format={fmt} ms={280} />
              </span>
              <span aria-hidden="true" className="truncate text-[13px] text-muted-foreground">
                {words}
              </span>
            </>
          )}
        </p>
      </div>

      <div aria-hidden="true" className="relative px-2 pt-1 @[520px]:px-3">
        <svg viewBox={`0 0 ${GEO.width} ${GEO.height}`} className="block h-auto w-full">
          <path d={LAND} fill="none" stroke="var(--muted-foreground)" strokeOpacity={0.35} strokeWidth={4.2} strokeLinecap="round" />
          {!loading &&
            pingRows.map((row) => {
              const [x, y] = GEO.project(row.item.lat, row.item.lon);
              const strong = row.item.strong;
              return (
                <g key={row.key} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} className="transition-opacity duration-400 motion-reduce:transition-none" style={{ opacity: row.exiting ? 0 : 1 }}>
                  {row.entering && !row.exiting && (
                    <circle
                      r={strong ? 9 : 6}
                      fill="none"
                      stroke="var(--foreground)"
                      strokeWidth={strong ? 2.5 : 1.5}
                      className="origin-center opacity-0 [transform-box:fill-box] motion-safe:animate-[su-live-visitors-ring_900ms_var(--su-ease-out)_both]"
                    />
                  )}
                  <circle r={strong ? 6 : 4.5} fill="var(--foreground)" className={cn("origin-center [transform-box:fill-box]", row.entering && "motion-safe:animate-[su-live-visitors-dot_240ms_var(--su-ease-out)_both]")} />
                </g>
              );
            })}
        </svg>
        {!loading &&
          pingRows
            .filter((r) => r.entering && !r.exiting && r.item.strong && r.item.label)
            .slice(-1)
            .map((r) => {
              const [x, y] = GEO.project(r.item.lat, r.item.lon);
              const left = Math.min(88, Math.max(12, (x / GEO.width) * 100));
              return (
                <span
                  key={r.key}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-full border bg-card px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap shadow-sm animate-[su-live-visitors-tag_2s_ease-out_both]"
                  style={{ left: `${left}%`, top: `${(y / GEO.height) * 100}%` }}
                >
                  {r.item.label}
                </span>
              );
            })}
      </div>

      <div className="grid gap-4 border-t px-4 py-4 @[520px]:grid-cols-2 @[520px]:gap-6 @[520px]:px-5">
        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between text-[12px] text-muted-foreground">
            <span id={`${uid}-pages`} className="font-medium text-foreground">
              Most viewed now
            </span>
            <span aria-hidden="true">Readers</span>
          </div>
          {loading ? (
            <Placeholder rows={pageRows} />
          ) : top.length === 0 ? (
            <p className="py-2 text-[12.5px] text-muted-foreground">Nobody is reading a page yet.</p>
          ) : (
            <ol ref={pagesRef} aria-labelledby={`${uid}-pages`} className="flex flex-col gap-2">
              {top.map((p) => (
                <li key={p.path} data-su-flip={p.path} className="flex flex-col gap-1">
                  <span className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="min-w-0 truncate font-mono text-[12.5px]">{p.path}</span>
                    <span className="flex-none tabular-nums">
                      <span className="sr-only">, </span>
                      {fmt(p.visitors)}
                      <span className="sr-only"> readers</span>
                    </span>
                  </span>
                  <span aria-hidden="true" className="block h-1 overflow-hidden rounded-full bg-foreground/[0.07]">
                    <span
                      className="block h-full w-full origin-left rounded-full bg-foreground/60 transition-transform duration-300 ease-out motion-reduce:transition-none"
                      style={{ transform: `translateX(${(p.visitors / busiest - 1) * 100}%)` }}
                    />
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between text-[12px] text-muted-foreground">
            <span id={`${uid}-events`} className="font-medium text-foreground">
              Latest sign-ups
            </span>
          </div>
          {loading ? (
            <Placeholder rows={eventRows} />
          ) : eventList.length === 0 ? (
            <p className="py-2 text-[12.5px] text-muted-foreground">No sign-ups in this session yet.</p>
          ) : (
            <ul aria-labelledby={`${uid}-events`} className="flex flex-col">
              {eventList.map((row) => {
                const e = row.item;
                return (
                  <RowShell key={row.key} row={row} innerClassName="flex h-11 items-center gap-2.5 text-[13px]">
                    <span aria-hidden="true" className="grid h-4 w-6 flex-none place-items-center rounded-[4px] border font-mono text-[9.5px] font-medium text-muted-foreground uppercase">
                      {e.country ?? "··"}
                    </span>
                    {/* Two lines, so a long place name keeps its country instead of being cut. */}
                    <span aria-hidden="true" className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate leading-5">{e.label}</span>
                      <span className="truncate text-[12px] leading-4 text-muted-foreground">{e.place}</span>
                    </span>
                    <span aria-hidden="true" className="w-9 flex-none text-right text-[12px] text-muted-foreground tabular-nums">
                      {e.time}
                    </span>
                    <span className="sr-only">{`${e.label}, ${e.place}, ${e.timeLabel ?? e.time}`}</span>
                  </RowShell>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {note}
      </p>
    </section>
  );
}

function Placeholder({ rows }: { rows: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3 py-1">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="h-4 rounded bg-muted" style={{ width: `${88 - i * 14}%` }} />
      ))}
    </div>
  );
}

export default LiveVisitors;
