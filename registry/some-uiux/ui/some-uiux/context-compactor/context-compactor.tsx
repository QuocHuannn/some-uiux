"use client";
/** @registry name="context-compactor" type="ui" title="Context compactor" description="A context window you can compact and watch: older unpinned turns squeeze farthest-first into one summary on a GPU spring track, the total rolls down like an odometer and the saving lands in a fixed status rail, with warn and full ticks, error and retry." */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { mergeRows, type MotionRow } from "@/lib/some-uiux/motion-utils";
import { createSpring, MotionStyle, prefersReducedMotion, SPRING, usePlay, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { formatPct, formatTokens } from "@/components/ui/some-uiux/context-window/context-utils";
import { Odometer } from "./odometer";

export type CompactKind = "system" | "tools" | "files" | "history" | "summary" | "other";

export interface CompactPart {
  id: string;
  label: string;
  tokens: number;
  kind: CompactKind;
  /** Pinned: a compaction leaves it alone. */
  keep?: boolean;
  /** Extra words for the status rail while the part is hovered. */
  detail?: string;
}

export interface CompactionPlan {
  /** Ids of the parts that are folded away. */
  remove: string[];
  /** The part that takes their place. */
  summary: CompactPart;
}

export interface CompactionOptions {
  /** Newest history turns kept as they are. */
  keepRecent?: number;
  /** The summary's size as a fraction of what it folds. */
  summaryRatio?: number;
}

/** A default fold: history parts not pinned, except the newest `keepRecent`, into one summary of `summaryRatio` of their size (400 tokens at least). */
export function planCompaction(parts: CompactPart[], { keepRecent = 2, summaryRatio = 0.1 }: CompactionOptions = {}): CompactionPlan | null {
  const history = parts.filter((p) => p.kind === "history");
  const old = history.slice(0, Math.max(0, history.length - Math.max(0, keepRecent))).filter((p) => !p.keep);
  if (!old.length) return null;
  const sum = old.reduce((n, p) => n + p.tokens, 0);
  return { remove: old.map((p) => p.id), summary: { id: "summary", label: "Summary of earlier turns", tokens: Math.max(400, Math.round(sum * summaryRatio)), kind: "summary" } };
}

/** The parts after the plan: the folded ones are gone and the summary sits where the first of them was. */
export function applyCompaction(parts: CompactPart[], plan: CompactionPlan | null): CompactPart[] {
  if (!plan) return parts;
  const gone = new Set(plan.remove);
  const out: CompactPart[] = [];
  let placed = false;
  for (const p of parts) {
    if (gone.has(p.id)) {
      if (!placed) out.push({ ...plan.summary, id: parts.some((q) => q.id === plan.summary.id) ? `${plan.summary.id}-${Date.now()}` : plan.summary.id });
      placed = true;
    } else out.push(p);
  }
  return out;
}

/** The sample session the block shows when no parts are passed. */
export const DEFAULT_COMPACT_PARTS: CompactPart[] = [
  { id: "system", label: "System prompt", tokens: 4200, kind: "system" },
  { id: "tools", label: "Tool schemas", tokens: 9800, kind: "tools" },
  { id: "spec", label: "billing-spec.md", tokens: 14500, kind: "files", keep: true },
  { id: "t1", label: "Plan the migration", tokens: 28400, kind: "history" },
  { id: "t2", label: "Run the dry run", tokens: 44600, kind: "history" },
  { id: "t3", label: "Fix the failing invoices", tokens: 39800, kind: "history" },
  { id: "t4", label: "Review the diff", tokens: 18200, kind: "history" },
  { id: "t5", label: "Write the rollout note", tokens: 12900, kind: "history" },
];

export interface ContextCompactorProps {
  /** What fills the context, in order. Omit for the uncontrolled block on defaultParts. */
  parts?: CompactPart[];
  /** The first parts when uncontrolled. */
  defaultParts?: CompactPart[];
  /** The model's context window in tokens. */
  limit?: number;
  /** Called when Compact is pressed, with the plan for the current parts. With controlled parts and no onCompact, no button renders. */
  onCompact?: (plan: CompactionPlan | null) => void;
  /** Called after the built-in (uncontrolled) compaction commits the next parts. */
  onPartsChange?: (next: CompactPart[], plan: CompactionPlan) => void;
  /** A border trace runs, the foldable segments sweep and the button holds its width. */
  compacting?: boolean;
  /** A failure for the status rail; the button turns into Retry. */
  error?: string | null;
  /** Retry after an error. Defaults to compacting again. */
  onRetry?: () => void;
  /** Amber from here (a fraction of the limit). */
  warnAt?: number;
  /** Red from here (a fraction of the limit). */
  fullAt?: number;
  /** Newest history turns a compaction keeps. */
  keepRecent?: number;
  /** The summary's size as a fraction of what it folds. */
  summaryRatio?: number;
  actionLabel?: string;
  title?: ReactNode;
  /** The words after the title; defaults to the window size. */
  subtitle?: ReactNode;
  /** The status rail when there are no parts. */
  emptyMessage?: string;
  /** The list of parts under the divider. */
  showLegend?: boolean;
  className?: string;
}

const COLOR: Record<CompactKind, string> = {
  system: "bg-slate-500 dark:bg-slate-400",
  tools: "bg-purple-500 dark:bg-purple-400",
  files: "bg-sky-500 dark:bg-sky-400",
  history: "bg-indigo-500 dark:bg-indigo-400",
  summary: "bg-emerald-500 dark:bg-emerald-400",
  other: "bg-teal-500 dark:bg-teal-400",
};
/** Farthest leaving turn first, one step apart, the whole fold within the spread. */
const STEP = 55;
const SPREAD = 240;
const DEMO_WORK = 1100;

type Seg = { off: SpringHandle; len: SpringHandle; timer: number };

/**
 * A context window you can compact and watch. Older unpinned turns squeeze farthest-first into one Summary segment on
 * a spring track that moves only by transform, the total rolls down like an odometer and the saving lands in a status
 * rail of fixed height, so nothing below it moves. Works on its own sample parts, or on yours with onCompact.
 */
export function ContextCompactor({
  parts,
  defaultParts = DEFAULT_COMPACT_PARTS,
  limit = 200_000,
  onCompact,
  onPartsChange,
  compacting = false,
  error = null,
  onRetry,
  warnAt = 0.8,
  fullAt = 0.95,
  keepRecent = 2,
  summaryRatio = 0.1,
  actionLabel = "Compact",
  title = "Context",
  subtitle,
  emptyMessage = "No context loaded yet. Turns and files appear here as the session grows.",
  showLegend = true,
  className,
}: ContextCompactorProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultParts);
  const list = parts ?? own;
  const [busy, setBusy] = useState(false);
  const working = compacting || busy;
  const warn = Math.min(Math.max(0, warnAt), 1);
  const full = Math.max(warn, Math.min(fullAt, 1));
  const plan = useMemo(() => planCompaction(list, { keepRecent, summaryRatio }), [list, keepRecent, summaryRatio]);
  const foldable = useMemo(() => new Set(plan?.remove ?? []), [plan]);

  const used = list.reduce((n, p) => n + p.tokens, 0);
  const pct = limit > 0 ? used / limit : 0;
  const scale = Math.max(limit, used, 1);
  const state = used === 0 ? "empty" : pct > 1 ? "over" : pct >= full ? "full" : pct >= warn ? "warn" : "ok";

  /* ── Rows and the saving ── */
  const [rows, setRows] = useState<MotionRow<CompactPart>[]>(() => list.map((item) => ({ item, key: item.id, exiting: false })));
  const [saved, setSaved] = useState<{ tokens: number; freed: number } | null>(null);
  const prev = useRef(list);
  const delays = useRef<Record<string, number>>({});
  useLayoutEffect(() => {
    const before = prev.current;
    if (before === list) return;
    prev.current = list;
    const now = new Set(list.map((p) => p.id));
    const leaving = before.filter((p) => !now.has(p.id));
    const summary = list.find((p) => p.kind === "summary" && !before.some((b) => b.id === p.id));
    const beforeUsed = before.reduce((n, p) => n + p.tokens, 0);
    const gain = summary && leaving.length ? leaving.reduce((n, p) => n + p.tokens, 0) - summary.tokens : 0;
    setSaved(gain > 0 ? { tokens: gain, freed: beforeUsed ? gain / beforeUsed : 0 } : null);
    const at = summary ? list.indexOf(summary) : list.length;
    const order = [...leaving].sort((a, b) => Math.abs(before.indexOf(b) - at) - Math.abs(before.indexOf(a) - at));
    const step = order.length > 1 ? Math.min(STEP, SPREAD / (order.length - 1)) : 0;
    const d: Record<string, number> = {};
    order.forEach((p, i) => (d[p.id] = i * step));
    delays.current = d;
    setRows((r) => mergeRows(r, list, (p) => p.id));
  }, [list]);

  /* ── The track: two springs per segment (offset and length), written straight to transforms ── */
  const segs = useRef(new Map<string, Seg>());
  const els = useRef(new Map<string, HTMLSpanElement>());
  const seps = useRef(new Map<string, HTMLSpanElement>());
  const paint = useCallback((key: string) => {
    const s = segs.current.get(key);
    if (!s) return;
    const off = s.off.value;
    const len = Math.max(0, s.len.value);
    const el = els.current.get(key);
    const sep = seps.current.get(key);
    if (el) el.style.transform = `translate3d(${off * 100}%, 0, 0) scaleX(${len})`;
    if (sep) {
      sep.style.transform = `translate3d(${(off + len) * 100}%, 0, 0)`;
      sep.style.opacity = len > 0.002 ? "1" : "0";
    }
  }, []);
  const seg = useCallback(
    (key: string, off: number, len: number) => {
      let s = segs.current.get(key);
      if (!s) {
        const made: Seg = { timer: 0, off: null as unknown as SpringHandle, len: null as unknown as SpringHandle };
        made.off = createSpring(off, { config: SPRING.glide, onUpdate: () => paint(key) });
        made.len = createSpring(len, {
          config: SPRING.glide,
          onUpdate: () => paint(key),
          onRest: (v) => {
            if (v === 0 && segs.current.get(key) === made) setRows((r) => (r.some((x) => x.key === key && x.exiting) ? r.filter((x) => x.key !== key) : r));
          },
        });
        segs.current.set(key, made);
        s = made;
      }
      return s;
    },
    [paint],
  );
  const mounted = useRef(false);
  useLayoutEffect(() => {
    const first = !mounted.current;
    mounted.current = true;
    const target = new Map<string, { off: number; len: number }>();
    let cum = 0;
    for (const p of list) {
      target.set(p.id, { off: cum / scale, len: p.tokens / scale });
      cum += p.tokens;
    }
    const summary = list.find((p) => p.kind === "summary");
    let lastLive = 0;
    rows.forEach((r) => {
      const t = target.get(r.key);
      if (t) lastLive = t.off;
      const exiting = r.exiting;
      /** A part that just left but is not marked yet: the next pass (with the merged rows) moves it. */
      if (!t && !exiting) return;
      const dest = exiting ? { off: summary ? target.get(summary.id)!.off : lastLive, len: 0 } : t!;
      const fresh = !segs.current.has(r.key);
      const s = seg(r.key, dest.off, first || exiting ? dest.len : 0);
      clearTimeout(s.timer);
      if (first || prefersReducedMotion()) {
        s.off.set(dest.off);
        s.len.set(dest.len);
        if (first) {
          s.off.jump(dest.off);
          s.len.jump(dest.len);
        }
      } else if (exiting) {
        const go = () => {
          s.off.set(dest.off);
          s.len.set(0);
        };
        const wait = delays.current[r.key] ?? 0;
        if (wait) s.timer = window.setTimeout(go, wait);
        else go();
      } else {
        /** A new segment grows in place once the leaving ones have started to fold. */
        if (fresh) s.off.jump(dest.off);
        const wait = fresh ? Math.min(SPREAD, Math.max(0, ...Object.values(delays.current))) * 0.5 : 0;
        const go = () => {
          s.off.set(dest.off);
          s.len.set(dest.len);
        };
        if (wait) s.timer = window.setTimeout(go, wait);
        else go();
      }
      paint(r.key);
    });
    for (const key of [...segs.current.keys()]) {
      if (!rows.some((r) => r.key === key)) {
        const s = segs.current.get(key)!;
        clearTimeout(s.timer);
        s.off.stop();
        s.len.stop();
        segs.current.delete(key);
      }
    }
  }, [rows, list, scale, seg, paint]);
  useEffect(() => {
    const map = segs.current;
    return () => {
      for (const s of map.values()) {
        clearTimeout(s.timer);
        s.off.stop();
        s.len.stop();
      }
    };
  }, []);

  /* ── Compact, built in when uncontrolled ── */
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const compact = () => {
    onCompact?.(plan);
    if (parts || !plan) return;
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      const next = applyCompaction(own, plan);
      setOwn(next);
      onPartsChange?.(next, plan);
    }, DEMO_WORK);
  };
  const press = () => {
    if (working) return;
    if (error) return onRetry ? onRetry() : compact();
    compact();
  };
  const showButton = !(parts && !onCompact);

  /* ── Hover cross-highlight (fine pointers only, so a tap never sticks) ── */
  const [hot, setHot] = useState<string | null>(null);
  const hover = (key: string | null) => (e: PointerEvent) => {
    if (e.pointerType === "mouse") setHot(key);
  };
  const hotPart = hot ? list.find((p) => p.id === hot) : undefined;

  const play = usePlay(saved?.tokens ?? 0, (a, b) => (b > 0 && b !== a ? "confirm" : undefined));
  const shake = usePlay(error ?? "", (a, b) => (b && b !== a ? "shake" : undefined));
  const left = Math.max(0, limit - used);

  let rail: ReactNode;
  let railEnd: ReactNode = `Warns ${formatPct(warn)}`;
  if (hotPart) {
    rail = (
      <span className="flex min-w-0 items-center gap-1.5">
        <span aria-hidden className={cn("size-2 shrink-0 rounded-[2px]", COLOR[hotPart.kind])} />
        <span className="truncate text-foreground">{hotPart.label}</span>
        <span className="shrink-0 tabular-nums">
          {formatTokens(hotPart.tokens)} ({formatPct(hotPart.tokens / Math.max(limit, 1))})
        </span>
        {(hotPart.keep || foldable.has(hotPart.id) || hotPart.detail) && (
          <span className="shrink-0">· {hotPart.detail ?? (hotPart.keep ? "Pinned" : "Foldable")}</span>
        )}
      </span>
    );
  } else if (error) {
    rail = (
      <span key={error} data-su-m={shake} className="flex min-w-0 items-center gap-1.5 text-red-700 dark:text-red-300">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden className="size-3.5 shrink-0">
          <circle cx="8" cy="8" r="6.25" />
          <path d="M8 4.9v3.6M8 11h.01" />
        </svg>
        <span className="truncate">{error}</span>
      </span>
    );
    railEnd = "Unchanged";
  } else if (working) {
    rail = <span className="truncate">{plan ? `Folding ${plan.remove.length} older ${plan.remove.length === 1 ? "turn" : "turns"} into summary...` : "Compacting..."}</span>;
  } else if (saved) {
    rail = (
      <span className="flex min-w-0 items-center gap-1.5">
        <span key={saved.tokens} data-su-m={play} className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
            <path className="su-m-stroke" pathLength={1} d="M3.5 8.5l3 3 6-7" />
          </svg>
          Saved {formatTokens(saved.tokens)}
        </span>
        <span className="truncate">· {formatPct(saved.freed)} freed</span>
      </span>
    );
    railEnd = `${formatTokens(left)} free`;
  } else if (state === "empty") {
    rail = <span className="truncate">{emptyMessage}</span>;
  } else if (state === "over") {
    rail = <span className="truncate text-red-700 dark:text-red-400">Over limit by {formatTokens(used - limit)}</span>;
  } else if (state === "full") {
    rail = <span className="truncate text-red-700 dark:text-red-400">Almost full · {formatTokens(left)} left</span>;
  } else if (state === "warn") {
    rail = <span className="truncate text-amber-700 dark:text-amber-400">Filling up · {formatTokens(left)} left</span>;
  } else {
    rail = <span className="truncate">{formatTokens(left)} free</span>;
  }

  const announce = working ? "Compacting the context." : error ? `Compaction failed: ${error}` : saved ? `Compacted. Saved ${formatTokens(saved.tokens)} tokens; ${formatPct(pct)} of context used.` : "";
  const ticks = [
    { at: (warn * limit) / scale, cls: "bg-foreground/25" },
    { at: (full * limit) / scale, cls: "bg-foreground/35" },
    ...(used > limit ? [{ at: limit / scale, cls: "bg-red-500" }] : []),
  ];
  const strong = !!error || state === "warn" || state === "full" || state === "over";
  const live = rows.filter((r) => !r.exiting);

  return (
    <section aria-labelledby={`${id}-h`} className={cn("relative flex flex-col rounded-2xl border border-border bg-card px-5 pt-4 pb-5 shadow-xs", className)}>
      <MotionStyle />
      {working && (
        <svg aria-hidden className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible text-foreground/70 motion-reduce:hidden">
          <rect
            x="0.75"
            y="0.75"
            rx="16"
            pathLength={100}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="14 86"
            className="[animation:su-cc-trace_1.6s_linear_infinite]"
            style={{ width: "calc(100% - 1.5px)", height: "calc(100% - 1.5px)" }}
          />
        </svg>
      )}
      <style>{`@keyframes su-cc-trace{to{stroke-dashoffset:-100}}@keyframes su-cc-sweep{from{transform:translateX(-100%)}to{transform:translateX(100%)}}`}</style>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id={`${id}-h`} className="text-[12.5px] text-muted-foreground">
            <span className="font-medium text-foreground/80">{title}</span>
            <span> · {subtitle ?? `${formatTokens(limit)} window`}</span>
          </h3>
          <span className="flex items-baseline gap-1.5 text-[13px] text-muted-foreground tabular-nums">
            <Odometer value={used.toLocaleString("en-US")} className="text-[24px] leading-8 font-semibold tracking-tight text-foreground" />
            <span className="whitespace-nowrap">/ {formatTokens(limit)}</span>
            <span aria-hidden>·</span>
            <span className={cn(state === "over" || state === "full" ? "text-red-600 dark:text-red-400" : state === "warn" ? "text-amber-700 dark:text-amber-400" : undefined)}>{formatPct(pct)}</span>
          </span>
        </div>
        {showButton && (
          <Button
            variant={working ? "secondary" : strong ? "primary" : "secondary"}
            size="md"
            className="min-w-30 px-4"
            aria-busy={working || undefined}
            disabled={working || (!error && !plan)}
            onClick={press}
          >
            <span className="grid justify-items-center">
              <span className={cn("[grid-area:1/1] inline-flex items-center gap-2", !working && "invisible")}>
                <Spinner className="size-[1.1em]" label="" />
                Compacting
              </span>
              <span className={cn("[grid-area:1/1]", (working || !error) && "invisible")}>Retry</span>
              <span className={cn("[grid-area:1/1]", (working || error) && "invisible")}>{actionLabel}</span>
            </span>
          </Button>
        )}
      </div>

      <div
        role="meter"
        aria-labelledby={`${id}-h`}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={used}
        aria-valuetext={`${formatPct(pct)} used, ${formatTokens(used)} of ${formatTokens(limit)} tokens`}
        className="relative mt-3.5 overflow-x-clip rounded-[10px] bg-muted/65 p-[3px] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--border)_80%,transparent)]"
        onPointerLeave={hover(null)}
      >
        <div aria-hidden className="relative h-3.5 w-full overflow-hidden rounded-[7px] bg-muted/50">
          {rows.map((r) => {
            const sweep = working && foldable.has(r.key);
            return (
              <span
                key={r.key}
                ref={(el) => {
                  if (el) els.current.set(r.key, el);
                  else els.current.delete(r.key);
                }}
                data-segment={r.key}
                onPointerEnter={r.exiting ? undefined : hover(r.key)}
                className={cn(
                  "absolute inset-y-0 left-0 w-full origin-left overflow-hidden will-change-transform transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)",
                  COLOR[r.item.kind],
                  hot && hot !== r.key && "opacity-35",
                )}
                style={{ transform: "translate3d(0, 0, 0) scaleX(0)" }}
              >
                {sweep && (
                  <span className="absolute inset-0 bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--card)_55%,transparent),transparent)] [animation:su-cc-sweep_1.2s_linear_infinite] motion-reduce:hidden" />
                )}
              </span>
            );
          })}
          {rows.map((r) => (
            <span
              key={`sep-${r.key}`}
              ref={(el) => {
                if (el) seps.current.set(r.key, el);
                else seps.current.delete(r.key);
              }}
              className="pointer-events-none absolute inset-y-0 left-0 w-full will-change-transform"
              style={{ transform: "translate3d(0, 0, 0)", opacity: 0 }}
            >
              <span className="absolute inset-y-0 -left-px w-[2px] bg-card" />
            </span>
          ))}
        </div>
        {ticks.map((t, i) => (
          <span key={i} aria-hidden className={cn("pointer-events-none absolute -top-px -bottom-px w-px", t.cls)} style={{ left: `calc(3px + (100% - 6px) * ${t.at})` }} />
        ))}
      </div>

      <div className="mt-2.5 flex h-5 items-center justify-between gap-3 text-[12px] text-muted-foreground">
        <div className="min-w-0 flex-1">{rail}</div>
        <span className="shrink-0 tabular-nums">{railEnd}</span>
      </div>

      {showLegend && live.length > 0 && (
        <ul className="mt-4 grid grid-cols-1 gap-x-7 border-t pt-3 sm:grid-cols-2" onPointerLeave={hover(null)}>
          {live.map((r) => (
            <li
              key={r.key}
              onPointerEnter={hover(r.key)}
              className={cn(
                "-mx-1.5 flex h-7 min-w-0 items-center gap-2 rounded-md px-1.5 text-[12.5px] transition-[opacity,background-color] duration-(--su-dur-fast) ease-(--su-ease-out)",
                hot === r.key && "bg-muted/70",
                hot && hot !== r.key && "opacity-45",
              )}
            >
              <span aria-hidden className={cn("size-2 shrink-0 rounded-[2px]", COLOR[r.item.kind])} />
              <span className="min-w-0 flex-1 truncate">{r.item.label}</span>
              {r.item.keep && <span className="shrink-0 text-[11px] text-muted-foreground">Pinned</span>}
              <span className="w-12 shrink-0 text-right text-[12px] text-muted-foreground tabular-nums">{formatTokens(r.item.tokens)}</span>
            </li>
          ))}
        </ul>
      )}
      <span role="status" className="sr-only">
        {announce}
      </span>
    </section>
  );
}
