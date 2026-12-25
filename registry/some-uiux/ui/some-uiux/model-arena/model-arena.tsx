"use client";
/** @registry name="model-arena" type="ui" title="Model arena" description="Two to four models answer one prompt side by side with latency, tokens and cost; blind votes, a reveal and a running leaderboard." */

import { useEffect, useMemo, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { TokenStream } from "@/components/ui/some-uiux/text-animation/token-stream";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import {
  endsAt,
  formatCost,
  formatLatency,
  leaderboard,
  letter,
  progressAt,
  wordCount,
  type ArenaEntry,
  type ArenaRound,
  type ArenaStatus,
  type ArenaVote,
} from "./model-arena-utils";

export { shuffle, leaderboard, progressAt, tokenize } from "./model-arena-utils";
export type { ArenaEntry, ArenaRound, ArenaStatus, ArenaVote, Standing } from "./model-arena-utils";

export interface ModelArenaProps {
  /** The prompt every model answers. */
  prompt: ReactNode;
  /** 2 to 4 answers. */
  entries: ArenaEntry[];
  /** Play each answer out on its own clock. false: you stream the text and stats. Default true. */
  simulate?: boolean;
  /** Hide model names until a vote. Default true. */
  blind?: boolean;
  defaultBlind?: boolean;
  onBlindChange?: (blind: boolean) => void;
  vote?: ArenaVote | null;
  onVote?: (vote: ArenaVote) => void;
  /** Shows "Run again". Shuffle the entries and pass the new round. */
  onRunAgain?: () => void;
  /** Rounds so far, for the leaderboard. */
  rounds?: ArenaRound[];
  /** Stop the simulated clock. */
  paused?: boolean;
  className?: string;
}

const HAIR = "[border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]";
/** Below this width of the arena (a container query, so the first frame is already right) the answers are tabs. */
const NARROW_PX = 640;

function Logo({ model, size }: { model: string; size: string }) {
  const icon = modelIcon(model);
  return (
    <span aria-hidden="true" className={cn("inline-grid flex-none place-items-center", size)}>
      {icon ?? <span className="grid size-full place-items-center rounded-md bg-foreground/[0.08] text-[10px] font-semibold">{model.slice(0, 1)}</span>}
    </span>
  );
}

interface View extends ArenaEntry {
  index: number;
  st: ArenaStatus;
  shownText: string;
  latency: number;
  tokenCount: number;
  cost: number;
}

function Column({ v, revealed, blind, picked, dimmed, simulate }: { v: View; revealed: boolean; blind: boolean; picked: boolean; dimmed: boolean; simulate: boolean }) {
  const name = revealed ? v.model : `Model ${letter(v.index)}`;
  const writing = v.st !== "done";
  const full = v.text;
  return (
    <section
      aria-label={name}
      className={cn(
        "flex min-w-0 flex-col rounded-xl border bg-background transition-[box-shadow,opacity] duration-(--su-dur) ease-(--su-ease-out)",
        HAIR,
        picked && "border-emerald-500 shadow-[0_0_0_1px_var(--color-emerald-500)] [border-color:var(--color-emerald-500)]",
        dimmed && "opacity-75",
      )}
    >
      <header className={cn("flex items-center gap-2 border-b px-3 py-2.5", HAIR)}>
        {revealed ? (
          <span key="named" className="flex min-w-0 items-center gap-2 transition-[opacity,filter,translate] duration-(--su-dur-slow) ease-[var(--su-ease-out,cubic-bezier(.22,1,.36,1))] starting:translate-y-1 starting:opacity-0 starting:blur-[3px]">
            <Logo model={v.model} size="size-5" />
            <span className="truncate text-[13.5px] font-medium">{v.model}</span>
          </span>
        ) : (
          <span className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="inline-grid size-5 flex-none place-items-center rounded-md bg-foreground/[0.08] text-[11px] font-semibold">
              {letter(v.index)}
            </span>
            <span className="truncate text-[13.5px] font-medium">{name}</span>
          </span>
        )}
        {picked ? (
          <span className="ml-auto rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11.5px] font-medium text-emerald-700 dark:text-emerald-300">Your pick</span>
        ) : (
          writing && (
            <span className="ml-auto flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
              <span aria-hidden="true" className={cn("size-1.5 animate-pulse rounded-full", v.st === "thinking" ? "bg-sky-500" : "bg-sky-400")} />
              {v.st === "thinking" ? "Thinking" : "Writing"}
            </span>
          )
        )}
      </header>
      <dl aria-label="Stats" className={cn("grid grid-cols-3 gap-2 border-b px-3 py-2 text-[11.5px]", HAIR)}>
        <div>
          <dt className="text-muted-foreground">Latency</dt>
          <dd className="font-medium tabular-nums">{formatLatency(v.latency)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Tokens</dt>
          <dd className="font-medium tabular-nums">{v.tokenCount}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Cost</dt>
          <dd className="font-medium tabular-nums">{formatCost(v.cost)}</dd>
        </div>
      </dl>
      <div className="grid flex-1 px-3 py-3 text-[13.5px] leading-relaxed text-foreground/90">
        <div className="col-start-1 row-start-1">
          {v.st === "thinking" && !v.shownText ? (
            <span className="text-muted-foreground">Waiting for the first token…</span>
          ) : (
            <TokenStream text={v.shownText} simulate={false} streaming={writing && !simulate ? true : writing} caret />
          )}
        </div>
        <span aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-pre-wrap select-none">
          {full}
        </span>
      </div>
      <footer className={cn("flex items-center justify-between gap-2 border-t px-3 py-2 text-[11.5px] text-muted-foreground", HAIR)}>
        <span className="tabular-nums">{wordCount(v.shownText)} words</span>
        <span>{revealed ? (v.usdPerMTok !== undefined ? `${v.usdPerMTok} per 1M tokens` : "") : blind ? "Name hidden until you vote" : ""}</span>
      </footer>
    </section>
  );
}

/** Two to four models answer one prompt side by side; vote blind, see who wrote what, and keep score across rounds. */
export function ModelArena(props: ModelArenaProps) {
  const sig = props.entries.map((e) => `${e.id}\u0001${e.model}\u0001${e.text}`).join("\u0002");
  // A new set of answers is a new round: the clock, the vote and the tab start over.
  return <Arena key={sig} {...props} />;
}

function Arena({ prompt, entries, simulate = true, blind: blindProp, defaultBlind = true, onBlindChange, vote: voteProp, onVote, onRunAgain, rounds = [], paused, className }: ModelArenaProps) {
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  // The layout switches in CSS; this only names the tabs for assistive tech and turns the swipe on.
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setNarrow(el.getBoundingClientRect().width < NARROW_PX);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [ownBlind, setOwnBlind] = useState(defaultBlind);
  const blind = blindProp ?? ownBlind;
  const [ownVote, setOwnVote] = useState<ArenaVote | null>(null);
  const vote = voteProp !== undefined ? voteProp : ownVote;
  const [tab, setTab] = useState(0);

  const list = entries.slice(0, 4);
  const total = useMemo(() => endsAt(list), [list]);
  const [t, setT] = useState(0);
  const live = simulate && !paused && inView && visible && !reduced && t < total;
  useEffect(() => {
    if (!live) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      setT((x) => Math.min(total, x + dt));
    }, 50);
    return () => clearInterval(id);
  }, [live, total]);

  const clock = reduced ? total : t;
  const views: View[] = list.map((e, index) => {
    if (simulate) {
      const p = progressAt(e, clock);
      return { ...e, index, st: p.status, shownText: p.text, latency: p.latencyMs, tokenCount: p.tokens, cost: p.costUsd };
    }
    const tokens = e.tokens ?? 0;
    return { ...e, index, st: e.status ?? "done", shownText: e.text, latency: e.latencyMs ?? 0, tokenCount: tokens, cost: e.costUsd ?? (tokens * (e.usdPerMTok ?? 0)) / 1e6 };
  });
  const allDone = views.every((v) => v.st === "done");
  const voted = vote !== null && vote !== undefined;
  const revealed = !blind || voted;
  const nameOf = (v: View) => (revealed ? v.model : `Model ${letter(v.index)}`);
  const two = list.length === 2;

  const setBlind = (b: boolean) => {
    if (blindProp === undefined) setOwnBlind(b);
    onBlindChange?.(b);
  };
  const cast = (v: ArenaVote) => {
    if (!allDone || voted) return;
    if (voteProp === undefined) setOwnVote(v);
    onVote?.(v);
  };

  const buttons: { label: string; vote: ArenaVote }[] = [
    ...views.map((v) => ({ label: `${letter(v.index)} is ${two ? "better" : "best"}`, vote: { kind: "best", id: v.id } as ArenaVote })),
    { label: "Tie", vote: { kind: "tie" } },
    { label: two ? "Both bad" : "All bad", vote: { kind: "bad" } },
  ];
  const same = (a: ArenaVote | null | undefined, b: ArenaVote) => !!a && a.kind === b.kind && (a.kind !== "best" || (b.kind === "best" && a.id === b.id));
  const best = vote?.kind === "best" ? (views.find((v) => v.id === vote.id) ?? views[0]) : undefined;
  const message = !allDone || !views.length
    ? "Vote when the answers are in."
    : !voted
      ? "Which answer is better?"
      : vote.kind === "best"
        ? best && `You picked ${nameOf(best)}.`
        : vote.kind === "tie"
          ? "You called it a tie."
          : two
            ? "You marked both as bad."
            : "You marked all as bad.";

  const standings = useMemo(() => leaderboard(rounds), [rounds]);
  const pickedId = vote && vote.kind === "best" ? vote.id : null;

  // Narrow: the columns are tabs you can swipe or move through with the arrow keys.
  const swipe = useRef<number | null>(null);
  const move = (d: number) => setTab((i) => Math.min(views.length - 1, Math.max(0, i + d)));
  const onTabKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") move(1);
    else if (e.key === "ArrowLeft") move(-1);
    else if (e.key === "Home") setTab(0);
    else if (e.key === "End") setTab(views.length - 1);
    else return;
    e.preventDefault();
    queueMicrotask(() => root.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus());
  };
  const onDown = (e: PointerEvent) => {
    if (!narrow) return;
    swipe.current = e.clientX;
  };
  const onUp = (e: PointerEvent) => {
    if (swipe.current === null) return;
    const dx = e.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1);
  };
  const shownTab = Math.min(tab, views.length - 1);

  return (
    <div ref={root} role="region" aria-label="Model arena" className={cn("@container flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 text-card-foreground sm:p-4", HAIR, className)}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[11.5px] font-medium text-muted-foreground">Prompt</div>
          <p className="mt-0.5 text-[14px] leading-snug">{prompt}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={blind}
            onClick={() => setBlind(!blind)}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 text-[12.5px] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_9%,transparent)] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", HAIR, blind ? "bg-foreground/[0.06]" : "text-muted-foreground", focusRing)}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8s-2.4 4.5-6.5 4.5S1.5 8 1.5 8z" />
              <circle cx="8" cy="8" r="1.8" />
              {blind && <path d="M2.5 13.5 13.5 2.5" />}
            </svg>
            Blind
          </button>
          {onRunAgain && (
            <Button variant="secondary" size="sm" onClick={onRunAgain}>
              Run again
            </Button>
          )}
        </div>
      </div>

      <div className="hidden @max-[639px]:block">
        <div role={narrow ? "tablist" : undefined} aria-label={narrow ? "Answers" : undefined} onKeyDown={onTabKey} className="grid auto-cols-fr grid-flow-col rounded-[10px] bg-muted p-0.5">
          {views.map((v, i) => (
            <button
              key={v.id}
              type="button"
              role={narrow ? "tab" : undefined}
              aria-selected={narrow ? i === shownTab : undefined}
              tabIndex={i === shownTab ? 0 : -1}
              onClick={() => setTab(i)}
              className={cn("inline-flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-[8px] px-2 text-[12.5px] font-medium transition-colors duration-(--su-dur-fast)", i === shownTab ? "bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_1px_3px_rgb(0_0_0/0.08)]" : "text-muted-foreground", focusRing)}
            >
              {revealed ? <Logo model={v.model} size="size-4" /> : <span aria-hidden="true">{letter(v.index)}</span>}
              <span className="truncate">{nameOf(v)}</span>
            </button>
          ))}
        </div>
      </div>
      <div
        role={narrow ? "tabpanel" : undefined}
        className="grid touch-pan-y gap-3 @max-[639px]:grid-cols-1!"
        style={{ gridTemplateColumns: `repeat(${views.length}, minmax(0, 1fr))` }}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        {views.map((v, i) => (
          <div key={v.id} className={cn("grid min-w-0", i !== shownTab && "@max-[639px]:hidden")}>
            <Column v={v} revealed={revealed} blind={blind} picked={pickedId === v.id} dimmed={!!pickedId && pickedId !== v.id} simulate={simulate} />
          </div>
        ))}
      </div>

      <div className={cn("flex flex-wrap items-center gap-2 rounded-xl border border-border px-3 py-2.5", HAIR)}>
        <span className="mr-1 text-[12.5px] text-muted-foreground" aria-live="polite">
          {message}
        </span>
        <div role="group" aria-label="Vote" className="ml-auto flex flex-wrap gap-1.5">
          {buttons.map((b) => {
            const on = same(vote, b.vote);
            return (
              <Button key={b.label} variant="ghost" size="sm" aria-pressed={on} disabled={!allDone || (voted && !on)} onClick={() => cast(b.vote)} className={cn("shadow-[0_0_0_1px_var(--border)]", on && "bg-foreground text-background shadow-none not-disabled:hover:bg-foreground not-disabled:hover:text-background")}>
                {b.label}
              </Button>
            );
          })}
        </div>
      </div>

      {standings.length > 0 && (
        <div className={cn("rounded-xl border", HAIR)}>
          <div className={cn("flex items-baseline justify-between border-b px-3 py-2", HAIR)}>
            <span className="text-[12.5px] font-medium">Leaderboard</span>
            <span className="text-[11.5px] text-muted-foreground">
              {rounds.length} {rounds.length === 1 ? "round" : "rounds"}
            </span>
          </div>
          <ol className="divide-y [&>li]:[border-color:color-mix(in_srgb,var(--foreground)_7%,transparent)]">
            {standings.map((s, i) => (
              <li key={s.model} className="flex items-center gap-2.5 px-3 py-2 text-[12.5px]">
                <span className="w-4 text-right text-muted-foreground tabular-nums">{i + 1}</span>
                <Logo model={s.model} size="size-4" />
                <span className="min-w-0 flex-1 truncate">{s.model}</span>
                <span className="hidden w-28 sm:block" aria-hidden="true">
                  <span className="block h-1.5 overflow-hidden rounded-full bg-foreground/[0.07]">
                    <span className="block h-full w-full origin-left rounded-full bg-emerald-500 transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" style={{ transform: `scaleX(${s.score})` }} />
                  </span>
                </span>
                <span className="hidden w-24 text-right text-muted-foreground tabular-nums sm:block">
                  {s.wins}W {s.ties}T {s.losses}L
                </span>
                <span className="w-10 text-right font-medium tabular-nums">{Math.round(s.score * 100)}%</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default ModelArena;
