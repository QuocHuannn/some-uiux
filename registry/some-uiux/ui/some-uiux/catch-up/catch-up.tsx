"use client";
/**
 * Catch Up: a "while you were away" card. Pick how far back to look and one button condenses every connected tool into
 * a few lines, grouped as waiting on you, decided, released and worth knowing. Lines carry their source, people and a
 * link back; clearing them folds them away until nothing is left to read.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, CircleAlert, GitPullRequest, Info, Mail, MessagesSquare, Package, Scale, SquareKanban } from "lucide-react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MotionStyle, prefersReducedMotion, SwapText } from "@/lib/some-uiux/motion";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { AGENT_PALETTE } from "@/lib/some-uiux/status";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { SAMPLE_COUNTS, SAMPLE_RANGES, SECTION_ORDER, sampleDigest, type CatchUpItem, type CatchUpRange, type CatchUpSection, type CatchUpSource } from "./catch-up-data";

export type { CatchUpItem, CatchUpPerson, CatchUpRange, CatchUpSection, CatchUpSource } from "./catch-up-data";

export interface CatchUpSourceInfo {
  /** Name shown in the reading grid and read before each line ("Chat: …"). */
  label: string;
  /** Plural noun for the count ("92 messages"). */
  unit: string;
  icon?: ReactNode;
}

export interface CatchUpProps {
  /** Returns the lines for one range; cancel the work once the signal aborts (Stop, switching ranges, unmounting). Without it the sample replays, and your own ranges and counts show without a button. */
  generate?: (range: string, signal: AbortSignal) => Promise<CatchUpItem[]>;
  ranges?: CatchUpRange[];
  range?: string;
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  /** How many unread items each source holds, for every range. */
  counts?: Record<string, Partial<Record<CatchUpSource, number>>>;
  /** Labels, units and glyphs per source id. Merged over the four built-in kinds. */
  sources?: Record<string, CatchUpSourceInfo>;
  onOpen?: (item: CatchUpItem) => void;
  onMarkRead?: (ids: string[]) => void;
  /** The model that writes the digest, named in the footer. */
  model?: { name: string; mark?: ReactNode } | null;
  title?: string;
  /** Starts by itself the first time the card becomes visible. Default: on for the sample, off with `generate`. */
  autoStart?: boolean;
  className?: string;
}

const SOURCES: Record<string, CatchUpSourceInfo> = {
  chat: { label: "Chat", unit: "messages", icon: <MessagesSquare /> },
  tracker: { label: "Issues", unit: "issues", icon: <SquareKanban /> },
  code: { label: "Code", unit: "pull requests", icon: <GitPullRequest /> },
  mail: { label: "Mail", unit: "threads", icon: <Mail /> },
};

const SECTIONS: Record<CatchUpSection, { label: string; icon: ReactNode }> = {
  action: { label: "Waiting on you", icon: <CircleAlert /> },
  decided: { label: "Decided", icon: <Scale /> },
  released: { label: "Released", icon: <Package /> },
  noted: { label: "Worth knowing", icon: <Info /> },
};

function Spark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5l1.6 4.9 4.9 1.6-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z" />
    </svg>
  );
}

/** Words revealed per tick and the tick length. */
const WORDS_PER_TICK = 4;
const TICK_MS = 34;
/** Gap between two sources turning from a spinner into a check while reading. */
const SOURCE_STEP = 380;
/** Fade out of the old panel before the new one fades in. */
const OUT_MS = 100;
const COLLAPSE_MS = 200;

type Phase = "idle" | "reading" | "streaming" | "ready" | "error";
type Panel = "sources" | "digest" | "clear" | "error";

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(new DOMException("Aborted", "AbortError"))), { once: true });
  });

const splitWords = (text: string) => text.match(/\S+\s*/g) ?? [];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Keeps a box's height on panel swaps: holds the old height, then tweens to the new one and lets go. */
function useHeightTween(panel: Panel) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => (last.current = el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const from = last.current;
    const to = i.offsetHeight;
    last.current = to;
    if (!from || Math.abs(from - to) < 2 || prefersReducedMotion()) return;
    o.style.height = `${from}px`;
    o.getBoundingClientRect();
    o.style.transition = "height var(--su-dur-glide, 410ms) var(--su-ease-glide, cubic-bezier(.2,.8,.2,1))";
    o.style.height = `${to}px`;
    const t = setTimeout(() => {
      o.style.height = "";
      o.style.transition = "";
    }, 440);
    return () => {
      clearTimeout(t);
      o.style.height = "";
      o.style.transition = "";
    };
  }, [panel]);
  return { outer, inner };
}

export function CatchUp(props: CatchUpProps) {
  // The sample digest plays when no data is given.
  const data = orSample(props, { generate: undefined, ranges: SAMPLE_RANGES, counts: SAMPLE_COUNTS, sources: undefined });
  return <CatchUpView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function CatchUpView({ data, sample }: { data: CatchUpProps; sample: boolean }) {
  const {
    generate,
    ranges = NONE,
    range: rangeProp,
    defaultRange,
    onRangeChange,
    counts,
    sources: sourcesProp,
    onOpen,
    onMarkRead,
    model = sample ? { name: "Lumen 4 Mini" } : null,
    title = "Since you left",
    autoStart,
    className,
  } = data;
  const sources = useMemo(() => ({ ...SOURCES, ...sourcesProp }), [sourcesProp]);
  const [ownRange, setOwnRange] = useState(defaultRange ?? ranges[1]?.value ?? ranges[0]?.value ?? Object.keys(counts ?? {})[0] ?? "");
  const range = rangeProp ?? ownRange;
  const rangeInfo = ranges.find((r) => r.value === range) ?? ranges[0];
  const rangeCounts = useMemo(() => counts?.[range] ?? {}, [counts, range]);
  const sourceIds = useMemo(() => {
    const ids = Object.keys(rangeCounts);
    return ids.length ? ids : Object.keys(sample ? SOURCES : sourcesProp ?? {});
  }, [rangeCounts, sample, sourcesProp]);
  const total = sourceIds.reduce((sum, id) => sum + (rangeCounts[id] ?? 0), 0);

  const [phase, setPhase] = useState<Phase>("idle");
  const [items, setItems] = useState<CatchUpItem[]>([]);
  const [read, setRead] = useState<ReadonlySet<string>>(() => new Set());
  const [gone, setGone] = useState<ReadonlySet<string>>(() => new Set());
  const [revealed, setRevealed] = useState(0);
  const [sourcesDone, setSourcesDone] = useState(0);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const id = useId();
  const root = useRef<HTMLElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const abort = useRef<AbortController | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const raf = useRef(0);
  const sampleRead = useRef(new Set<string>());
  const latest = useRef({ generate, onMarkRead, sample });
  useLayoutEffect(() => {
    latest.current = { generate, onMarkRead, sample };
  });

  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);
  const clearClocks = useCallback(() => {
    for (const t of timers.current) clearTimeout(t);
    timers.current.clear();
    cancelAnimationFrame(raf.current);
  }, []);
  useEffect(
    () => () => {
      abort.current?.abort();
      clearClocks();
    },
    [clearClocks],
  );

  // Items in reading order (sections first), and where each line starts in the global word count.
  const ordered = useMemo(() => SECTION_ORDER.flatMap((s) => items.filter((it) => it.section === s)), [items]);
  const offsets = useMemo(() => {
    const out = new Map<string, { start: number; words: string[] }>();
    let at = 0;
    for (const it of ordered) {
      const words = splitWords(it.text);
      out.set(it.id, { start: at, words });
      at += words.length;
    }
    return out;
  }, [ordered]);

  const stream = useCallback(
    (words: number, count: number, needsYou: number) => {
      const ready = () => {
        setRevealed(words);
        setPhase("ready");
        setStatus(
          count
            ? `Digest ready: ${plural(count, "item", "items")}${needsYou ? `, ${needsYou} need${needsYou === 1 ? "s" : ""} you` : ""}.${latest.current.sample ? " This is a sample; nothing was read." : ""}`
            : "Nothing came up that needs a summary.",
        );
      };
      if (prefersReducedMotion() || words === 0) return ready();
      setPhase("streaming");
      setRevealed(0);
      let shown = 0;
      let acc = 0;
      let last = 0;
      const frame = (now: number) => {
        acc += last ? Math.min(64, now - last) : 0;
        last = now;
        if (acc >= TICK_MS) {
          shown = Math.min(words, shown + WORDS_PER_TICK * Math.floor(acc / TICK_MS));
          acc %= TICK_MS;
          setRevealed(shown);
        }
        if (shown >= words) return ready();
        raf.current = requestAnimationFrame(frame);
      };
      raf.current = requestAnimationFrame(frame);
    },
    [],
  );

  const run = useCallback(
    async (forRange: string) => {
      abort.current?.abort();
      clearClocks();
      const ctrl = new AbortController();
      abort.current = ctrl;
      const reduced = prefersReducedMotion();
      const n = sourceIds.length;
      setPhase("reading");
      setError("");
      setSourcesDone(0);
      setRead(new Set());
      setGone(new Set());
      const label = ranges.find((r) => r.value === forRange)?.label ?? forRange;
      setStatus(`Reading ${total ? `${total} updates` : "your updates"}${label && `, range ${label}`}.`);
      // The checks walk down the sources while the request runs; the last one waits for the answer.
      if (!reduced) for (let k = 1; k < n; k++) later(() => setSourcesDone((d) => Math.max(d, k)), SOURCE_STEP * k);
      try {
        const gen = latest.current.generate;
        const result = gen
          ? await gen(forRange, ctrl.signal)
          : await sleep(reduced ? 0 : SOURCE_STEP * n + 200, ctrl.signal).then(() => sampleDigest(forRange, sampleRead.current));
        if (ctrl.signal.aborted) return;
        clearClocks();
        setSourcesDone(n);
        const list = SECTION_ORDER.flatMap((s) => result.filter((it) => it.section === s));
        const words = list.reduce((sum, it) => sum + splitWords(it.text).length, 0);
        const needsYou = list.filter((it) => it.section === "action").length;
        const go = () => {
          setItems(list);
          stream(words, list.length, needsYou);
        };
        if (reduced) go();
        else later(go, 260);
      } catch (e) {
        if (ctrl.signal.aborted) return;
        clearClocks();
        setPhase("error");
        setError(e instanceof Error && e.message ? e.message : "The digest could not be built.");
        setStatus("");
      }
    },
    [clearClocks, later, ranges, sourceIds.length, stream, total],
  );

  const stop = () => {
    abort.current?.abort();
    clearClocks();
    setPhase("idle");
    setSourcesDone(0);
    setStatus("Stopped. Nothing was summarized.");
    requestAnimationFrame(() => actionRef.current?.focus({ preventScroll: true }));
  };

  // Autostart once, when the card first comes into view.
  const canRun = sample || !!generate;
  const shouldAutoStart = canRun && (autoStart ?? sample);
  const started = useRef(false);
  useEffect(() => {
    const el = root.current;
    if (!shouldAutoStart || started.current || !el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || started.current) return;
        started.current = true;
        io.disconnect();
        void run(range);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldAutoStart, run, range]);

  const changeRange = (value: string) => {
    if (rangeProp === undefined) setOwnRange(value);
    onRangeChange?.(value);
    started.current = true;
    if (phase !== "idle") void run(value);
  };

  const left = ordered.filter((it) => !read.has(it.id));
  const markRead = (ids: string[], focusFrom?: string) => {
    if (!ids.length) return;
    if (phase === "streaming") {
      // Clearing while lines still write: stop the clock and settle without a "ready" announcement.
      cancelAnimationFrame(raf.current);
      setRevealed(Number.MAX_SAFE_INTEGER);
      setPhase("ready");
    }
    const next = new Set(read);
    for (const x of ids) next.add(x);
    setRead(next);
    if (latest.current.sample) for (const x of ids) sampleRead.current.add(x);
    latest.current.onMarkRead?.(ids);
    const remaining = ordered.filter((it) => !next.has(it.id));
    setStatus(remaining.length ? `Cleared. ${remaining.length} still open.` : "Everything is read.");
    // Focus moves on before the row folds away: the next line's button, or the footer action.
    const fromIndex = focusFrom ? ordered.findIndex((it) => it.id === focusFrom) : -1;
    const target = remaining.find((it) => ordered.indexOf(it) > fromIndex) ?? remaining[remaining.length - 1];
    const reduced = prefersReducedMotion();
    later(
      () => {
        setGone((g) => {
          const out = new Set(g);
          for (const x of ids) out.add(x);
          return out;
        });
      },
      reduced ? 0 : COLLAPSE_MS,
    );
    requestAnimationFrame(() => {
      const el = target ? root.current?.querySelector<HTMLElement>(`[data-su-catch-read="${CSS.escape(target.id)}"]`) : null;
      (el ?? actionRef.current)?.focus({ preventScroll: true });
    });
  };

  const open = (item: CatchUpItem) => {
    if (onOpen) return onOpen(item);
    setStatus(`Opening in ${sources[item.source]?.label ?? item.source} is simulated in this preview.`);
  };

  // Panels: the sources grid, the digest, the caught-up note or the error. The old one fades out before the new one fades in.
  const allGone = ordered.length > 0 && ordered.every((it) => gone.has(it.id));
  const target: Panel = phase === "error" ? "error" : phase === "idle" || phase === "reading" ? "sources" : ordered.length === 0 || allGone ? "clear" : "digest";
  const [panel, setPanel] = useState<Panel>(target);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (target === panel) return;
    const reduced = prefersReducedMotion();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the fade out has to start on the frame the target changes
    setLeaving(!reduced);
    const t = setTimeout(
      () => {
        setPanel(target);
        setLeaving(false);
      },
      reduced ? 0 : OUT_MS,
    );
    return () => clearTimeout(t);
  }, [target, panel]);
  const { outer, inner } = useHeightTween(panel);

  const since = rangeInfo ? ` since ${rangeInfo.since}` : "";
  const summary =
    phase === "idle" || phase === "error"
      ? total
        ? `${total} updates${since}`
        : `Updates${since}`
      : phase === "reading"
        ? `Reading ${total ? `${total} updates` : "updates"}`
        : left.length
          ? total
            ? `${total} updates, ${left.length} worth reading`
            : `${left.length} worth reading`
          : "Nothing left to read";

  const busy = phase === "reading" || phase === "streaming";
  const action =
    phase === "reading"
      ? { label: "Stop", variant: "secondary" as const, onClick: stop }
      : (phase === "streaming" || phase === "ready") && left.length
        ? { label: "Clear all", variant: "primary" as const, onClick: () => markRead(left.map((it) => it.id)) }
        : phase === "error"
          ? { label: "Try again", variant: "primary" as const, onClick: () => void run(range) }
          : phase === "ready"
          ? { label: "Check again", variant: "secondary" as const, onClick: () => void run(range) }
          : { label: rangeInfo?.action ?? (rangeInfo ? `Summarize the last ${rangeInfo.label.toLowerCase()}` : "Summarize"), variant: "primary" as const, onClick: () => ((started.current = true), void run(range)) };

  return (
    <section
      ref={root}
      aria-labelledby={`${id}-title`}
      className={cn("@container w-full max-w-[600px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-4 pt-4 @min-[440px]:px-5 @min-[440px]:pt-5">
        <div className="min-w-0 flex-1 basis-40">
          <h3 id={`${id}-title`} className="text-[15px] font-semibold leading-6 tracking-[-0.01em]">
            {title}
          </h3>
          <p className="truncate text-[12.5px] leading-5 text-muted-foreground tabular-nums">
            <SwapText value={summary}>{summary}</SwapText>
          </p>
        </div>
        {ranges.length > 1 && (
          <SegmentedControl aria-label="Time range" size="sm" className="shrink-0 @max-[439px]:w-full" value={range} onValueChange={changeRange} options={ranges.map((r) => ({ value: r.value, label: r.label }))} />
        )}
      </header>

      <div ref={outer} className="overflow-clip [overflow-clip-margin:6px]">
        <div ref={inner} className={cn("px-4 pb-1 pt-3 transition-opacity @min-[440px]:px-5 motion-reduce:transition-none", leaving ? "opacity-0 duration-100" : "opacity-100 duration-160 ease-out")}>
          {panel === "sources" && !sourceIds.length && <p className="pb-3 text-[13px] leading-5 text-muted-foreground">{phase === "reading" ? "Reading your updates." : "The digest shows here."}</p>}
          {panel === "sources" && sourceIds.length > 0 && (
            <ul key="sources" aria-label="Sources" className="grid grid-cols-1 gap-2 pb-3 @min-[400px]:grid-cols-2 animate-[su-catch-up-in_160ms_ease-out] motion-reduce:animate-none">
              {sourceIds.map((sid, k) => {
                const info = sources[sid] ?? { label: sid, unit: "updates" };
                const count = rangeCounts[sid];
                const state = phase !== "reading" ? "idle" : k < sourcesDone ? "done" : "reading";
                return (
                  <li key={sid} className="flex min-w-0 items-center gap-3 rounded-[10px] bg-muted/50 px-3 py-2.5 dark:bg-muted/40">
                    <SourceTile icon={info.icon} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium leading-5">{info.label}</span>
                      <span className="block truncate text-[12px] leading-4 text-muted-foreground tabular-nums">{count !== undefined ? `${count} ${info.unit}` : "Connected"}</span>
                    </span>
                    <span className="inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground">
                      {state === "reading" && <Spinner label="" className="size-3.5" />}
                      {state === "done" && <Check aria-hidden="true" strokeWidth={2.5} className="size-3.5 text-emerald-700 dark:text-emerald-400" data-su-m="pop" />}
                    </span>
                    <span className="sr-only">{state === "reading" ? ", reading" : state === "done" ? ", read" : ""}</span>
                  </li>
                );
              })}
            </ul>
          )}

          {panel === "digest" && (
            <div key="digest" className="pb-2 animate-[su-catch-up-in_160ms_ease-out] motion-reduce:animate-none" aria-busy={phase === "streaming" || undefined}>
              {SECTION_ORDER.map((sec) => {
                const rows = ordered.filter((it) => it.section === sec && !gone.has(it.id));
                if (!rows.length) return null;
                const unread = rows.filter((it) => !read.has(it.id)).length;
                const info = SECTIONS[sec];
                return (
                  <div key={sec} className="su-m-row" data-exiting={unread === 0 || undefined}>
                    <section aria-labelledby={`${id}-${sec}`}>
                      <h4 id={`${id}-${sec}`} className="flex items-center gap-1.5 pb-1 pt-2 text-[12.5px] font-medium leading-5 [&_svg]:size-3.5 [&_svg]:text-muted-foreground">
                        {info.icon}
                        {info.label}
                        <span className="text-muted-foreground tabular-nums">
                          <SwapText value={unread}>{unread}</SwapText>
                        </span>
                      </h4>
                      <ul className="pb-1">
                        {rows.map((it) => (
                          <DigestRow
                            key={it.id}
                            item={it}
                            info={sources[it.source] ?? { label: it.source, unit: "updates" }}
                            words={offsets.get(it.id)!}
                            revealed={revealed}
                            exiting={read.has(it.id)}
                            onOpen={onOpen || !safeHref(it.href) ? () => open(it) : undefined}
                            onRead={() => markRead([it.id], it.id)}
                          />
                        ))}
                      </ul>
                    </section>
                  </div>
                );
              })}
            </div>
          )}

          {panel === "clear" && (
            <div key="clear" className="flex flex-col items-center gap-2 px-2 py-7 text-center animate-[su-catch-up-in_160ms_ease-out] motion-reduce:animate-none">
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" data-su-m="confirm">
                <Check aria-hidden="true" strokeWidth={2.5} className="size-4.5" />
              </span>
              <p className="text-[14px] font-medium leading-5">{ordered.length ? "Inbox zero, for now" : "A quiet stretch"}</p>
              <p className="max-w-80 text-[12.5px] leading-5 text-muted-foreground">
                {ordered.length ? "Every line in this digest is read. New updates will show here next time." : "Nothing in this range needs a summary. Try a longer range."}
              </p>
            </div>
          )}

          {panel === "error" && (
            <div key="error" role="alert" className="mb-3 flex items-start gap-3 rounded-[10px] bg-destructive/8 px-3 py-3 animate-[su-catch-up-in_160ms_ease-out] motion-reduce:animate-none">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-700 dark:text-red-400" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium leading-5">The digest did not finish</p>
                <p className="text-[12.5px] leading-5 text-muted-foreground">{error}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {(model || canRun) && <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 @min-[440px]:px-5">
        {model ? (
          <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-muted-foreground">
            <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center text-primary [&_svg]:size-3.5">
              {model.mark ?? <Spark />}
            </span>
            <span className="truncate">{model.name}</span>
          </span>
        ) : (
          <span />
        )}
        {canRun && <Button ref={actionRef} size="sm" variant={action.variant} className="min-w-36 shrink-0" onClick={action.onClick} aria-busy={busy && phase === "reading" ? true : undefined}>
          <SwapText value={action.label}>{action.label}</SwapText>
        </Button>}
      </footer>}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </section>
  );
}

function SourceTile({ icon, className }: { icon?: ReactNode; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-background text-foreground/75 shadow-[0_0_0_1px_var(--border)] [&_svg]:size-3.5", className)}>
      {icon ?? <Spark />}
    </span>
  );
}

function DigestRow({
  item,
  info,
  words,
  revealed,
  exiting,
  onOpen,
  onRead,
}: {
  item: CatchUpItem;
  info: CatchUpSourceInfo;
  words: { start: number; words: string[] };
  revealed: number;
  exiting: boolean;
  onOpen?: () => void;
  onRead: () => void;
}) {
  const textId = useId();
  const shown = Math.max(0, Math.min(words.words.length, revealed - words.start));
  const started = shown > 0;
  const done = shown >= words.words.length;
  const people = item.people ?? [];
  const href = safeHref(item.href);
  // Where and when first; people last, as "with Rosa and 2 others".
  const meta = [item.context, item.when, people.length ? `with ${people[0].name.split(" ")[0]}${people.length > 1 ? ` and ${people.length - 1} ${people.length === 2 ? "other" : "others"}` : ""}` : ""].filter(Boolean);
  const action = cn("inline-flex size-7 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&_svg]:size-4", focusRing);
  return (
    <li className="su-m-row" data-exiting={exiting || undefined}>
      <div>
        <div className="relative flex items-start gap-3 py-2" inert={!done || exiting || undefined} aria-hidden={!started || undefined}>
          <SourceTile icon={info.icon} className="mt-px" />
          <div className="relative min-w-0 flex-1">
            <p id={textId} className="text-[13.5px] leading-5 text-pretty">
              <span className="sr-only">{info.label}: </span>
              {words.words.map((w, k) => (
                <span key={k} className={cn("transition-opacity duration-150 ease-out motion-reduce:transition-none", k < shown ? "opacity-100" : "opacity-0")}>
                  {w}
                </span>
              ))}
            </p>
            {meta.length > 0 && (
              <p className={cn("mt-1 flex min-w-0 items-center gap-2 text-[12px] leading-5 text-muted-foreground transition-opacity duration-150 motion-reduce:transition-none", done ? "opacity-100" : "opacity-0")}>
                {people.length > 0 && (
                  <span aria-hidden="true" className="flex shrink-0 -space-x-1">
                    {people.slice(0, 3).map((p) => (
                      <Avatar key={p.name} label={p.name} src={p.avatar} initials={p.name.charAt(0)} hue={AGENT_PALETTE[[...p.name].reduce((h, c) => h + c.charCodeAt(0), 0) % AGENT_PALETTE.length]} size="xs" shape="circle" ring decorative className="[--avatar-ring:var(--card)]" />
                    ))}
                  </span>
                )}
                <span className="truncate">{meta.join(" \u00b7 ")}</span>
              </p>
            )}
            {!started && (
              <span aria-hidden="true" className="absolute inset-0 flex flex-col gap-2 pt-1">
                <span className="h-3 w-[88%] rounded-full bg-muted animate-pulse motion-reduce:animate-none" />
                <span className="h-3 w-[56%] rounded-full bg-muted animate-pulse motion-reduce:animate-none" />
              </span>
            )}
          </div>
          <div className={cn("flex shrink-0 items-center gap-0.5 transition-opacity duration-150 motion-reduce:transition-none", done ? "opacity-100" : "opacity-0")}>
            <Tooltip content={`Open in ${info.label}`}>
              {href && !onOpen ? (
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Open in ${info.label} (new tab)`} aria-describedby={textId} className={action}>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ) : (
                <button type="button" aria-label={`Open in ${info.label}`} aria-describedby={textId} className={action} onClick={onOpen}>
                  <ArrowUpRight aria-hidden="true" />
                </button>
              )}
            </Tooltip>
            <Tooltip content="Done with this">
              <button type="button" data-su-catch-read={item.id} aria-label="Mark read" aria-describedby={textId} className={action} onClick={onRead}>
                <Check aria-hidden="true" />
              </button>
            </Tooltip>
          </div>
        </div>
      </div>
    </li>
  );
}

export default CatchUp;
