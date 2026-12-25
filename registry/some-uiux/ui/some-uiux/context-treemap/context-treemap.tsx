"use client";
/** @registry name="context-treemap" type="ui" title="Context treemap" description="What fills an agent's context as a map: every part is a tile sized by its tokens, free room is a dashed tile, tiles glide as the session grows and a compaction squeezes the old turns into their summary." */

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import {
  contextState,
  contextTotals,
  formatPct,
  formatTokens as defaultFormat,
  isReserve,
  resolveLimit,
  segTokens,
  stateSentence,
  type ContextSegment,
  type ContextState,
} from "@/components/ui/some-uiux/context-window/context-utils";
import { placeMerged, type Item, type Placed } from "./treemap-layout";

export type { ContextKind, ContextPart, ContextSegment } from "@/components/ui/some-uiux/context-window/context-utils";

export interface ContextTile {
  segmentId: string;
  partId?: string;
  label: string;
  tokens: number;
  detail?: string;
}

export interface ContextTreemapProps {
  segments: ContextSegment[];
  limit?: number;
  model?: string;
  limits?: Record<string, number>;
  warnAt?: number;
  fullAt?: number;
  onCompact?: () => void;
  compacting?: boolean;
  compactLabel?: string;
  /** The window before a compaction: a Before / After switch glides between the two. */
  before?: ContextSegment[];
  /** Click or Enter on a tile. */
  onOpen?: (tile: ContextTile) => void;
  /** Map height in px. */
  height?: number;
  title?: ReactNode;
  freeLabel?: string;
  formatTokens?: (n: number) => string;
  className?: string;
}

type Style = "history" | "files" | "tools" | "other" | "output" | "summary" | "free";
interface Leaf {
  id: string;
  ids: string[];
  label: string;
  tokens: number;
  style: Style;
  segmentId: string;
  segLabel?: string;
  partId?: string;
  detail?: string;
  summaryOf?: string[];
  members?: string[];
  /** The label of the largest member of a folded tile. */
  base?: string;
}
type Tile = Placed<Leaf>;

const TILE_STYLE: Record<Style, string> = {
  history: "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_14%,transparent)] ring-1 ring-inset ring-[color-mix(in_srgb,var(--su-accent,var(--primary))_15%,transparent)] dark:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_18%,transparent)]",
  files: "bg-foreground/[0.055] dark:bg-foreground/[0.075]",
  tools: "bg-foreground/[0.09] ring-1 ring-inset ring-foreground/15 dark:bg-foreground/[0.12]",
  other: "bg-foreground/[0.04] ring-1 ring-inset ring-foreground/10",
  summary:
    "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_30%,transparent)] ring-1 ring-inset ring-[color-mix(in_srgb,var(--su-accent,var(--primary))_40%,transparent)] shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--foreground)_55%,transparent)]",
  output: "text-foreground",
  free: "border border-dashed border-foreground/20",
};
const HATCH = "repeating-linear-gradient(135deg, color-mix(in srgb, currentcolor 14%, transparent 86%) 0px, color-mix(in srgb, currentcolor 14%, transparent 86%) 2px, transparent 2px, transparent 6px)";
const SWATCH: Record<Style, string> = { ...TILE_STYLE, output: "", free: "" };

const styleOf = (s: ContextSegment, summary = false): Style => (summary ? "summary" : isReserve(s) ? "output" : s.kind === "history" ? "history" : s.kind === "files" ? "files" : s.kind === "tools" ? "tools" : "other");
type Rect4 = { x: number; y: number; w: number; h: number };
const GAP_TOP = 7;
const GAP_IN = 2;

/** One tile per part (or per segment without parts); small ones fold into "X + N more". */
function buildTiles(segments: ContextSegment[], limit: number | null, free: number, w: number, h: number, freeLabel: string): Tile[] {
  const topItems: Item<Leaf>[] = [];
  const bySeg = new Map<string, ContextSegment>();
  for (const s of segments) {
    const t = segTokens(s);
    if (t <= 0) continue;
    bySeg.set(s.id, s);
    topItems.push({ v: t, data: { id: s.id, ids: [s.id], label: s.label, tokens: t, style: styleOf(s), segmentId: s.id, detail: s.detail, summaryOf: s.summaryOf } });
  }
  if (limit && free > 0 && free / limit >= 0.03) topItems.push({ v: free, data: { id: "free", ids: ["free"], label: freeLabel, tokens: free, style: "free", segmentId: "free" } });

  const mergeLeaf = (members: Item<Leaf>[], within?: ContextSegment): Item<Leaf> => {
    const [head] = members;
    const tokens = members.reduce((n, m) => n + m.v, 0);
    return {
      v: tokens,
      data: {
        id: `m:${members.map((m) => m.data.id).join("+")}`,
        ids: members.flatMap((m) => m.data.ids),
        label: `${head!.data.base ?? head!.data.label} + ${members.flatMap((m) => m.data.members ?? [m.data.label]).length - 1} more`,
        base: head!.data.base ?? head!.data.label,
        tokens,
        style: within ? styleOf(within) : "other",
        segmentId: within?.id ?? head!.data.segmentId,
        segLabel: within?.label,
        members: members.flatMap((m) => m.data.members ?? [m.data.label]),
        summaryOf: members.flatMap((m) => m.data.summaryOf ?? []),
      },
    };
  };

  const top = placeMerged(topItems, w, h, GAP_TOP, (m) => mergeLeaf(m), (l) => l.style === "free");
  const out: Tile[] = [];
  for (const t of top) {
    const seg = bySeg.get(t.data.id);
    const parts = seg?.parts?.filter((p) => p.tokens > 0);
    if (!seg || !parts || !parts.length) {
      out.push(t);
      continue;
    }
    const inner = placeMerged(
      parts.map((p): Item<Leaf> => ({ v: p.tokens, data: { id: p.id, ids: [p.id], label: p.label, tokens: p.tokens, style: styleOf(seg, !!p.summaryOf?.length), segmentId: seg.id, segLabel: seg.label, partId: p.id, detail: p.detail, summaryOf: p.summaryOf } })),
      t.w,
      t.h,
      GAP_IN,
      (m) => mergeLeaf(m, seg),
    );
    for (const p of inner) out.push({ ...p, x: t.x + p.x, y: t.y + p.y });
  }
  return out;
}

/**
 * What fills an agent's context, as a map. Each part is a tile sized by its tokens, free room is a dashed tile. Tiles glide
 * as the session grows; replace old turns with a part whose `summaryOf` lists their ids and they fly into it.
 */
export function ContextTreemap({
  segments,
  limit: limitProp,
  model,
  limits,
  warnAt = 0.8,
  fullAt = 0.95,
  onCompact,
  compacting,
  compactLabel = "Compact",
  before,
  onOpen,
  height = 300,
  title = "Context",
  freeLabel = "Free",
  formatTokens: fmt = defaultFormat,
  className,
}: ContextTreemapProps) {
  const titleId = useId();
  const [view, setView] = useState<"before" | "after">("after");
  const segs = before && view === "before" ? before : segments;
  const limit = useMemo(() => resolveLimit(limitProp, model, limits), [limitProp, model, limits]);
  const totals = contextTotals(segs, limit);
  const state: ContextState = limit ? contextState(totals.fill, warnAt, fullAt) : "ok";
  const [hot, setHot] = useState<string | null>(null);

  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const free = Math.max(0, totals.free);
  const tiles = useMemo(() => (width > 0 ? buildTiles(segs, limit, free, width, height, freeLabel) : []), [segs, limit, free, width, height, freeLabel]);

  // Tiles that left: they fly into the summary that replaced them, or fade where they were.
  type Ghost = { tile: Tile; to: Tile | null; go: boolean };
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const last = useRef<Tile[]>(tiles);
  useLayoutEffect(() => {
    const prev = last.current;
    last.current = tiles;
    if (prefersReducedMotion() || !prev.length || !tiles.length) return;
    const now = new Set(tiles.map((t) => t.data.id));
    const gone = prev.filter((t) => !now.has(t.data.id) && t.data.style !== "free");
    if (!gone.length) return;
    const g = gone.map((tile) => ({ tile, to: tiles.find((n) => n.data.summaryOf?.some((s) => tile.data.ids.includes(s))) ?? null, go: false }));
    setGhosts(g);
    const f = requestAnimationFrame(() => requestAnimationFrame(() => setGhosts((x) => x.map((y) => ({ ...y, go: true })))));
    const t = setTimeout(() => setGhosts([]), 340);
    return () => {
      cancelAnimationFrame(f);
      clearTimeout(t);
    };
  }, [tiles]);

  const groups = useMemo(() => {
    const seen = new Map<string, { label: string; tokens: number; style: Style }>();
    for (const t of tiles) {
      if (t.data.style === "free") continue;
      const key = (t.data.members && t.data.segLabel === undefined) ? t.data.id : t.data.segmentId;
      const seg = segs.find((s) => s.id === t.data.segmentId);
      const label = (t.data.members && t.data.segLabel === undefined) ? t.data.label : (seg?.label ?? t.data.label);
      const tokens = (t.data.members && t.data.segLabel === undefined) ? t.data.tokens : seg ? segTokens(seg) : t.data.tokens;
      if (!seen.has(key)) seen.set(key, { label, tokens, style: (t.data.members && t.data.segLabel === undefined) ? "other" : seg ? styleOf(seg) : t.data.style });
    }
    return [...seen.values()];
  }, [tiles, segs]);

  const hotTile = hot ? tiles.find((t) => t.data.id === hot) : undefined;
  const sentence = limit ? stateSentence(state, totals, fmt) : "";
  const freed = before ? contextTotals(before, limit).used - contextTotals(segments, limit).used : 0;
  const tone = state === "ok" ? "" : state === "warn" ? "text-amber-700 dark:text-amber-400" : "text-red-600 dark:text-red-400";

  const meter = limit
    ? {
        role: "meter" as const,
        "aria-labelledby": titleId,
        "aria-valuemin": 0,
        "aria-valuemax": limit,
        "aria-valuenow": Math.min(totals.used, limit),
        "aria-valuetext": `${formatPct(totals.pct)} used, ${fmt(totals.used)} of ${fmt(limit)} tokens. ${sentence}`,
      }
    : { role: "meter" as const, "aria-labelledby": titleId, "aria-valuenow": totals.used, "aria-valuetext": `${fmt(totals.used)} tokens used` };

  const tileStyle = (t: Rect4, extra?: CSSProperties): CSSProperties => ({
    translate: `${t.x}px ${t.y}px`,
    width: t.w,
    height: t.h,
    ...extra,
  });

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <section aria-labelledby={titleId} className="flex flex-col gap-3 text-foreground">
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 id={titleId} className="text-[13px] font-medium text-muted-foreground">
                {title}
              </h3>
              {model && <span className="rounded-full border border-border px-2 py-px text-[11.5px] leading-[18px] text-muted-foreground">{model}</span>}
            </div>
            <div {...meter} className="mt-1 flex flex-wrap items-baseline gap-x-2 tabular-nums">
              {limit ? (
                <>
                  <span className={cn("text-[26px] leading-none font-semibold tracking-tight", tone)}>{formatPct(totals.pct)}</span>
                  <span className="text-[13px] text-muted-foreground">
                    <span className="font-medium text-foreground">{fmt(totals.used)}</span> / {fmt(limit)} tokens
                  </span>
                </>
              ) : (
                <span className="text-[13px] text-muted-foreground">
                  <span className="font-medium text-foreground">{fmt(totals.used)}</span> tokens
                </span>
              )}
            </div>
            {before && freed > 0 ? (
              <p className="mt-1.5 text-[12.5px] font-medium text-muted-foreground" aria-live="polite">
                Compaction freed {fmt(freed)}
              </p>
            ) : state !== "ok" ? (
              <p className={cn("mt-1.5 text-[12.5px] font-medium", tone)} aria-live="polite">
                {sentence}
              </p>
            ) : null}
          </div>
          {(onCompact || before) && (
            <div className="flex flex-wrap items-center gap-2">
              {before && (
                <SegmentedControl
                  aria-label="Before or after compaction"
                  size="sm"
                  value={view}
                  onValueChange={(v) => setView(v as "before" | "after")}
                  options={[
                    { value: "before", label: "Before" },
                    { value: "after", label: "After" },
                  ]}
                />
              )}
              {onCompact && (
                <Button variant="secondary" size="sm" loading={compacting} disabled={compacting} onClick={onCompact}>
                  {compactLabel}
                </Button>
              )}
            </div>
          )}
        </header>

        <div ref={box} role="group" aria-label="What fills the context" className="relative w-full" style={{ height }}>
          {ghosts.map(({ tile, to, go }) => (
            <div
              key={`g:${tile.data.id}`}
              aria-hidden="true"
              className={cn("pointer-events-none absolute overflow-hidden rounded-md px-2 py-1.5 transition-[translate,width,height,opacity] duration-(--su-dur-slow) ease-(--su-ease-inout)", TILE_STYLE[tile.data.style])}
              style={tileStyle(go && to ? to : tile, { opacity: go ? 0 : 1, backgroundImage: tile.data.style === "output" ? HATCH : undefined })}
            >
              <span className="block w-full truncate text-[12px] leading-4 font-medium">{tile.data.label}</span>
            </div>
          ))}
          {tiles.map((t) => {
            const d = t.data;
            const free = d.style === "free";
            const pct = limit ? d.tokens / limit : 0;
            // The tile's visible text first (label, then the count), then the segment and the rest.
            const aria = `${d.label}, ${fmt(d.tokens)} tokens${d.segLabel && !d.members ? `, ${d.segLabel}` : ""}, ${formatPct(pct)}${d.members ? `, ${d.members.join(", ")}` : d.detail ? `, ${d.detail}` : ""}`;
            const cls = cn(
              "absolute flex flex-col items-start overflow-hidden rounded-md px-2 py-1.5 text-left outline-none transition-[translate,width,height,opacity] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring",
              TILE_STYLE[d.style],
              !free && onOpen && "cursor-pointer",
              d.style === "summary" && "animate-[su-fade-in_var(--su-dur-slow)_ease-out_both]",
              compacting && d.style === "history" && "animate-pulse",
              hot && hot !== d.id && "opacity-45",
            );
            const style = tileStyle(t, { backgroundImage: d.style === "output" ? HATCH : undefined });
            const body = (
              <>
                <span className={cn("w-full truncate text-[12px] leading-4 font-medium", free && "text-muted-foreground")}>{d.label}</span>
                {/* Tiles are tinted grey, darker than the card, so the count reads one step above muted text. The space
                    (not laid out in the column) keeps label and count two words when read as text. */}
                {t.h >= 52 && " "}
                {t.h >= 52 && <span className="text-[11.5px] leading-4 text-foreground/70 tabular-nums">{fmt(d.tokens)}</span>}
              </>
            );
            const hover = { onMouseEnter: () => setHot(d.id), onMouseLeave: () => setHot(null), onFocus: () => setHot(d.id), onBlur: () => setHot(null) };
            if (free) return <div key={d.id} data-su-tile="" data-kind="free" tabIndex={-1} role="img" aria-label={aria} title={d.label} className={cls} style={style}>{body}</div>;
            if (onOpen)
              return (
                <button key={d.id} data-su-tile="" data-kind={d.style} type="button" aria-label={aria} title={d.label} className={cls} style={style} {...hover} onClick={() => onOpen({ segmentId: d.segmentId, partId: d.partId, label: d.label, tokens: d.tokens, detail: d.detail })}>
                  {body}
                </button>
              );
            return (
              <div key={d.id} data-su-tile="" data-kind={d.style} tabIndex={0} role="img" aria-label={aria} title={d.label} className={cls} style={style} {...hover}>
                {body}
              </div>
            );
          })}
        </div>

        <div className="min-h-[30px] pt-2.5 text-[12px]" aria-live="polite">
          {hotTile ? (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">{hotTile.data.label}</span>
              {hotTile.data.segLabel && !hotTile.data.members ? ` · ${hotTile.data.segLabel}` : ""} · {fmt(hotTile.data.tokens)}
              {limit ? ` · ${formatPct(hotTile.data.tokens / limit)}` : ""}
              {hotTile.data.detail ? ` · ${hotTile.data.detail}` : ""}
            </p>
          ) : (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
              {groups.map((g) => (
                <li key={g.label} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={cn("size-2.5 rounded-[3px]", SWATCH[g.style])} style={g.style === "output" ? { backgroundImage: HATCH, color: "var(--foreground)" } : undefined} />
                  {g.label}
                  <span className="tabular-nums text-foreground">{fmt(g.tokens)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

