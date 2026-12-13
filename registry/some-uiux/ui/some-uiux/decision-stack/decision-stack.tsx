"use client";
/** @registry name="decision-stack" type="ui" title="Decision stack" description="The calls only a person can make for an agent team, one card at a time, with the proof and keyboard answers (Y, N, S)." */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { cn } from "@/lib/some-uiux/utils";

export type DecisionChoice = "yes" | "no" | "later";
/** What onDecide gets: yes, no or later, or a picked option or a typed instruction on a decision with options. */
export type DecisionPick = DecisionChoice | { option: string } | { other: string };

/** A consequence of an option: a line, or a flagged one with a note that opens on hover and focus. */
export type DecisionEffect = string | { text: ReactNode; note: string };

/** One answer of a decision with options, drawn as a branch. */
export interface DecisionOption {
  id: string;
  label: ReactNode;
  /** What this answer does, one line each. */
  effects?: DecisionEffect[];
  /** The agent's pick: true, or its reason (shown under the label). */
  recommended?: boolean | string;
}
export type DecisionTagTone = "neutral" | "info" | "warning" | "success" | "danger";

export interface DecisionAgent {
  name: string;
  /** Colour of the agent's face, any CSS colour. */
  hue: string;
  /** Who asks. An agent is drawn as its bot face; a person as an avatar. Default "agent". */
  kind?: "agent" | "human";
  /** A person's photo. */
  src?: string;
  /** A person's initials. Default from the name. */
  initials?: string;
}

export interface Decision {
  id: string;
  /** Whose card it is: its face is in the header. */
  agent: DecisionAgent;
  title: string;
  /** Label of the yes answer, in the agent's own words ("Keep me"). */
  yes: string;
  /** Label of the no answer ("Retire me"). */
  no: string;
  /** A small chip beside the counter ("New bot", "Install"). */
  tag?: { label: string; tone?: DecisionTagTone };
  /** Who asks and why: the agent and a note ("built this bot 6 days ago"). */
  from?: { agent: DecisionAgent; note: string };
  message?: ReactNode;
  /** The evidence: DecisionFigure, DecisionChecklist, or any node. */
  proof?: ReactNode;
  /** Label of the Later button. Default "Later". */
  later?: string;
  /** Makes the title a link. */
  href?: string;
  /** Two to four answers drawn as branches; yes and no are not used then. */
  options?: DecisionOption[];
  /** A last branch for a typed instruction. */
  other?: boolean | { label?: string; placeholder?: string };
  /** A risk tag in the card's header. */
  risk?: "high" | "medium";
  /** Your save is on its way: the card stays, its answers are disabled and the pressed one spins. */
  pending?: boolean;
}

export interface DecisionStackProps {
  /** The queue, first on top. */
  decisions: Decision[];
  /**
   * A click or a key on the top card. Update `decisions` with applyDecision(queue, id, choice). On a decision with options,
   * return the agent's short reply (or a promise of it) to hold the card with the reply under the picked branch until Next.
   */
  onDecide?: (decision: Decision, choice: DecisionPick) => void | string | Promise<string | void>;
  /** How many decisions the session started with, so the counter reads 2 of 4 while the queue shrinks. Default decisions.length. */
  total?: number;
  /** The heading over the stack. `false` hides the header row with the key legend. Default "Waiting on you". */
  title?: ReactNode | false;
  /** The Y, N, S legend in the header (from 28rem wide; narrower it says how many are left). Default true. */
  legend?: boolean;
  /** Hides Later and the S key, for decisions that cannot wait. */
  noLater?: boolean;
  /** Shown when the queue is empty. */
  empty?: ReactNode;
  /** The stack's accessible name. Default "Decisions". */
  label?: string;
  className?: string;
}

/** The next queue after a choice: yes and no remove the decision, later moves it to the back. */
export function applyDecision(queue: Decision[], id: string, choice: DecisionPick): Decision[] {
  const d = queue.find((x) => x.id === id);
  if (!d) return queue;
  const rest = queue.filter((x) => x.id !== id);
  return choice === "later" ? [...rest, d] : rest;
}

/* ── Bot face ── */

function BotFace({ hue, size }: { hue: string; size: number }) {
  const big = size * 1.7006;
  const mix = (pct: number, base: string) => `color-mix(in srgb, ${hue} ${pct}%, ${base} ${100 - pct}%)`;
  return (
    <span aria-hidden="true" className="relative inline-block flex-none" style={{ width: size, height: size }}>
      <span className="absolute" style={{ width: big, height: big, left: -(big - size) / 2, top: -(big - size) / 2 }}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span
            aria-hidden="true"
            className="absolute top-[22.6%] left-[20.6%] h-[54.8%] w-[58.8%] rounded-[50%] dark:hidden"
            style={{ background: `radial-gradient(circle at 36% 30%, #fff, ${mix(10, "rgb(241,241,246)")} 45%, ${mix(26, "rgb(207,208,220)")})`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${hue} 22%, transparent)` }}
          />
          <span
            aria-hidden="true"
            className="absolute top-[22.6%] left-[20.6%] hidden h-[54.8%] w-[58.8%] rounded-[50%] dark:block"
            style={{ background: `radial-gradient(circle at 36% 30%, ${mix(34, "rgb(43,44,60)")}, ${mix(26, "rgb(19,19,28)")} 72%)`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${hue} 40%, transparent)` }}
          >
          </span>
          <span className="absolute top-[38.8%] left-[31.8%] h-[17%] w-[36.4%] rounded-[38%] bg-[#0c0e17] shadow-[inset_0_1px_0_rgb(255_255_255/0.18)]">
            {[28.5, 60.5].map((l) => (
              <span key={l} className="absolute top-[24%] h-[52%] w-[11%] rounded-full" style={{ left: `${l}%`, background: `color-mix(in srgb, ${hue} 18%, #fff 82%)` }} />
            ))}
          </span>
        </span>
      </span>
    </span>
  );
}

/* ── Proofs ── */

const TAG: Record<DecisionTagTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  warning: "bg-amber-500/14 text-amber-800 dark:text-amber-300",
  success: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  danger: "bg-red-500/12 text-red-700 dark:text-red-300",
};
const DOT: Record<DecisionTagTone, string> = { neutral: "bg-muted-foreground/50", info: "bg-sky-500", warning: "bg-amber-500", success: "bg-emerald-500", danger: "bg-red-500" };

function TagChip({ tag, className }: { tag: NonNullable<Decision["tag"]>; className?: string }) {
  return <span className={cn("items-center rounded-[5px] h-5 px-1.5 text-[11px] font-medium whitespace-nowrap tabular-nums", TAG[tag.tone ?? "neutral"], className)}>{tag.label}</span>;
}

export interface DecisionFigureProps {
  label: string;
  value: string;
  /** A second number beside the value. */
  aside?: string;
  /** A dot and a line under the value. */
  note?: { text: string; tone?: DecisionTagTone };
  /** A small chart to the right (DecisionBars, DecisionLine, or your own). */
  chart?: ReactNode;
}

/** For a proof: a label, a big value with an optional second number, a note, and a chart. */
export function DecisionFigure({ label, value, aside, note, chart }: DecisionFigureProps) {
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] text-muted-foreground">{label}</p>
        <p className="mt-0.5 flex items-baseline gap-2">
          <span className="text-[22px] font-semibold leading-tight tracking-[-0.015em] tabular-nums">{value}</span>
          {aside && <span className="text-[13px] tabular-nums text-muted-foreground">{aside}</span>}
        </p>
        {note && (
          <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <span aria-hidden="true" className={cn("size-1.5 flex-none rounded-full", DOT[note.tone ?? "neutral"])} />
            {note.text}
          </p>
        )}
      </div>
      {chart}
    </>
  );
}

/** Bars for DecisionFigure: the last one is the strong one. */
export function DecisionBars({ values, label, caption }: { values: number[]; label: string; caption?: string }) {
  const max = Math.max(...values, 1);
  return (
    <figure className="flex flex-none flex-col items-stretch gap-1.5 @[34rem]:w-40">
      <div role="img" aria-label={label} className="flex h-11 items-end gap-1">
        {values.map((v, i) => (
          <span key={i} className={cn("flex-1 rounded-[3px]", i === values.length - 1 ? "bg-foreground" : "bg-muted-foreground/25")} style={{ height: `${(v / max) * 100}%` }} />
        ))}
      </div>
      {caption && <figcaption className="text-right text-[11px] text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}

/** A line with a dashed cap for DecisionFigure; points at or over the cap are marked. */
export function DecisionLine({ values, cap, label, caption }: { values: number[]; cap: number; label: string; caption?: string }) {
  const W = 170;
  const H = 44;
  const max = Math.max(cap, ...values);
  const pad = 3;
  const y = (v: number) => 11.2 + (1 - v / max) * 28.8;
  const x = (i: number) => pad + (i * (W - pad * 2)) / Math.max(1, values.length - 1);
  const capY = y(cap);
  return (
    <figure className="flex flex-none flex-col items-stretch gap-1.5 @[34rem]:w-[170px]">
      <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} className="h-11 w-full overflow-visible" preserveAspectRatio="none">
        <line x1={0} x2={W} y1={capY} y2={capY} className="stroke-amber-500" strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" className="stroke-foreground" strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {values.map((v, i) => v >= cap && <circle key={i} cx={x(i)} cy={y(v)} r={2.5} className="fill-amber-500" />)}
      </svg>
      {caption && (
        <figcaption className="flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
          <span aria-hidden="true" className="h-px w-2.5 border-t border-dashed border-amber-500" />
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export interface DecisionChecklistProps {
  /** Heading of the list, e.g. the thing being allowed. */
  title?: ReactNode;
  /** Muted text beside the heading. */
  aside?: ReactNode;
  /** `allowed` lines get a check, the others a dash. Both say so in text for screen readers. */
  items: { text: string; allowed?: boolean }[];
}

/** For a proof: lines that are allowed (check) or not (dash), with an optional heading. */
export function DecisionChecklist({ title, aside, items }: DecisionChecklistProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      {(title || aside) && (
        <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
          {title && <span className="font-semibold">{title}</span>}
          {aside && <span className="text-[12px] text-muted-foreground">{aside}</span>}
        </p>
      )}
      <ul className="flex flex-col gap-1.5">
        {items.map((it, i) => (
          <li key={i} className={cn("flex items-center gap-2 text-[13px]", !it.allowed && "text-muted-foreground")}>
            <span
              aria-hidden="true"
              className={cn("grid size-4 flex-none place-items-center rounded-full", it.allowed ? "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/14 dark:text-emerald-300" : "text-muted-foreground/70 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_18%,transparent)]")}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-2.5">
                <path d={it.allowed ? "M3.5 8.5l3 3 6-7" : "M4.5 8h7"} />
              </svg>
            </span>
            <span className="sr-only">{it.allowed ? "Allowed:" : "Not allowed:"}</span>
            {it.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── The stack ── */

const ClockIcon = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3l2 1.3" />
  </svg>
);

const TOUCH = "pointer-coarse:h-11 pointer-coarse:px-4";

/** The face of whoever asks: an agent's bot face, or a person's avatar (photo or initials). */
function Face({ agent, size }: { agent: DecisionAgent; size: number }) {
  if (agent.kind !== "human") return <BotFace hue={agent.hue} size={size} />;
  const initials = agent.initials ?? agent.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="relative grid flex-none place-items-center overflow-hidden rounded-full font-medium"
      style={{ width: size, height: size, fontSize: size * 0.42, background: `color-mix(in srgb, ${agent.hue} 16%, var(--card))`, color: `color-mix(in srgb, ${agent.hue} 40%, var(--foreground))` }}
    >
      {initials}
      {agent.src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={agent.src} alt="" className="absolute inset-0 size-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
      )}
    </span>
  );
}

const RISK = { high: "bg-red-500/10 text-red-700 dark:text-red-300", medium: "bg-amber-500/12 text-amber-800 dark:text-amber-300" };
const RISK_DOT = { high: "bg-red-500", medium: "bg-amber-500" };

const FlagGlyph = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <path d="M4 14V2.5M4 3h7.5l-1.8 2.75L11.5 8.5H4" />
  </svg>
);

/** A flagged effect: its mark is focusable and shows the note. */
function Flagged({ text, note }: { text: ReactNode; note: string }) {
  const id = useId();
  return (
    <span className="group/flag relative inline-flex items-center gap-1.5">
      <span
        tabIndex={0}
        aria-describedby={id}
        className="grid size-4 flex-none place-items-center rounded-[4px] bg-red-500/12 text-red-600 outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-red-400"
      >
        {FlagGlyph}
      </span>
      <span className="text-foreground">{text}</span>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-0 z-20 mb-1.5 w-64 rounded-lg bg-foreground px-2.5 py-1.5 text-[12px] leading-snug text-background opacity-0 shadow-lg transition-opacity duration-(--su-dur-fast) group-hover/flag:opacity-100 group-has-[:focus-visible]/flag:opacity-100"
      >
        <span className="sr-only">Flagged: </span>
        {note}
      </span>
    </span>
  );
}

const effectText = (e: DecisionEffect) => (typeof e === "string" ? e : `${typeof e.text === "string" ? e.text : ""}. Flagged: ${e.note}`);

interface Held {
  option?: string;
  other?: string;
  reply?: string;
}

function Card({
  d,
  pos,
  total,
  noLater,
  onChoose,
  ghost,
  pressed,
  held,
  otherOpen,
  setOtherOpen,
  onNext,
}: {
  d: Decision;
  pos: number;
  total: number;
  noLater?: boolean;
  onChoose: (c: DecisionPick) => void;
  ghost?: boolean;
  pressed?: DecisionPick | null;
  held?: Held | null;
  otherOpen?: boolean;
  setOtherOpen?: (open: boolean) => void;
  onNext?: () => void;
}) {
  const id = useId();
  const from = d.from;
  const opts = d.options && d.options.length >= 2 ? d.options.slice(0, 4) : null;
  const busy = !!d.pending;
  const isPressed = (c: DecisionPick) => busy && pressed != null && JSON.stringify(pressed) === JSON.stringify(c);
  const tab = ghost ? -1 : undefined;
  const title = d.href ? (
    <a href={d.href} className="rounded-sm underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
      {d.title}
    </a>
  ) : (
    d.title
  );
  const later = !noLater && (
    <Button
      variant="ghost"
      icon={ClockIcon}
      iconRight={<Kbd size="sm">S</Kbd>}
      aria-keyshortcuts="S"
      aria-disabled={busy || undefined}
      loading={isPressed("later")}
      tabIndex={tab}
      className={cn("justify-start gap-1.5 px-2", TOUCH)}
      onClick={() => !busy && onChoose("later")}
    >
      {d.later ?? "Later"}
    </Button>
  );
  const head = (
    <header className="flex items-center gap-2.5 border-b px-4 py-3">
      <Face agent={d.agent} size={26} />
      <h4 id={id} className="min-w-0 flex-1 truncate text-[14px] font-semibold">
        {opts ? d.agent.name : title}
      </h4>
      {d.risk && (
        <span className={cn("inline-flex h-5 flex-none items-center gap-1.5 rounded-[5px] px-1.5 text-[11px] font-medium", RISK[d.risk])}>
          <span aria-hidden="true" className={cn("size-1.5 rounded-full", RISK_DOT[d.risk])} />
          {d.risk === "high" ? "High risk" : "Medium risk"}
        </span>
      )}
      {d.tag && <TagChip tag={d.tag} className="hidden flex-none @[26rem]:inline-flex" />}
      <span className="flex-none font-mono text-[12px] tabular-nums text-muted-foreground" aria-label={`${pos} of ${total}`}>
        {pos}/{total}
      </span>
    </header>
  );
  const body = (
    <>
      {d.tag && <TagChip tag={d.tag} className="inline-flex self-start @[26rem]:hidden" />}
      {from && (
        <p className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
          <Face agent={from.agent} size={18} />
          <span className="font-medium">{from.agent.name}</span>
          <span className="truncate text-muted-foreground">· {from.note}</span>
        </p>
      )}
      {opts && <h5 className="text-[17px] leading-snug font-semibold tracking-tight">{title}</h5>}
      {d.message != null && <div className="text-[14px] leading-[21px]">{d.message}</div>}
      {d.proof != null && <div className={cn("flex flex-col gap-3 rounded-xl bg-muted/60 p-3.5 dark:bg-muted/45", !opts && "@[34rem]:flex-row @[34rem]:items-center @[34rem]:gap-4")}>{d.proof}</div>}
    </>
  );

  if (!opts)
    return (
      <article aria-labelledby={id} aria-busy={busy || undefined} className="overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-[0_6px_16px_-8px_rgb(0_0_0/0.12)] dark:shadow-[0_6px_16px_-8px_rgb(0_0_0/0.6)]">
        {head}
        <div className="flex flex-col gap-3 px-4 pt-3.5 pb-4">{body}</div>
        <footer className="grid grid-cols-2 gap-2 px-3 pb-3 @[26rem]:flex @[26rem]:items-center">
          {later && <span className="order-last col-span-2 @[26rem]:order-none">{later}</span>}
          <span aria-hidden="true" className="hidden flex-1 @[26rem]:block" />
          <Button variant="secondary" iconRight={<Kbd size="sm">N</Kbd>} aria-keyshortcuts="N" aria-disabled={busy || undefined} loading={isPressed("no")} tabIndex={tab} className={cn("min-w-0", TOUCH)} onClick={() => !busy && onChoose("no")}>
            {d.no}
          </Button>
          <Button iconRight={<Kbd size="sm" tone="inverse">Y</Kbd>} aria-keyshortcuts="Y" aria-disabled={busy || undefined} loading={isPressed("yes")} tabIndex={tab} className={cn("min-w-0", TOUCH)} onClick={() => !busy && onChoose("yes")}>
            {d.yes}
          </Button>
        </footer>
      </article>
    );

  const otherN = opts.length + 1;
  const otherCfg = typeof d.other === "object" ? d.other : {};
  const pickedId = held?.option;
  return (
    <article aria-labelledby={id} aria-busy={busy || undefined} className="overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-[0_6px_16px_-8px_rgb(0_0_0/0.12)] dark:shadow-[0_6px_16px_-8px_rgb(0_0_0/0.6)]">
      {head}
      <div className="grid gap-4 px-4 pt-4 pb-3 @[38rem]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="flex min-w-0 flex-col gap-3">{body}</div>
        {/* The answers as a tree: a trunk from the question, one branch per answer. */}
        <ul role="list" aria-label="Answers" className="relative flex min-w-0 flex-col gap-2 pl-6">
          <span aria-hidden="true" className="absolute top-5 bottom-5 left-2 w-px bg-border" />
          <span aria-hidden="true" className="absolute top-5 -left-4 hidden h-px w-6 bg-border @[38rem]:block" />
          {opts.map((o, i) => {
            const n = i + 1;
            const picked = pickedId === o.id;
            const dim = !!held && !picked;
            const descId = `${id}-o${n}`;
            return (
              <li key={o.id} className="relative">
                <span aria-hidden="true" className="absolute top-5 -left-4 h-px w-4 bg-border" />
                <button
                  type="button"
                  aria-keyshortcuts={String(n)}
                  aria-describedby={descId}
                  aria-disabled={busy || !!held || undefined}
                  aria-pressed={picked || undefined}
                  tabIndex={tab}
                  onClick={() => !busy && !held && onChoose({ option: o.id })}
                  className={cn(
                    "flex w-full flex-col gap-1 rounded-xl border bg-card px-3 py-2.5 text-left transition-[border-color,background-color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring",
                    o.recommended && "border-foreground/30",
                    picked && "border-foreground/60 bg-muted/50",
                    dim && "opacity-45",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Kbd size="sm" aria-hidden="true">
                      {n}
                    </Kbd>
                    <span className="min-w-0 flex-1 text-[14px] font-semibold">{o.label}</span>
                    {isPressed({ option: o.id }) && <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
                    {o.recommended && (
                      <span className="inline-flex h-6 flex-none items-center gap-1.5 rounded-full border px-2 text-[12px] font-medium">
                        <Face agent={d.agent} size={14} />
                        Recommended
                      </span>
                    )}
                  </span>
                  <span id={descId} className="flex flex-col gap-1 pl-7 text-[13px] text-muted-foreground">
                    {typeof o.recommended === "string" && <span className="leading-snug">{o.recommended}</span>}
                    {(o.effects ?? []).length > 0 && (
                      <span className="flex flex-col gap-0.5">
                        {(o.effects ?? []).map((e, k) =>
                          typeof e === "string" ? (
                            <span key={k} className="flex items-center gap-2">
                              <span aria-hidden="true" className="size-1 flex-none rounded-full bg-muted-foreground/50" />
                              {e}
                            </span>
                          ) : (
                            <Flagged key={k} text={e.text} note={e.note} />
                          ),
                        )}
                      </span>
                    )}
                    <span className="sr-only">{(o.effects ?? []).map(effectText).join(". ")}</span>
                  </span>
                </button>
                {picked && held?.reply && (
                  <p className="mt-2 ml-3 flex items-start gap-2 text-[13px] leading-snug motion-safe:animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both]">
                    <Face agent={d.agent} size={18} />
                    <span>{held.reply}</span>
                  </p>
                )}
              </li>
            );
          })}
          {d.other && (
            <li className="relative">
              <span aria-hidden="true" className="absolute top-5 -left-4 h-px w-4 bg-border" />
              {otherOpen && !held ? (
                <form
                  className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const v = String(new FormData(e.currentTarget).get("other") ?? "").trim();
                    if (v) onChoose({ other: v });
                  }}
                >
                  <Kbd size="sm" aria-hidden="true">
                    {otherN}
                  </Kbd>
                  <input
                    name="other"
                    data-ds-other=""
                    aria-label={otherCfg.label ?? `Tell ${d.agent.name} what to do`}
                    placeholder={otherCfg.placeholder ?? `Tell ${d.agent.name} what to do`}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.preventDefault();
                        e.stopPropagation();
                        setOtherOpen?.(false);
                      }
                    }}
                    className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
                  />
                  <Button size="xs" type="submit" loading={busy && !!pressed && typeof pressed === "object" && "other" in pressed}>
                    Send
                  </Button>
                </form>
              ) : (
                <button
                  type="button"
                  aria-keyshortcuts={String(otherN)}
                  aria-disabled={busy || !!held || undefined}
                  tabIndex={tab}
                  onClick={() => !busy && !held && setOtherOpen?.(true)}
                  className={cn("flex w-full items-center gap-2 rounded-xl border bg-card px-3 py-2.5 text-left text-[14px] outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring", held && !held.other && "opacity-45")}
                >
                  <Kbd size="sm" aria-hidden="true">
                    {otherN}
                  </Kbd>
                  <span className="font-semibold">{otherCfg.label ?? "Other…"}</span>
                  <span className="truncate text-muted-foreground">{held?.other ?? `tell ${d.agent.name} what to do`}</span>
                </button>
              )}
              {held?.other !== undefined && held.reply && (
                <p className="mt-2 ml-3 flex items-start gap-2 text-[13px] leading-snug">
                  <Face agent={d.agent} size={18} />
                  <span>{held.reply}</span>
                </p>
              )}
            </li>
          )}
        </ul>
      </div>
      <footer className="flex items-center gap-2 px-3 pb-3">
        {later}
        <span className="flex-1" />
        {held ? (
          <Button size="sm" iconRight={<Kbd size="sm" tone="inverse">↵</Kbd>} tabIndex={tab} onClick={onNext}>
            Next decision
          </Button>
        ) : (
          <span aria-hidden="true" className="pr-1 text-[12px] tabular-nums text-muted-foreground">
            1 to {opts.length} pick{d.other ? ` · ${otherN} other` : ""}
          </span>
        )}
      </footer>
    </article>
  );
}

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
};

const PENDING_TEXT: Record<DecisionChoice, string> = { yes: "Approving…", no: "Denying…", later: "Moving it to later…" };

/** The calls only a person can make for an agent team, one card at a time. Y, N and S decide while the stack has focus; 1 to 4 pick an option. */
export function DecisionStack({ decisions, onDecide, total: totalProp, title = "Waiting on you", legend = true, noLater = false, empty, label = "Decisions", className }: DecisionStackProps) {
  const [held, setHeld] = useState<{ d: Decision; pos: number; held: Held } | null>(null);
  const queueTop = decisions[0];
  const top = held?.d ?? queueTop;
  const total = Math.max(totalProp ?? decisions.length, decisions.length);
  const pos = held?.pos ?? total - decisions.length + 1;
  const groupRef = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState("");
  const [pressed, setPressed] = useState<DecisionPick | null>(null);
  const [otherOpen, setOtherOpen] = useState(false);
  // The card that just left fades out while the next one rises.
  const [leaving, setLeaving] = useState<{ d: Decision; pos: number } | null>(null);
  const prev = useRef<{ d: Decision; pos: number } | null>(top ? { d: top, pos } : null);
  const first = useRef(true);
  const initialId = useRef(top?.id);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      prev.current = top ? { d: top, pos } : null;
      return;
    }
    const was = prev.current;
    if (was && was.d.id !== top?.id) {
      setLeaving(was);
      setOtherOpen(false);
      setPressed(null);
      const t = setTimeout(() => setLeaving(null), 120);
      setSaid(top ? `Decision ${pos} of ${total}: ${top.title}` : "All decisions made.");
      prev.current = top ? { d: top, pos } : null;
      return () => clearTimeout(t);
    }
    prev.current = top ? { d: top, pos } : null;
  }, [top, pos, total]);

  // A pending save says what it is doing.
  useEffect(() => {
    if (!top?.pending || !pressed) return;
    if (typeof pressed === "string") setSaid(PENDING_TEXT[pressed]);
    else setSaid("Sending your answer…");
  }, [top?.pending, pressed]);

  const next = () => {
    setHeld(null);
    groupRef.current?.focus();
  };

  const choose = (c: DecisionPick) => {
    if (!top || top.pending || held) return;
    if (c === "later" && noLater) return;
    setPressed(c);
    const d = top;
    const at = pos;
    const res = onDecide?.(d, c);
    const hold = (reply: string) => {
      const h: Held = typeof c === "object" ? { ...c, reply } : { reply };
      setHeld({ d, pos: at, held: h });
      const optLabel = typeof c === "object" && "option" in c ? d.options?.find((o) => o.id === c.option)?.label : undefined;
      setSaid(`${typeof optLabel === "string" ? `Picked ${optLabel}. ` : ""}${d.agent.name}: ${reply} Press Enter for the next decision.`);
    };
    if (typeof res === "string") hold(res);
    else if (res && typeof (res as Promise<string | void>).then === "function") {
      // Hold the card while the reply is on its way.
      setHeld({ d, pos: at, held: typeof c === "object" ? { ...c } : {} });
      (res as Promise<string | void>).then(
        (r) => (r ? hold(r) : setHeld(null)),
        () => setHeld(null),
      );
    }
    setOtherOpen(false);
    groupRef.current?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || !top) return;
    if (held) {
      if (e.key === "Enter" && e.target === e.currentTarget) {
        e.preventDefault();
        next();
      }
      return;
    }
    if (top.pending) return;
    const opts = top.options && top.options.length >= 2 ? top.options.slice(0, 4) : null;
    if (opts && /^[1-9]$/.test(e.key)) {
      const n = Number(e.key);
      if (n <= opts.length) {
        e.preventDefault();
        choose({ option: opts[n - 1]!.id });
      } else if (n === opts.length + 1 && top.other) {
        e.preventDefault();
        setOtherOpen(true);
        requestAnimationFrame(() => groupRef.current?.querySelector<HTMLInputElement>("[data-ds-other]")?.focus());
      }
      return;
    }
    if (e.key === "Escape" && otherOpen) {
      e.preventDefault();
      setOtherOpen(false);
      groupRef.current?.focus();
      return;
    }
    const k = e.key.toLowerCase();
    const c: DecisionChoice | undefined = (!opts && k === "y" ? "yes" : !opts && k === "n" ? "no" : undefined) ?? (k === "s" && !noLater ? "later" : undefined);
    if (!c) return;
    e.preventDefault();
    choose(c);
  };

  const peek = Math.min(2, Math.max(0, decisions.length - (held ? 0 : 1)));
  const withOptions = !!(top?.options && top.options.length >= 2);
  const keys = withOptions
    ? `1 to ${Math.min(4, top!.options!.length)} pick${top!.other ? `, ${Math.min(4, top!.options!.length) + 1} other` : ""}${noLater ? "" : ", S for later"}.`
    : noLater
      ? "Y for yes, N for no."
      : "Y for yes, N for no, S for later.";
  const name = top ? `${label}. ${pos} of ${total}. ${keys}` : `${label}. None left.`;
  const left = decisions.length;

  return (
    <section aria-label={typeof title === "string" ? title : label} className={cn("@container flex flex-col gap-3", className)}>
      {title !== false && (
        <div className="flex items-center gap-3">
          <h3 className="flex-1 text-[15px] leading-[22.5px] font-semibold">{title}</h3>
          {top && legend && (
            <>
              <p className={cn("hidden items-center gap-3 text-[12px] text-muted-foreground", !withOptions && "@[28rem]:flex")} aria-hidden="true">
                <span className="flex items-center gap-1.5">
                  <Kbd>Y</Kbd>yes
                </span>
                <span className="flex items-center gap-1.5">
                  <Kbd>N</Kbd>no
                </span>
                {!noLater && (
                  <span className="flex items-center gap-1.5">
                    <Kbd>S</Kbd>later
                  </span>
                )}
              </p>
              <p className={cn("text-[12.5px] text-muted-foreground tabular-nums", !withOptions && "@[28rem]:hidden")}>{left} left</p>
            </>
          )}
        </div>
      )}
      <div
        ref={groupRef}
        tabIndex={0}
        role="group"
        aria-roledescription="decision stack"
        aria-label={name}
        aria-keyshortcuts={withOptions ? "1 2 3 4 S" : noLater ? "Y N" : "Y N S"}
        onKeyDown={onKey}
        className="relative rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
        style={{ paddingBottom: peek * 7 }}
      >
        <div aria-live="polite" className="sr-only">
          {said}
        </div>
        {top ? (
          <>
            {peek === 2 && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-12 rounded-2xl border border-border bg-card" style={{ transform: "translateY(0px) scale(0.94)", opacity: 0.5 }} />}
            {peek >= 1 && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-12 rounded-2xl border border-border bg-card" style={{ transform: peek === 2 ? "translateY(-7px) scale(0.97)" : "translateY(0px) scale(0.97)", opacity: 0.75 }} />}
            <div className="relative">
              {leaving && (
                <div aria-hidden="true" inert className="pointer-events-none absolute inset-x-0 top-0 z-10 motion-safe:animate-[su-fade-out_120ms_var(--su-ease-out)_both] motion-reduce:hidden">
                  <Card d={leaving.d} pos={leaving.pos} total={total} noLater={noLater} onChoose={() => {}} ghost />
                </div>
              )}
              <div key={top.id} className={cn(top.id !== initialId.current && "motion-safe:animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both]")}>
                <div className={cn(top.id !== initialId.current && "motion-safe:animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)_both]")}>
                  <Card
                    d={top}
                    pos={pos}
                    total={total}
                    noLater={noLater}
                    onChoose={choose}
                    pressed={pressed}
                    held={held?.held ?? null}
                    otherOpen={otherOpen}
                    setOtherOpen={(o) => {
                      setOtherOpen(o);
                      if (o) requestAnimationFrame(() => groupRef.current?.querySelector<HTMLInputElement>("[data-ds-other]")?.focus());
                      else groupRef.current?.focus();
                    }}
                    onNext={next}
                  />
                </div>
              </div>
            </div>
          </>
        ) : (
          (empty ?? <div className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground">Nothing waits on you. New decisions land here.</div>)
        )}
      </div>
    </section>
  );
}

export default DecisionStack;
