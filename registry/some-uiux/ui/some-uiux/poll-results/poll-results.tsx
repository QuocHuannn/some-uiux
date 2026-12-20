"use client";
/** @registry name="poll-results" type="ui" title="Poll Results" description="A one-question poll that turns into its results in place: pressing an option counts the vote, every bar fills to its share from the left while the percentages count up, and the leader's check lands last. Shares are rounded to add up to 100, ties are named as ties, live counts glide, a vote can be changed, and a closed poll shows only its results." */
/* Adapted from ddoemonn/interior (MIT, © 2026 ozzy) components/interior/poll-results.tsx @c4ff60a. */

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MOTION, MotionStyle, Odometer, TickNumber } from "@/lib/some-uiux/motion";

export interface PollOption {
  id: string;
  label: string;
  /** Votes so far, not counting a vote this component is about to add: pass the new count once your store has it. */
  votes: number;
}

export interface PollResultsProps {
  /** The question, shown above the options and naming the group. */
  question: string;
  options: PollOption[];
  /** The id the reader voted for (controlled); null before they vote. */
  value?: string | null;
  defaultValue?: string | null;
  /** A vote (`id`), a changed vote (`id` and `previous`) or a taken-back vote (`id` null). Update your counts here. */
  onVote?: (id: string | null, previous: string | null) => void;
  /** Show a Change vote button after voting. Default false. */
  changeable?: boolean;
  /** The poll is over: results only, no voting. */
  closed?: boolean;
  /** Read the outcome out once the bars land. Default true. */
  announce?: boolean;
  /** "votes" after the total. Default "vote" / "votes". */
  noun?: (count: number) => string;
  className?: string;
}

/**
 * Whole percentages by largest remainder: each share rounded down, the leftover points to the largest remainders, so
 * they add up to 100. Equal counts always get equal shares: when the leftover cannot cover every option in a tie, the
 * tie stays rounded down and the sum falls short (three-way 1 · 1 · 1 reads 33 · 33 · 33, never 34 · 33 · 33).
 */
export function pollShares(votes: number[]): number[] {
  const clean = votes.map((v) => Math.max(0, v));
  const total = clean.reduce((s, v) => s + v, 0);
  if (total === 0) return clean.map(() => 0);
  const out = clean.map((v) => Math.floor((v * 100) / total));
  let left = 100 - out.reduce((s, v) => s + v, 0);
  // Options with the same count share a remainder: they gain a point together or not at all.
  const groups = new Map<number, number[]>();
  clean.forEach((v, i) => groups.set(v, [...(groups.get(v) ?? []), i]));
  const order = [...groups].map(([v, idx]) => ({ idx, rest: (v * 100) % total })).sort((a, b) => b.rest - a.rest || a.idx[0]! - b.idx[0]!);
  for (const { idx, rest } of order) {
    // Stop at the first group the leftover cannot cover, so a smaller count never rounds up past a bigger one.
    if (left <= 0 || rest === 0 || idx.length > left) break;
    for (const i of idx) out[i]! += 1;
    left -= idx.length;
  }
  return out;
}

const defaultNoun = (n: number) => (n === 1 ? "vote" : "votes");
const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);
const listFormat = new Intl.ListFormat("en-US", { type: "conjunction" });

/**
 * The options are buttons until a vote lands, then each becomes its own result bar where it stood, so the reader's
 * eye and focus stay on the option they picked. The bars move with transforms only.
 */
export function PollResults({ question, options, value, defaultValue = null, onVote, changeable = false, closed = false, announce = true, noun = defaultNoun, className }: PollResultsProps) {
  const [own, setOwn] = useState<string | null>(defaultValue);
  const chosen = value !== undefined ? value : own;
  const revealed = closed || chosen !== null;
  const id = useId();
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  const votes = options.map((o) => Math.max(0, o.votes));
  const total = votes.reduce((s, v) => s + v, 0);
  const shares = pollShares(votes);
  const top = Math.max(0, ...votes);
  const leaders = total > 0 ? options.filter((o) => o.votes === top) : [];

  // Bars start empty on reveal and fill on the next frame, so the fill is seen; later count changes glide from there.
  const [filled, setFilled] = useState(revealed);
  const [landed, setLanded] = useState(revealed);
  if (!revealed && (filled || landed)) {
    setFilled(false);
    setLanded(false);
  }
  useEffect(() => {
    if (!revealed || filled) return;
    const raf = requestAnimationFrame(() => setFilled(true));
    return () => cancelAnimationFrame(raf);
  }, [revealed, filled]);
  const [spoken, setSpoken] = useState("");
  const outcome =
    total === 0
      ? "No votes yet."
      : leaders.length > 1
        ? `${listFormat.format(leaders.map((l) => l.label))} are tied at ${shares[options.indexOf(leaders[0]!)]} percent each, of ${fmt(total)} ${noun(total)}.`
        : `${leaders[0]!.label} leads with ${shares[options.indexOf(leaders[0]!)]} percent of ${fmt(total)} ${noun(total)}.`;
  const say = useRef({ outcome, announce });
  useLayoutEffect(() => {
    say.current = { outcome, announce };
  });
  useEffect(() => {
    if (!filled || landed) return;
    const t = setTimeout(() => {
      setLanded(true);
      // Spoken once per vote, when the bars land; later live counts would talk over the reader.
      if (say.current.announce && !closed) setSpoken(say.current.outcome);
    }, MOTION.travel);
    return () => clearTimeout(t);
  }, [filled, landed, closed]);
  if (!revealed && spoken) setSpoken("");

  const vote = (pick: string) => {
    if (revealed) return;
    if (value === undefined) setOwn(pick);
    onVote?.(pick, null);
  };

  const change = () => {
    const previous = chosen;
    if (value === undefined) setOwn(null);
    onVote?.(null, previous);
    // The button goes away under focus: the option they had picked takes it, ready for a new pick.
    if (previous) requestAnimationFrame(() => buttons.current.get(previous)?.focus());
  };

  return (
    <div role="group" aria-labelledby={`${id}-q`} className={cn("w-full min-w-0", className)}>
      <MotionStyle />
      <p id={`${id}-q`} className="mb-3 text-[14px] font-medium leading-snug">
        {question}
      </p>
      <div className="grid gap-1.5">
        {options.map((o, i) => {
          const share = shares[i]!;
          const mine = o.id === chosen;
          const leader = revealed && leaders.includes(o);
          const name = revealed ? `${o.label}, ${share} percent, ${fmt(o.votes)} ${noun(o.votes)}${mine ? ", your vote" : ""}${leader ? (leaders.length > 1 ? ", tied for first" : ", leading") : ""}` : o.label;
          return (
            <button
              key={o.id}
              ref={(el) => {
                if (el) buttons.current.set(o.id, el);
                else buttons.current.delete(o.id);
              }}
              type="button"
              aria-label={name}
              aria-disabled={revealed || undefined}
              aria-pressed={revealed && !closed ? mine : undefined}
              onClick={() => vote(o.id)}
              className={cn(
                "group relative isolate flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-[10px] border px-3 py-2 text-left text-[13px] transition-[background-color,border-color,transform] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                focusRing,
                revealed ? "cursor-default border-transparent bg-muted/60" : "border-border bg-card hover:border-foreground/20 hover:bg-muted/50 active:scale-[0.99]",
              )}
            >
              {/* The fill: a full-width bar slid left until only its share shows. Transform only, so it never reflows the row. */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
                <span
                  className={cn("absolute inset-y-0 left-0 w-full rounded-r-[6px] transition-transform duration-(--su-dur-travel) ease-(--su-ease-out) motion-reduce:transition-none", mine ? "bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_22%,transparent)]" : "bg-foreground/[0.08] dark:bg-foreground/[0.12]")}
                  style={{ transform: `translateX(${revealed && filled ? share - 100 : -100}%)`, transitionDelay: revealed && filled && !landed ? `${i * 40}ms` : undefined }}
                />
              </span>
              <span className={cn("min-w-0 flex-1 [overflow-wrap:anywhere]", leader && landed ? "font-medium text-foreground" : revealed ? "text-foreground/85" : "text-foreground")}>{o.label}</span>
              {mine && revealed && !closed && (
                <span aria-hidden="true" className="flex-none rounded-full bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_14%,transparent)] px-1.5 py-px text-[10.5px] font-medium text-[var(--su-accent,var(--primary))]">
                  You
                </span>
              )}
              <span aria-hidden="true" className="grid size-4 flex-none place-items-center">
                {leader && landed && (
                  <svg data-su-m="confirm" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                    <path d="m3.5 8.5 3 3 6-7" />
                  </svg>
                )}
              </span>
              <span aria-hidden="true" className={cn("w-10 flex-none text-right text-[12px] tabular-nums text-muted-foreground transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", revealed ? "opacity-100" : "opacity-0")}>
                <TickNumber value={revealed && filled ? share : 0} ms={MOTION.travel} />%
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-2.5 flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
        <p className={cn("tabular-nums transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", revealed ? "opacity-100" : "opacity-0")} aria-hidden={!revealed || undefined}>
          {closed && "Final · "}
          <Odometer value={total} format={fmt} /> {noun(total)}
        </p>
        {changeable && revealed && !closed && (
          <button type="button" onClick={change} className={cn("-mx-1.5 rounded-md px-1.5 py-1 text-[12px] font-medium text-foreground/80 underline-offset-2 hover:text-foreground hover:underline", focusRing)}>
            Change vote
          </button>
        )}
      </div>
      {closed && <p className="sr-only">{`Poll closed. ${outcome}`}</p>}
      <span role="status" aria-live="polite" className="sr-only">
        {spoken}
      </span>
    </div>
  );
}

export default PollResults;
