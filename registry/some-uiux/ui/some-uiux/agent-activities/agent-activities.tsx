"use client";
/** @registry name="agent-activities" type="ui" title="Agent activities" description="Six capsules for agents that run while a person does something else: run progress with Approve and Chat, an ETA with a mini graph, a budget as thin ticks, a budget-left ring, a voice agent and a handoff. Each is the Live Activity shell with the right pieces inside." */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SwapText } from "@/lib/some-uiux/motion";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button } from "@/components/ui/some-uiux/button";
import { ActivityTicks, LiveActivity, type ActivityState, type LiveActivityProps } from "@/components/ui/some-uiux/live-activity/live-activity";

// Indigo 600: the primary buttons take their fill from the accent, and light text on it needs 4.5:1.
const INDIGO = "#4f46e5";
/** A primary button on the accent keeps light text in both themes: the accent is a saturated fill, not the theme's
 *  primary, whose dark-mode foreground is near black (2.8:1 on indigo). */
const ON_ACCENT = { "--su-accent-foreground": "#fafafa" } as CSSProperties;
const AMBER = "#f59e0b";
const RED = "#ef4444";

/** What every capsule here takes on top of the live-activity props. */
export interface AgentActivityBase extends Omit<LiveActivityProps, "title" | "leading" | "trailing" | "state" | "children" | "actions" | "bigValue" | "valueLabel" | "leadingSize"> {
  /** The agent's name: labels the avatar and is the default title. */
  agent: string;
  /** A glyph or logo for the avatar. Without it the avatar shows the agent's initials. */
  icon?: ReactNode;
  /** Replaces the title (the agent's name). */
  title?: ReactNode;
}

function AgentAvatar({ agent, icon, accent = INDIGO, size = "md" }: { agent: string; icon?: ReactNode; accent?: string; size?: "sm" | "md" }) {
  return <Avatar label={agent} icon={icon} hue={accent} shape="circle" size={size} />;
}

const num = (n: number) => n.toLocaleString("en-US");

/** A recessed well inside the capsule: its radius is the capsule's less its padding, so the surfaces nest. */
const WELL = "rounded-[12px] bg-[color-mix(in_srgb,var(--foreground)_3.5%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_7%,transparent)]";

const WarnGlyph = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 flex-none">
    <path d="M8 2.5 14 13H2z" />
    <path d="M8 6.5v3M8 11.3v.1" />
  </svg>
);

/* ── Run progress ── */

export type RunStage = "plan" | "tools" | "answer";
const STAGES: { id: RunStage; label: string; icon: ReactNode }[] = [
  { id: "plan", label: "Plan", icon: <path d="M3 4.5h10M3 8h10M3 11.5h6" /> },
  { id: "tools", label: "Tools", icon: <path d="M10.5 2.5a3.2 3.2 0 0 0-3 4.3L2.7 11.6a1.4 1.4 0 0 0 2 2l4.8-4.8a3.2 3.2 0 0 0 4.3-3l-2 2-1.7-.3-.3-1.7z" /> },
  { id: "answer", label: "Answer", icon: <path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" /> },
];

export interface RunProgressActivityProps extends AgentActivityBase {
  stage: RunStage;
  /** The line under the title: what the run is doing now. */
  step?: ReactNode;
  /** A question for the person. The dot turns to blocked and Approve shows. */
  approval?: ReactNode;
  onApprove?: () => void;
  onChat?: () => void;
  /** The run is over: every stage done, the word says Done. */
  finished?: boolean;
  /** Write a finished run's Done small instead of big. */
  quietWhenDone?: boolean;
}

/** Plan, Tools, Answer with a marker that slides to the stage the run is in. */
export function RunProgressActivity({ agent, icon, title, stage, step, approval, onApprove, onChat, finished = false, quietWhenDone, accent = INDIGO, defaultExpanded = true, ...rest }: RunProgressActivityProps) {
  const i = Math.max(0, STAGES.findIndex((s) => s.id === stage));
  const n = STAGES.length;
  const word = finished ? "Done" : STAGES[i].label;
  const quiet = finished && quietWhenDone;
  const state: ActivityState = finished ? "finished" : approval ? "blocked" : "busy";
  return (
    <LiveActivity
      {...rest}
      accent={accent}
      defaultExpanded={defaultExpanded}
      label={rest.label ?? agent}
      title={title ?? agent}
      subtitle={rest.subtitle ?? step}
      leading={<AgentAvatar agent={agent} icon={icon} accent={accent} />}
      trailing={<SwapText value={word}>{word}</SwapText>}
      valueLabel={finished ? undefined : `${i + 1} of ${n}`}
      bigValue={!quiet}
      state={state}
      actions={
        approval && !finished ? (
          <>
            <Button size="sm" className="rounded-full!" style={ON_ACCENT} onClick={onApprove}>
              Approve
            </Button>
            {onChat && (
              <Button size="sm" variant="secondary" className="rounded-full!" onClick={onChat}>
                Chat
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-1.5">
        <div role="list" aria-label="Stages" className={cn("relative h-11 overflow-hidden p-1", WELL)}>
          {/* Done stages fill pale in the accent; the current one is a raised card that slides along. */}
          <div aria-hidden="true" className="absolute inset-y-1 left-1 rounded-[9px] transition-[width] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none" style={{ width: `calc((100% - 8px) * ${finished ? 1 : i / n})`, background: "color-mix(in srgb, var(--su-accent, var(--primary)) 16%, transparent)" }} />
          <div aria-hidden="true" className="absolute inset-y-1 left-1 [transition:transform_var(--su-dur-slow)_var(--su-ease-inout),opacity_var(--su-dur-fast)_var(--su-ease-out)] motion-reduce:[transition:none]" style={{ width: `calc((100% - 8px) / ${n})`, transform: `translateX(${i * 100}%)`, opacity: finished ? 0 : 1 }}>
            <span className="block size-full rounded-[9px] bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_1px_2px_rgb(0_0_0/0.08)]" />
          </div>
          <div className="relative grid h-full items-center" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {STAGES.map((s, k) => {
              const st = finished || k < i ? "done" : k === i ? "current" : "next";
              return (
                <span key={s.id} role="listitem" aria-current={st === "current" ? "step" : undefined} className={cn("grid place-items-center transition-colors duration-(--su-dur-slow) ease-(--su-ease-inout) [&_svg]:size-4", st === "next" ? "text-muted-foreground" : "text-[color:var(--su-accent,var(--primary))]")}>
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={st === "done" ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {st === "done" ? <path d="m4 8.5 2.5 2.5L12 5.5" /> : s.icon}
                  </svg>
                  <span className="sr-only">{`${s.label}, ${st === "done" ? "done" : st === "current" ? "in progress" : "not started"}`}</span>
                </span>
              );
            })}
          </div>
        </div>
        <div className="grid text-center text-[12px] text-muted-foreground" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {STAGES.map((s, k) => (
            <span key={s.id} className={cn("transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", !finished && k === i && "font-medium text-foreground")}>
              {s.label}
            </span>
          ))}
        </div>
      </div>
      {approval && !finished && (
        <p className="flex items-center gap-2.5 rounded-[12px] border border-amber-500/30 bg-amber-500/8 px-3 py-2.5 text-[14px] text-foreground dark:bg-amber-400/10">
          <span className="text-amber-600 dark:text-amber-400">{WarnGlyph}</span>
          {approval}
        </p>
      )}
    </LiveActivity>
  );
}

/* ── ETA with a graph ── */

export interface GraphNode {
  id: string;
  /** For the label of the graph and the line under the number. */
  label?: string;
  state: "done" | "running" | "queued" | "failed";
  /** Ids of the nodes this one waits for. */
  after?: string[];
}

/** Columns left to right: a node sits one column past the deepest node it waits for. */
function layout(nodes: readonly GraphNode[]) {
  const depth = new Map<string, number>();
  const walk = (n: GraphNode, seen: string[] = []): number => {
    if (depth.has(n.id)) return depth.get(n.id)!;
    if (seen.includes(n.id)) return 0;
    const d = (n.after ?? []).reduce((m, id) => {
      const p = nodes.find((x) => x.id === id);
      return p ? Math.max(m, walk(p, [...seen, n.id]) + 1) : m;
    }, 0);
    depth.set(n.id, d);
    return d;
  };
  nodes.forEach((n) => walk(n));
  const cols = Math.max(1, ...[...depth.values()].map((d) => d + 1));
  const perCol = new Map<number, GraphNode[]>();
  nodes.forEach((n) => perCol.set(depth.get(n.id)!, [...(perCol.get(depth.get(n.id)!) ?? []), n]));
  const pos = new Map<string, { x: number; y: number }>();
  perCol.forEach((list, d) => list.forEach((n, j) => pos.set(n.id, { x: ((d + 0.5) / cols) * 100, y: ((j + 0.5) / list.length) * 100 })));
  return pos;
}

const nodeColor = (s: GraphNode["state"]) => (s === "done" || s === "running" ? "var(--su-accent, var(--primary))" : s === "failed" ? RED : undefined);

/** The run's graph in miniature, left to right. Only the running node pulses. */
export function MiniGraph({ nodes, className }: { nodes: readonly GraphNode[]; className?: string }) {
  const pos = layout(nodes);
  const label = `Agent graph: ${nodes.map((n) => `${n.label ?? n.id} ${n.state}`).join(", ")}`;
  return (
    <div role="img" aria-label={label} className={cn("relative h-24 w-full", className)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
        {nodes.flatMap((n) =>
          (n.after ?? []).map((id) => {
            const a = pos.get(id);
            const b = pos.get(n.id);
            const from = nodes.find((x) => x.id === id);
            if (!a || !b || !from) return null;
            const on = from.state === "done";
            return <line key={`${id}-${n.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} vectorEffect="non-scaling-stroke" strokeWidth={2} className={cn("transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", !on && "stroke-foreground/20")} style={on ? { stroke: "var(--su-accent, var(--primary))" } : undefined} />;
          }),
        )}
      </svg>
      {nodes.map((n) => {
        const p = pos.get(n.id)!;
        const color = nodeColor(n.state);
        return (
          <span key={n.id} className={cn("absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", !color && "bg-foreground/25")} style={{ left: `${p.x}%`, top: `${p.y}%`, background: color }}>
            {n.state === "running" && <span className="absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping" style={{ background: color }} />}
          </span>
        );
      })}
    </div>
  );
}

/** "about 4 min", "about 1 h 15 min". */
export function etaWords(min: number): string {
  if (min <= 0) return "done";
  if (min < 60) return `about ${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `about ${h} h${m ? ` ${m} min` : ""}`;
}

export interface EtaActivityProps extends AgentActivityBase {
  /** Minutes left. 0 is done. */
  etaMinutes: number;
  graph?: readonly GraphNode[];
}

/** Minutes left as a rolling number, with the run's graph in miniature inside the card. */
export function EtaActivity({ agent, icon, title, etaMinutes, graph, accent = INDIGO, defaultExpanded = true, ...rest }: EtaActivityProps) {
  const done = etaMinutes <= 0;
  const finishedCount = graph?.filter((n) => n.state === "done").length ?? 0;
  const running = graph?.find((n) => n.state === "running");
  return (
    <LiveActivity
      {...rest}
      accent={accent}
      label={rest.label ?? agent}
      title={title ?? agent}
      subtitle={rest.subtitle ?? etaWords(etaMinutes)}
      defaultExpanded={defaultExpanded}
      leading={<AgentAvatar agent={agent} icon={icon} accent={accent} />}
      trailing={done ? <SwapText value="done">Done</SwapText> : <AnimatedNumber value={etaMinutes} />}
      valueLabel={done ? undefined : "min left"}
      bigValue
      state={done ? "finished" : "busy"}
    >
      {graph && graph.length > 0 && (
        <div className="grid grid-cols-3 items-center gap-3">
          <div className="col-span-2 text-[13px] text-muted-foreground">
            <p className="text-foreground">
              {finishedCount} of {graph.length} steps done
            </p>
            {running && <p>{running.label ?? running.id} is running</p>}
          </div>
          <MiniGraph nodes={graph} />
        </div>
      )}
    </LiveActivity>
  );
}

/* ── Budget as ticks ── */

export interface BudgetTicksActivityProps extends AgentActivityBase {
  used: number;
  budget: number;
  /** The word after the numbers. Default "tokens". */
  unit?: string;
  /** Where to draw the soft-limit marker, in the same unit as `used`. */
  softLimit?: number;
}

/** Amber under 25% left, red under 10%. */
export function budgetAccent(left: number, total: number): string {
  const f = total > 0 ? left / total : 0;
  return f < 0.1 ? RED : f < 0.25 ? AMBER : INDIGO;
}

/** A budget as thin ticks that fill to used / budget, with a percent that rolls. */
export function BudgetTicksActivity({ agent, icon, title, used, budget, unit = "tokens", softLimit, accent, defaultExpanded = true, ...rest }: BudgetTicksActivityProps) {
  const left = budget - used;
  const color = accent ?? budgetAccent(left, budget);
  const pct = budget > 0 ? (used / budget) * 100 : 0;
  const state: ActivityState = left < 0 ? "failed" : left / budget < 0.25 ? "blocked" : "busy";
  return (
    <LiveActivity
      {...rest}
      accent={color}
      label={rest.label ?? agent}
      title={title ?? agent}
      subtitle={rest.subtitle ?? (left >= 0 ? `${num(left)} ${unit} left` : `Over budget by ${num(-left)} ${unit}`)}
      defaultExpanded={defaultExpanded}
      leading={<AgentAvatar agent={agent} icon={icon} accent={color} />}
      trailing={<AnimatedNumber value={Math.round(pct)} format={(n) => `${Math.round(n)}%`} />}
      valueLabel="used"
      bigValue
      state={state}
    >
      <div className={cn("px-3 py-2.5", WELL)}>
        <div className="relative">
          <ActivityTicks value={budget > 0 ? used / budget : 0} color={color} label={`${unit} used`} />
          {softLimit !== undefined && budget > 0 && <span aria-hidden="true" className="absolute -top-1 h-6 w-px bg-foreground/60" style={{ left: `${(softLimit / budget) * 100}%` }} />}
        </div>
      </div>
      <div className="flex justify-between text-[12px] text-muted-foreground tabular-nums">
        <span className="font-medium text-foreground">{num(used)} used</span>
        <span>
          {num(budget)} {unit}
        </span>
      </div>
    </LiveActivity>
  );
}

/* ── Budget left as a ring ── */

/** A ring of what is left, drawn with stroke-dashoffset, so the arc grows and shrinks. */
export function BudgetRing({ left, total, size = 44, color = "var(--su-accent, var(--primary))", label, className }: { left: number; total: number; size?: number; color?: string; label?: string; className?: string }) {
  const f = total > 0 ? Math.min(1, Math.max(0, left / total)) : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label={label ?? `${Math.round(f * 100)}% left`} className={cn("-rotate-90", className)}>
      <circle cx="16" cy="16" r="12.5" fill="none" strokeWidth="4" className="stroke-foreground/15" />
      <circle cx="16" cy="16" r="12.5" fill="none" strokeWidth="4" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - f} className="transition-[stroke-dashoffset,stroke] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none" style={{ stroke: color }} />
    </svg>
  );
}

export interface BudgetRingActivityProps extends AgentActivityBase {
  left: number;
  total: number;
  unit?: string;
}

/** What is left of a budget as a ring, with the number rolling beside it. A plain pill: nothing opens. */
export function BudgetRingActivity({ agent, title, left, total, unit = "tokens", accent, ...rest }: BudgetRingActivityProps) {
  const f = total > 0 ? left / total : 0;
  const color = accent ?? (left <= 0 ? RED : f < 0.1 ? AMBER : INDIGO);
  const state: ActivityState = left <= 0 ? "failed" : f < 0.1 ? "blocked" : "busy";
  return (
    <LiveActivity {...rest} accent={color} label={rest.label ?? agent} title={title ?? agent} subtitle={rest.subtitle ?? `of ${num(total)} ${unit}`} leading={<BudgetRing left={left} total={total} color={color} />} leadingSize="lg" trailing={<AnimatedNumber value={left} />} valueLabel="left" bigValue state={state} />
  );
}

/* ── Voice ── */

export type VoiceMode = "listening" | "speaking" | "idle";

/** Bars for the levels you pass (0 to 1, newest last). Nothing moves on its own.
 *  Scales are rounded to 3 decimals: levels often come from Math.sin and friends, whose last digit differs between the
 *  server's and the browser's engine, and a full-precision style would not hydrate. */
export function Waveform({ levels, label, className }: { levels: readonly number[]; label?: string; className?: string }) {
  return (
    <span role="img" aria-label={label} className={cn("flex h-5 items-center gap-[2px]", className)}>
      {levels.map((l, k) => (
        <span key={k} className="h-full w-[3px] origin-center rounded-full transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none" style={{ background: "var(--su-accent, currentColor)", transform: `scaleY(${Math.round(Math.min(1, Math.max(0.12, l)) * 1000) / 1000})` }} />
      ))}
    </span>
  );
}

export interface VoiceActivityProps extends AgentActivityBase {
  mode: VoiceMode;
  /** 0 to 1, newest last. Push a new array as audio arrives. */
  levels: readonly number[];
  tokensPerSecond?: number;
}

const MODE_WORD: Record<VoiceMode, string> = { listening: "Listening", speaking: "Speaking", idle: "On hold" };

const PHONE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
);

/** A voice agent on a call: a waveform driven by the levels you pass, and tokens per second. */
export function VoiceActivity({ agent, icon = PHONE, title, mode, levels, tokensPerSecond = 0, accent = INDIGO, ...rest }: VoiceActivityProps) {
  const shown = mode === "idle" ? levels.map(() => 0) : levels;
  return (
    <LiveActivity
      {...rest}
      accent={accent}
      label={rest.label ?? agent}
      title={title ?? agent}
      leading={<AgentAvatar agent={agent} icon={icon} accent={accent} />}
      subtitle={
        rest.subtitle ?? (
          <span className="flex items-center gap-2">
            <Waveform levels={shown} label={MODE_WORD[mode]} />
            <SwapText value={mode}>{MODE_WORD[mode]}</SwapText>
          </span>
        )
      }
      trailing={<AnimatedNumber value={tokensPerSecond} />}
      valueLabel="tok/s"
      bigValue
      state={mode === "idle" ? "idle" : "busy"}
    />
  );
}

/* ── Handoff ── */

export interface HandoffActivityProps extends Omit<AgentActivityBase, "agent"> {
  /** The agent that hands the work over. */
  from: string;
  /** The agent that takes it. */
  to: string;
  fromIcon?: ReactNode;
  toIcon?: ReactNode;
  /** When the handoff happens. Set it to now to hand off at once. */
  endsAt: Date;
  /** How long the whole wait is, in ms. */
  totalMs: number;
  onHandoff?: () => void;
  onCancel?: () => void;
  /** Called once when the countdown reaches zero. */
  onDone?: () => void;
}

/** A countdown to a handoff between two agents, with draining ticks, Hand off now and Keep. */
export function HandoffActivity({ from, to, fromIcon, toIcon, endsAt, totalMs, onHandoff, onCancel, onDone, title, accent = INDIGO, defaultExpanded = true, ...rest }: HandoffActivityProps) {
  // The clock starts after mount: reading Date.now() while rendering would not match the server HTML. Until then the
  // countdown shows the full time.
  const [now, setNow] = useState<number | null>(null);
  const left = now === null ? totalMs : Math.max(0, endsAt.getTime() - now);
  const done = now !== null && left <= 0;
  const endMs = endsAt.getTime();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [endMs]);
  const fired = useRef<number | null>(null);
  useEffect(() => {
    if (done && fired.current !== endMs) {
      fired.current = endMs;
      onDone?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, endMs]);
  const secs = Math.ceil(left / 1000);
  return (
    <LiveActivity
      {...rest}
      accent={accent}
      label={rest.label ?? `Handoff to ${to}`}
      title={title ?? (done ? `Handed off to ${to}` : `Handoff to ${to}`)}
      subtitle={rest.subtitle ?? `from ${from}`}
      defaultExpanded={defaultExpanded}
      leading={
        <span className="relative inline-grid">
          <AgentAvatar agent={to} icon={toIcon} accent={accent} />
          {fromIcon && (
            <span aria-hidden="true" className="absolute -right-1 -bottom-1 grid size-4 place-items-center overflow-hidden rounded-full bg-card text-foreground ring-2 ring-card [&_svg]:size-[11px] [&>span]:size-[11px]">
              <span className="grid size-full place-items-center text-foreground [&>svg]:size-full">{fromIcon}</span>
            </span>
          )}
        </span>
      }
      trailing={<time aria-label={`${secs} seconds`}>{secs}s</time>}
      valueLabel={done ? undefined : "to go"}
      bigValue
      state={done ? "finished" : "blocked"}
      actions={
        done ? undefined : (
          <>
            <Button size="sm" className="rounded-full!" style={ON_ACCENT} onClick={onHandoff}>
              Hand off now
            </Button>
            <Button size="sm" variant="secondary" className="rounded-full!" onClick={onCancel}>
              Keep with {from}
            </Button>
          </>
        )
      }
    >
      {!done && (
        <div className={cn("px-3 py-2.5", WELL)}>
          <ActivityTicks clock value={totalMs > 0 ? left / totalMs : 0} label="Time until handoff" />
        </div>
      )}
    </LiveActivity>
  );
}
