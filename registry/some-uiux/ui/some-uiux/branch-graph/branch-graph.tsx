"use client";
/** @registry name="branch-graph" type="ui" title="Branch graph" description="A git commit graph for coding agents: coloured branch lanes, merge / rebase / squash preview, agent checkpoints with Restore." */

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { Avatar, initials } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { BotGlyph, SparkGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { cn } from "@/lib/some-uiux/utils";
import {
  ROW_H,
  buildEdges,
  buildGraph,
  buildRows,
  caption,
  graphWidth,
  isAgent,
  laneX,
  rowLabel,
  shaOf,
  summarize,
  timeAgo,
  type Commit,
  type CommitAuthor,
  type Graph,
  type Row,
  type Strategy,
} from "./branch-graph-model";

export type { Commit, CommitAuthor, CommitCi, Strategy } from "./branch-graph-model";

export interface BranchGraphProps {
  /** { id, message, branch, parents?, author, at, sha?, files?, additions?, deletions?, ci?, checkpoint?, agentId?, spanId? }, in any order. About 5 to 20 reads best. */
  commits: Commit[];
  /** The branch the pull request goes into. Default "main". */
  base?: string;
  /** The pull request's branch. Default: the first branch that is not `base`. */
  head?: string;
  /** Header, e.g. the PR title. A string title is also the squash commit's message. */
  title?: ReactNode;
  /** PR number, shown as #number. */
  number?: ReactNode;
  strategy?: Strategy;
  defaultStrategy?: Strategy;
  onStrategyChange?: (strategy: Strategy) => void;
  /** Show the Open / Merge / Rebase / Squash control. Default true. */
  strategies?: boolean;
  /** Author of the merge commit, and of the squash commit when the branch had several authors. Default { name: "You" }. */
  mergedBy?: CommitAuthor;
  /** Cycle the strategies while nobody interacts. Stops on the first click, key or focus, and pauses offscreen. */
  autoplay?: boolean;
  /** Scales the autoplay timing. Default 1. */
  speed?: number;
  paused?: boolean;
  /** Click or Enter on a commit. `agentId` links an agent's commit to its run. */
  onSelect?: (commit: Commit, agentId?: string) => void;
  /** Shows a Restore button on checkpoint commits. */
  onRestore?: (commit: Commit) => void;
  restoreLabel?: string;
  /** Clock for relative times. Default Date.now, read after mount: server HTML shows the day until then. */
  now?: () => number;
  className?: string;
}

const noSubscribe = () => () => {};
const STRATEGIES: Strategy[] = ["open", "merge", "rebase", "squash"];
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const DEFAULT_MERGER: CommitAuthor = { name: "You" };
const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
const ciDot = { passed: "bg-emerald-500", failed: "bg-red-500", running: "bg-amber-500" } as const;
const ciText = { passed: "Checks passed", failed: "Checks failed", running: "Checks running" } as const;

function DrawPath({ d, color, tail, delay, animate }: { d: string; color: string; tail?: boolean; delay: number; animate: boolean }) {
  const [on, setOn] = useState(!animate);
  useEffect(() => {
    if (!animate) return;
    let b = 0;
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setOn(true));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, [animate]);
  return (
    <path
      d={d}
      pathLength={1}
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeOpacity={tail ? 0.35 : 0.85}
      strokeDasharray={1}
      style={{ strokeDashoffset: on ? 0 : 1, transition: animate ? `stroke-dashoffset 260ms ${EASE} ${delay}ms` : undefined }}
    />
  );
}

function CommitAvatar({ author, hue, size = "xs" }: { author: CommitAuthor; hue: string; size?: "xs" | "sm" }) {
  const agent = isAgent(author);
  return (
    <span className="relative grid w-5 shrink-0 place-items-center">
      <Avatar
        label={author.name}
        src={author.avatar}
        decorative
        size={size}
        shape={agent ? "square" : "circle"}
        hue={hue}
        icon={agent ? (modelIcon(author.model) ?? <BotGlyph />) : undefined}
        initials={agent ? undefined : initials(author.name)}
      />
      {agent && (
        <span aria-hidden="true" className="absolute -right-1 -bottom-1 grid size-[11px] place-items-center rounded-full bg-card p-[2px] text-foreground/70 ring-1 ring-[color-mix(in_srgb,var(--foreground)_12%,transparent)] [&>svg]:size-full">
          <SparkGlyph />
        </span>
      )}
    </span>
  );
}

function Node({ row, color, entering }: { row: Row; color: string; entering: boolean }) {
  const ring = `inset 0 0 0 2px ${color}, 0 0 0 2px var(--card)`;
  const pop = entering ? "motion-safe:animate-[su-pop_var(--su-dur)_var(--su-ease-out)_both]" : "";
  if (row.commit.checkpoint) return <span className={cn("block size-[8px] rounded-[2px]", pop)} style={{ boxShadow: ring, background: color }} />;
  if (row.merge) return <span className={cn("block size-[10px] rounded-full bg-card", pop)} style={{ boxShadow: ring }} />;
  return <span className={cn("block size-[10px] rounded-full", pop)} style={{ boxShadow: ring, background: color }} />;
}

function Hover({ row, g, now, top, bottom }: { row: Row; g: Graph; now: number; top?: number; bottom?: number }) {
  const c = row.commit;
  const color = g.colors.get(c.branch) ?? "currentColor";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute right-2 z-20 w-[min(300px,calc(100%-1rem))] rounded-[12px] bg-popover p-3 text-popover-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent),0_12px_32px_-8px_rgb(0_0_0/0.25)] motion-safe:animate-[su-fade-in_var(--su-dur-fast)_var(--su-ease-out)_both]"
      style={{ top, bottom }}
    >
      <div className="flex flex-col gap-2 text-[12.5px]">
        <div className="font-medium leading-snug text-foreground">{c.message}</div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <CommitAvatar author={c.author} hue={color} />
          <span className="min-w-0 truncate text-foreground/85">{c.author.name}</span>
          <span>{isAgent(c.author) ? `agent${c.author.model ? ` · ${c.author.model}` : ""}` : "human"}</span>
          <span className="ml-auto shrink-0">{timeAgo(c.at, now)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
          <span className="font-mono text-[11.5px] text-foreground/75">{shaOf(c)}</span>
          <span className="inline-flex items-center gap-1">
            <span className="size-1.5 rounded-full" style={{ background: color }} />
            {c.branch}
          </span>
          {c.files !== undefined && <span>{plural(c.files, "file")}</span>}
          {(c.additions !== undefined || c.deletions !== undefined) && (
            <span className="font-mono text-[11.5px]">
              <span className="text-emerald-600 dark:text-emerald-400">+{c.additions ?? 0}</span> <span className="text-red-600 dark:text-red-400">−{c.deletions ?? 0}</span>
            </span>
          )}
          {c.ci && (
            <span className="inline-flex items-center gap-1.5">
              <span className={cn("size-1.5 rounded-full", ciDot[c.ci])} />
              {ciText[c.ci]}
            </span>
          )}
        </div>
        {row.note && <div className="text-muted-foreground">{row.note}</div>}
      </div>
    </div>
  );
}

/** A git commit graph: branches as coloured lanes, merges joining them, who made each commit, and how a PR lands as a merge, a rebase or a squash. */
export function BranchGraph({
  commits,
  base,
  head,
  title,
  number,
  strategy: strategyProp,
  defaultStrategy = "open",
  onStrategyChange,
  strategies = true,
  mergedBy = DEFAULT_MERGER,
  autoplay = false,
  speed = 1,
  paused = false,
  onSelect,
  onRestore,
  restoreLabel = "Restore",
  now: nowFn,
  className,
}: BranchGraphProps) {
  const descId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [own, setOwn] = useState<Strategy>(defaultStrategy);
  const strategy = strategyProp ?? own;
  const [interacted, setInteracted] = useState(false);
  const [visible, setVisible] = useState(true);
  const [active, setActive] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  // The server's clock is not the browser's, and a static page is older still: no clock until after hydration.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const clock = nowFn || hydrated ? (nowFn ?? Date.now)() : Infinity;
  const minute = Math.floor(clock / 60_000);

  const g = useMemo(() => buildGraph(commits, base, head), [commits, base, head]);
  const titleText = typeof title === "string" ? title : undefined;
  const views = useMemo(() => {
    const o = { now: clock, mergedBy, title: titleText };
    return Object.fromEntries(STRATEGIES.map((s) => [s, buildRows(g, s, o)])) as Record<Strategy, Row[]>;
    // `minute` refreshes the strategy commits' times.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g, mergedBy, titleText, minute]);
  const rows = views[strategy];
  const edges = useMemo(() => buildEdges(rows, g), [rows, g]);
  const union = useMemo(() => {
    const m = new Map<string, Row>();
    for (const s of STRATEGIES) for (const r of views[s]) if (!m.has(r.key)) m.set(r.key, r);
    return [...m.values()];
  }, [views]);
  const pos = useMemo(() => new Map(rows.map((r, i) => [r.key, i])), [rows]);
  const firstOf = useMemo(() => {
    const seen = new Set<string>();
    const out = new Set<string>();
    for (const r of rows) {
      if (!seen.has(r.commit.branch)) {
        seen.add(r.commit.branch);
        out.add(r.key);
      }
    }
    return out;
  }, [rows]);
  // What was there at first is drawn in place; a row or strategy that comes later pops in.
  const [initialKeys] = useState(() => new Set(union.map((r) => r.key)));
  const [firstRows] = useState(rows);
  const [changed, setChanged] = useState(false);
  if (!changed && rows !== firstRows) setChanged(true);
  // A hook, not a media query read during render: its first value matches the server's, so the paths hydrate.
  const reduced = useReducedMotion();

  const choose = useCallback(
    (s: Strategy) => {
      if (strategyProp === undefined) setOwn(s);
      onStrategyChange?.(s);
    },
    [strategyProp, onStrategyChange],
  );

  // Autoplay: cycle while nobody has touched it, it is on screen, and not paused.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!autoplay || interacted || paused || !visible || reduced || !strategies) return;
    const id = setTimeout(() => choose(STRATEGIES[(STRATEGIES.indexOf(strategy) + 1) % STRATEGIES.length]!), (strategy === "open" ? 2400 : 3000) / Math.max(0.1, speed));
    return () => clearTimeout(id);
  }, [autoplay, interacted, paused, visible, reduced, strategies, strategy, speed, choose]);

  // Said only once somebody uses the graph, so autoplay stays quiet.
  const text = caption(g, strategy);
  const announce = interacted ? text : "";

  const onKey = (e: KeyboardEvent<HTMLOListElement>) => {
    const keys = rows.map((r) => r.key);
    const cur = focusKey && keys.includes(focusKey) ? keys.indexOf(focusKey) : 0;
    let n = -1;
    if (e.key === "ArrowDown") n = Math.min(keys.length - 1, cur + 1);
    else if (e.key === "ArrowUp") n = Math.max(0, cur - 1);
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = keys.length - 1;
    if (n < 0) return;
    e.preventDefault();
    const k = keys[n]!;
    setFocusKey(k);
    listRef.current?.querySelector<HTMLButtonElement>(`[data-row="${CSS.escape(k)}"]`)?.focus();
  };

  const w = graphWidth(g);
  const height = rows.length * ROW_H;
  const delay = changed ? 224 : 80;
  const tabKey = focusKey && pos.has(focusKey) ? focusKey : rows[0]?.key;
  const headName = g.head;
  const activeRow = active ? rows.find((r) => r.key === active) : undefined;
  const activeIdx = activeRow ? pos.get(activeRow.key)! : 0;
  const popFlip = activeRow ? activeIdx * ROW_H + 4 + 112 > height : false;

  return (
    <>
      <section
        ref={rootRef}
        aria-label={`Branch graph${titleText ? `: ${titleText}` : ""}`}
        onPointerDownCapture={() => setInteracted(true)}
        onKeyDownCapture={() => setInteracted(true)}
        onFocusCapture={() => setInteracted(true)}
        className={cn(
          "@container w-full rounded-2xl bg-card text-card-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent),0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)] dark:bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))]",
          className,
        )}
      >
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3.5 pb-3">
          <div className="flex min-w-[14rem] flex-1 items-center gap-2">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground">
              <circle cx="4.5" cy="3.5" r="1.75" />
              <circle cx="4.5" cy="12.5" r="1.75" />
              <circle cx="11.5" cy="5.5" r="1.75" />
              <path d="M4.5 5.25v5.5M11.5 7.25c0 2.5-2 3-5.5 3.75" />
            </svg>
            {title != null && <span className="min-w-0 truncate text-[14px] font-medium text-foreground">{title}</span>}
            {number != null && <span className="shrink-0 text-[13px] text-muted-foreground">#{number}</span>}
            {headName && (
              <span className="hidden min-w-0 items-center gap-1 truncate text-[12px] text-muted-foreground @[560px]:inline-flex">
                {/* Lane colours as text are mixed toward the foreground (as the lane labels below are), for 4.5:1 in both themes. */}
                <span className="truncate" style={{ color: `color-mix(in srgb, ${g.colors.get(headName)} 62%, var(--foreground))` }}>
                  {headName}
                </span>
                <span aria-hidden="true">→</span>
                <span style={{ color: `color-mix(in srgb, ${g.colors.get(g.base)} 62%, var(--foreground))` }}>{g.base}</span>
              </span>
            )}
          </div>
          {strategies && (
            <SegmentedControl
              aria-label="How the pull request lands"
              size="sm"
              value={strategy}
              onValueChange={(v) => choose(v as Strategy)}
              options={[
                { value: "open", label: "Open" },
                { value: "merge", label: "Merge" },
                { value: "rebase", label: "Rebase" },
                { value: "squash", label: "Squash" },
              ]}
            />
          )}
        </header>
        <div className="relative mx-2 overflow-hidden rounded-[12px] bg-[color-mix(in_srgb,var(--foreground)_2.5%,transparent)] transition-[height] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none" style={{ height }}>
          <p id={descId} className="sr-only">
            {summarize(g, commits)}
          </p>
          <svg aria-hidden="true" width={w} height={height} className="pointer-events-none absolute top-0 left-0 overflow-visible">
            <g>
              {edges.map((e) => (
                <DrawPath key={`${e.d}|${e.color}|${strategy}`} d={e.d} color={e.color} tail={e.tail} delay={delay} animate={!reduced} />
              ))}
            </g>
          </svg>
          <ol ref={listRef} aria-label="Commits" aria-describedby={descId} onKeyDown={onKey} className="relative">
            {union.map((u) => {
              const i = pos.get(u.key);
              const shown = i !== undefined;
              const r = shown ? rows[i]! : u;
              const c = r.commit;
              const color = g.colors.get(c.branch) ?? "currentColor";
              const entering = !initialKeys.has(u.key);
              const nodeX = laneX(r.lane) - 5;
              return (
                <li
                  key={u.key}
                  aria-hidden={shown ? undefined : true}
                  inert={shown ? undefined : true}
                  className="absolute inset-x-0 top-0"
                  style={{
                    height: ROW_H,
                    transform: `translateY(${(i ?? 0) * ROW_H}px)`,
                    opacity: shown ? 1 : 0,
                    transition: reduced ? undefined : `transform 280ms ${EASE}, opacity 168ms ${EASE}`,
                  }}
                >
                  <div className={cn("group relative flex h-full items-center", entering && "motion-safe:animate-[su-fade-in_var(--su-dur-slow)_var(--su-ease-out)_both]")}>
                    <span aria-hidden="true" className="absolute top-1/2 left-0 z-10 grid size-[10px] place-items-center" style={{ transform: `translate(${nodeX}px, -50%)`, transition: reduced ? undefined : `transform 280ms ${EASE}` }}>
                      <Node row={r} color={color} entering={entering || (r.isNew === true && shown && changed)} />
                    </span>
                    <button
                      type="button"
                      data-row={u.key}
                      tabIndex={shown && u.key === tabKey ? 0 : -1}
                      aria-label={rowLabel(r, clock)}
                      onClick={() => onSelect?.(c, c.agentId)}
                      onFocus={() => {
                        setFocusKey(u.key);
                        setActive(u.key);
                      }}
                      onBlur={() => setActive((a) => (a === u.key ? null : a))}
                      onMouseEnter={() => setActive(u.key)}
                      onMouseLeave={() => setActive((a) => (a === u.key ? null : a))}
                      className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-[9px] pr-2 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      style={{ paddingLeft: w + 6 }}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        {firstOf.has(u.key) && (
                          <span
                            className="max-w-[6.5rem] min-w-[2.5rem] shrink truncate rounded-[6px] px-1.5 py-px text-[11.5px] font-medium shadow-[inset_0_0_0_1px_var(--lane-line)] @[560px]:max-w-[9.5rem]"
                            style={{ color: `color-mix(in srgb, ${color} 62%, var(--foreground))`, background: `color-mix(in srgb, ${color} 10%, transparent 90%)`, ["--lane-line" as string]: `color-mix(in srgb, ${color} 28%, transparent)` }}
                          >
                            {c.branch}
                          </span>
                        )}
                        <span className={cn("min-w-[3.5rem] flex-1 truncate text-[13.5px]", r.merge && !r.isNew ? "text-muted-foreground" : "text-foreground", r.isNew && !r.merge && "font-medium")}>{c.message}</span>
                        {r.isNew && <span className="shrink-0 rounded-[6px] bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] px-1.5 py-px text-[11px] font-medium text-muted-foreground">new</span>}
                      </span>
                      {c.ci && <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", ciDot[c.ci])} />}
                      <CommitAvatar author={c.author} hue={color} />
                      <span className="hidden w-[3.75rem] shrink-0 font-mono text-[12px] text-muted-foreground @[520px]:inline">{shaOf(c)}</span>
                      <span className="w-[3.75rem] shrink-0 text-right text-[12px] text-muted-foreground tabular-nums @[460px]:w-[4.5rem]">{timeAgo(c.at, clock)}</span>
                    </button>
                    {c.checkpoint && onRestore && shown && (
                      <Button
                        variant="secondary"
                        size="xs"
                        aria-label={`${restoreLabel} to ${shaOf(c)}: ${c.message}`}
                        onClick={() => onRestore(c)}
                        className="mr-1.5 shrink-0 opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
                      >
                        {restoreLabel}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {activeRow && <Hover row={activeRow} g={g} now={clock} top={popFlip ? undefined : activeIdx * ROW_H + ROW_H + 4} bottom={popFlip ? height - activeIdx * ROW_H + 4 : undefined} />}
        </div>
        <p aria-live="polite" className="px-4 pt-2.5 pb-3.5 text-[12.5px] leading-relaxed text-muted-foreground">
          {text}
        </p>
      </section>
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
    </>
  );
}

export default BranchGraph;
