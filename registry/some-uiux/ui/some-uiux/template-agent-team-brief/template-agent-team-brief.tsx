"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, ChevronDown, Clock } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Switch } from "@/components/ui/some-uiux/switch";
import { DEMO_BOTS, DEMO_DECISIONS, DEMO_GAPS, type Choice, type Decision, type Gap, type RungState, type TeamBot } from "./team-data";

export * from "./team-data";

export interface TemplateAgentTeamBriefProps {
  /** The small line over the headline. */
  when?: ReactNode;
  headline?: ReactNode;
  decisions?: Decision[];
  gaps?: Gap[];
  bots?: TeamBot[];
  /** Every decision, after the template updated its queue. */
  onDecide?: (decision: Decision, choice: Choice) => void;
  /** The autonomy switch, shared by the strip and the roster. Default true. */
  defaultAutonomy?: boolean;
  onAutonomyChange?: (on: boolean) => void;
  /** Appended to the spend in the tally and the roster. Default "overnight". */
  period?: string;
  /** The trail in the top bar. Default Team / Morning brief. */
  breadcrumbs?: string[];
  /** Gaps open at first. Default: the first gap. */
  defaultOpenGaps?: string[];
  /** A line under an open gap. */
  gapNote?: (gap: Gap) => ReactNode;
  /** No main or aside landmark and an h2 headline, for a page inside another page. */
  embedded?: boolean;
  className?: string;
}

const usd = (n: number) => `$${n.toFixed(2)}`;
const BORDER = "[border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]";
const CARD = cn("rounded-2xl border bg-card text-card-foreground", BORDER);

/**
 * [lightness, chroma, hue] of a #rrggbb colour in OKLCH. CSS relative colours drop the hue of a near-grey, so it is worked out here.
 * Rounded (4 decimals, hue 2): cbrt, pow and atan2 differ in the last digit between the server's and the browser's engine,
 * and the values land in a style attribute that has to hydrate.
 */
function oklch(hex: string): [number, number, number] {
  const lin = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = [lin(1), lin(3), lin(5)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
  return [round(0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 4), round(Math.hypot(a, bb), 4), round(((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360, 2)];
}

/** A bot's face: a pastel disc with a dark visor and two eyes. */
export function BotFace({ bot, size = 24, className }: { bot: Pick<TeamBot, "hue" | "name">; size?: number; className?: string }) {
  const [l, c, h] = oklch(bot.hue);
  const vars = { "--bh": bot.hue, "--bl": l, "--bc": c, "--bn": h, "--bd": Math.max(c * 1.7, 0.03), "--br": Math.max(c * 3, 0.05), "--vh": `${size * 0.29}px`, "--vhd": `${size * 0.26}px` } as CSSProperties;
  return (
    <span aria-hidden="true" title={bot.name} style={{ width: size, height: size, ...vars }} className={cn("relative grid flex-none place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff_0%,var(--bh)_70%)] shadow-[inset_0_0_0_1px_oklch(calc(var(--bl)-0.07)_calc(var(--bc)*1.3)_var(--bn))] dark:bg-[radial-gradient(circle_at_35%_30%,oklch(0.43_var(--bd)_var(--bn))_0%,oklch(0.35_var(--bd)_var(--bn))_70%)] dark:shadow-[inset_0_0_0_1px_oklch(0.48_var(--br)_var(--bn))]", className)}>
      <span style={{ width: size * 0.62, columnGap: size * 0.14 }} className="flex h-(--vh) items-center justify-center rounded-full bg-[#0c0e17] dark:h-(--vhd)">
        <span style={{ width: size * 0.065, height: size * 0.17, top: size * -0.035 }} className="relative rounded-full bg-[oklch(calc(0.96)_calc(var(--bc)*1.5)_var(--bn))]" />
        <span style={{ width: size * 0.065, height: size * 0.17, top: size * -0.035 }} className="relative rounded-full bg-[oklch(calc(0.96)_calc(var(--bc)*1.5)_var(--bn))]" />
      </span>
    </span>
  );
}

function Faces({ bots, size = 20, className }: { bots: TeamBot[]; size?: number; className?: string }) {
  return (
    <span className={cn("flex -space-x-[3px]", className)}>
      {bots.map((b) => (
        <BotFace key={b.id} bot={b} size={size} />
      ))}
    </span>
  );
}

const STATE_DOT: Record<TeamBot["state"], [string, string, string]> = {
  working: ["Working", "bg-emerald-500", "text-muted-foreground"],
  idle: ["Idle", "bg-muted-foreground/50", "text-muted-foreground"],
  cap: ["At cap", "bg-amber-500", "text-amber-700 dark:text-amber-400"],
};

/* ── Decision stack ── */

function DecisionCard({ d, bots, index, total, onChoose }: { d: Decision; bots: Map<string, TeamBot>; index: number; total: number; onChoose: (c: Choice) => void }) {
  const bot = bots.get(d.bot);
  const by = d.by && bots.get(d.by.bot);
  const max = Math.max(...(d.stat?.series ?? [1]));
  return (
    <article aria-label={d.title} className={cn(CARD, "relative z-10 overflow-hidden shadow-[0_1px_2px_rgb(0_0_0/0.04)] motion-safe:animate-[su-brief-rise_180ms_ease-out]")}>
      <header className={cn("flex items-center gap-2.5 border-b px-4 py-3", BORDER)}>
        {bot && <BotFace bot={bot} size={26} />}
        <h3 className="min-w-0 flex-1 truncate text-[14.5px] font-semibold">{d.title}</h3>
        {d.tag && <span className={cn("rounded-md px-1.5 py-0.5 text-[11.5px] font-medium", d.tag.tone === "info" ? "bg-sky-500/12 text-sky-700 dark:text-sky-300" : "bg-amber-500/12 text-amber-700 dark:text-amber-400")}>{d.tag.label}</span>}
        <span className="text-[12.5px] text-muted-foreground tabular-nums">
          {index}/{total}
        </span>
      </header>
      <div className="px-4 pt-3 pb-[13px]">
        {d.by && (
          <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            {by && <BotFace bot={by} size={18} />}
            <span className="font-medium text-foreground">{by?.name}</span> · {d.by.note}
          </p>
        )}
        <p className="mt-2.5 text-[14px] leading-relaxed">{d.body}</p>
        {d.stat && (
          <div className="mt-2.5 flex items-end justify-between gap-4 rounded-xl bg-[color-mix(in_srgb,var(--foreground)_3.5%,transparent)] px-3.5 pt-3 pb-[17px]">
            <div className="min-w-0">
              <div className="text-[12.5px] text-muted-foreground">{d.stat.label}</div>
              <div className="flex items-baseline gap-2">
                <span className="text-[21px] font-semibold tracking-tight">{d.stat.value}</span>
                {d.stat.sub && <span className="text-[13px] text-muted-foreground tabular-nums">{d.stat.sub}</span>}
              </div>
              {d.stat.flag && (
                <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-amber-500" />
                  {d.stat.flag}
                </p>
              )}
            </div>
            {d.stat.series && (
              <div className="flex mb-0.5 flex flex-none flex-col items-end gap-1">
                <div className="flex h-11 items-end gap-1.5" aria-hidden="true">
                  {d.stat.series.map((v, i, all) => (
                    <span key={i} className={cn("w-[18px] rounded-[3px]", i === all.length - 1 ? "bg-foreground" : "bg-[color-mix(in_srgb,var(--foreground)_16%,transparent)]")} style={{ height: `${Math.max(14, (v / max) * 100)}%` }} />
                  ))}
                </div>
                {d.stat.seriesLabel && <span className="text-[11.5px] text-muted-foreground">{d.stat.seriesLabel}</span>}
              </div>
            )}
          </div>
        )}
      </div>
      <footer className="flex items-center gap-[7px] pr-[11px] pb-[11px] pl-4">
        <button type="button" onClick={() => onChoose("later")} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-1 text-[13px] text-muted-foreground hover:text-foreground">
          <Clock className="size-3.5" /> Later <Kbd size="sm">S</Kbd>
        </button>
        <button type="button" onClick={() => onChoose("no")} className={cn("ml-auto inline-flex h-8 items-center gap-2 rounded-lg border bg-card px-4 text-[13px] font-medium hover:bg-muted", BORDER)}>
          {d.no} <Kbd size="sm">N</Kbd>
        </button>
        <button type="button" onClick={() => onChoose("yes")} className="inline-flex h-8 items-center gap-2 rounded-[9px] bg-[color-mix(in_srgb,var(--foreground)_93%,var(--background))] px-4 text-[13px] font-medium text-background hover:opacity-90">
          {d.yes} <Kbd size="sm" tone="inverse">Y</Kbd>
        </button>
      </footer>
    </article>
  );
}

/* ── Capability ladder ── */

const SEG: Record<RungState, string> = {
  skipped: "bg-[color-mix(in_srgb,var(--foreground)_20%,transparent)]",
  active: "bg-foreground",
  needs: "bg-amber-500",
  done: "bg-emerald-500",
  pending: "bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)]",
};
const RUNG_TEXT: Record<RungState, string> = { skipped: "skipped", active: "in progress", needs: "needs you", done: "done", pending: "not reached" };

const Spin = ({ className }: { className?: string }) => <span aria-hidden="true" className={cn("size-3.5 rounded-full border-[1.5px] border-foreground/20 border-t-foreground border-r-foreground motion-safe:animate-spin", className)} />;

function GapRow({ gap, open, onToggle, note }: { gap: Gap; open: boolean; onToggle: () => void; note?: ReactNode }) {
  return (
    <li className={cn("border-b last:border-b-0", BORDER)}>
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="ml-0.5 grid size-[18px] flex-none place-items-center">
          {gap.tone === "active" && <Spin />}
          {gap.tone === "needs" && (
            <span className="grid size-[18px] place-items-center rounded-full bg-amber-500/15 text-amber-600">
              <Clock className="size-2.5" strokeWidth={2.5} />
            </span>
          )}
          {gap.tone === "done" && (
            <span className="grid size-[18px] place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
              <Check className="size-2.5" strokeWidth={3} />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{gap.title}</span>
        <span className="flex gap-1" aria-hidden="true">
          {gap.rungs.map((r) => (
            <span key={r.rung} className={cn("h-[3px] w-3.5 rounded-full", SEG[r.state])} />
          ))}
        </span>
        <span className="sr-only">. {gap.rungs.map((r) => `${r.rung} ${RUNG_TEXT[r.state]}`).join(", ")}</span>
        <span className={cn("w-24 text-[12.5px]", gap.tone === "needs" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>{gap.status}</span>
        <ChevronDown className={cn("size-4 flex-none text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="px-4 pb-3">
          <ol className="rounded-xl bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] px-4 py-2">
            {gap.rungs.map((r, i) => (
              <li key={r.rung} className="relative flex items-center gap-3 py-1.5">
                {i < gap.rungs.length - 1 && <span aria-hidden="true" className="absolute top-[calc(50%+8px)] left-[5px] h-[calc(100%-16px)] w-px bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)]" />}
                <span className="grid size-[11px] flex-none place-items-center text-muted-foreground">
                  {r.state === "skipped" && <span className="h-px w-2 bg-current" />}
                  {r.state === "active" && <Spin className="size-[11px]" />}
                  {r.state === "needs" && <span className="size-2 rounded-full bg-amber-500" />}
                  {r.state === "done" && <Check className="size-3 text-emerald-600" strokeWidth={3} />}
                  {r.state === "pending" && <span className="grid size-[11px] place-items-center rounded-full border border-current opacity-60"><span className="size-[3px] rounded-full bg-current" /></span>}
                </span>
                <span className={cn("min-w-0 flex-1 text-[13px]", r.state === "active" || r.state === "needs" || r.state === "done" ? "text-foreground" : "text-muted-foreground")}>{r.text}</span>
                <span className={cn("font-mono text-[12px]", r.state === "pending" ? "text-muted-foreground" : "text-foreground/70")}>{r.rung}</span>
              </li>
            ))}
          </ol>
          {note && <p className="mt-2.5 px-0.5 text-[12px] text-muted-foreground">{note}</p>}
        </div>
      )}
    </li>
  );
}

/* ── Bot roster ── */

function Roster({ bots, autonomy, onAutonomy, period, wide }: { bots: TeamBot[]; autonomy: boolean; onAutonomy: (on: boolean) => void; period: string; wide: boolean }) {
  const crew = bots.filter((b) => !b.trial);
  const trial = bots.filter((b) => b.trial);
  const total = bots.reduce((s, b) => s + b.spend, 0);
  const cap = trial[0]?.trial?.cap;
  return (
    <section aria-label="Your team" className={cn(CARD, "overflow-hidden")}>
      <header className={cn("flex items-center gap-4 border-b px-4 py-3.5", BORDER)}>
        <Faces bots={bots} size={21} />
        <div>
          <h2 className="text-[14px] font-semibold">Your team</h2>
          <p className="text-[12.5px] text-muted-foreground">
            {bots.length} bots · {usd(total)} {period}
          </p>
        </div>
      </header>
      {wide && (
        <div className={cn("flex items-center gap-4 border-b px-4 py-3.5", BORDER)}>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-medium">Autonomy {autonomy ? "on" : "off"}</div>
            <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{autonomy ? "Bots act inside their limits. New tools and more spend ask you." : "Bots ask you before every action."}</p>
          </div>
          <Switch checked={autonomy} onCheckedChange={onAutonomy} label="Autonomy" />
        </div>
      )}
      <ul className="flex flex-col py-1.5">
        {crew.map((b) => {
          const [label, dot, text] = STATE_DOT[b.state];
          return (
            <li key={b.id} className="flex items-center gap-3 px-4 py-2.5">
              <BotFace bot={b} size={28} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-medium">{b.name}</span>
                  <span className={cn("flex items-center gap-1 text-[11.5px]", text)}>
                    <span className={cn("size-1.5 rounded-full", dot)} /> {label}
                  </span>
                </div>
                <div className="truncate text-[12.5px] text-muted-foreground">{b.note}</div>
              </div>
              <span className="text-[12.5px] text-muted-foreground tabular-nums">{usd(b.spend)}</span>
            </li>
          );
        })}
      </ul>
      {trial.length > 0 && (
        <div className={cn("mx-2 mb-2 rounded-xl border border-dashed px-3 py-2.5", BORDER)}>
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-medium">On trial</span>
            <span className="text-muted-foreground">Read-only{cap !== undefined && ` · $${cap} cap each`}</span>
          </div>
          <ul className="mt-1">
            {trial.map((b) => {
              const t = b.trial!;
              return (
                <li key={b.id} className="flex items-center gap-3 py-2">
                  <BotFace bot={b} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-medium">{b.name}</span>
                      <span className="text-[11.5px] text-muted-foreground">
                        Day {t.day} of {t.of}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)]">
                        <span className="block h-full rounded-full bg-foreground" style={{ width: `${Math.min(100, (b.spend / t.cap) * 100)}%` }} />
                      </span>
                      <span className="text-[11.5px] text-muted-foreground tabular-nums">
                        {usd(b.spend)} of ${t.cap}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

/* ── Template ── */

/**
 * A morning brief for a team of autonomous agents: the calls only you can make (a decision stack answered with
 * Y / N / S), the gaps the team is closing on the reuse, install, build, hire ladder, and the team with its autonomy
 * switch and the agents on trial. Keeps its own queue and autonomy switch, seeded from the props.
 */
export function TemplateAgentTeamBrief({
  when = "Wednesday, 7:40",
  headline = "Morning. One new bot, four calls for you.",
  decisions = DEMO_DECISIONS,
  gaps = DEMO_GAPS,
  bots = DEMO_BOTS,
  onDecide,
  defaultAutonomy = true,
  onAutonomyChange,
  period = "overnight",
  breadcrumbs = ["Team", "Morning brief"],
  defaultOpenGaps,
  gapNote = (g) => (g.id === "memos" ? "Install skipped: it asked for more than the job needs." : undefined),
  embedded = false,
  className,
}: TemplateAgentTeamBriefProps) {
  const [queue, setQueue] = useState(() => decisions.map((d) => d.id));
  const [decided, setDecided] = useState<string[]>([]);
  // Decisions that come after mount join the queue, and ones that are gone leave it.
  const fresh = decisions.filter((d) => !queue.includes(d.id) && !decided.includes(d.id)).map((d) => d.id);
  const gone = queue.filter((id) => !decisions.some((d) => d.id === id));
  if (fresh.length || gone.length) setQueue([...queue.filter((id) => !gone.includes(id)), ...fresh]);
  const [autonomy, setAutonomy] = useState(defaultAutonomy);
  const [ownOpen, setOpen] = useState(defaultOpenGaps);
  const open = ownOpen ?? gaps.slice(0, 1).map((g) => g.id);
  const [wide, setWide] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const byId = new Map(bots.map((b) => [b.id, b]));
  const current = decisions.find((d) => d.id === queue[0]);
  const closed = gaps.filter((g) => g.tone === "done").length;
  const total = bots.reduce((s, b) => s + b.spend, 0);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWide((e?.contentRect.width ?? 0) >= 960));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const choose = (c: Choice) => {
    if (!current) return;
    if (c === "later") setQueue((q) => (q.length > 1 ? [...q.slice(1), q[0] as string] : q));
    else {
      setQueue((q) => q.slice(1));
      setDecided((ds) => [...ds, current.id]);
    }
    onDecide?.(current, c);
  };
  const chooseRef = useRef(choose);
  useEffect(() => {
    chooseRef.current = choose;
  });
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable) return;
      const c = ({ y: "yes", n: "no", s: "later" } as const)[e.key.toLowerCase() as "y" | "n" | "s"];
      if (c) {
        e.preventDefault();
        chooseRef.current(c);
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, []);

  const setAuto = (on: boolean) => {
    setAutonomy(on);
    onAutonomyChange?.(on);
  };
  const Main = embedded ? "div" : "main";
  const Aside = embedded ? "div" : "aside";
  const H = embedded ? "h2" : "h1";
  const roster = <Roster bots={bots} autonomy={autonomy} onAutonomy={setAuto} period={period} wide={wide} />;

  return (
    <div ref={rootRef} tabIndex={-1} className={cn("bg-background text-foreground outline-none", className)}>
      <style>{"@keyframes su-brief-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}"}</style>
      <nav aria-label="Breadcrumb" className={cn("flex h-[51px] items-center gap-2.5 border-b px-4 text-[13.5px]", BORDER, wide && "px-7")}>
        <span aria-hidden="true" className="size-[18px] rounded-[5px] bg-foreground" />
        <ol className="flex items-center gap-2">
          {breadcrumbs.map((b, i) => (
            <li key={i} className={cn("flex items-center gap-2", i === breadcrumbs.length - 1 ? "font-medium text-foreground" : "text-muted-foreground")}>
              {i > 0 && <span aria-hidden="true" className="text-muted-foreground/60">/</span>}
              {b}
            </li>
          ))}
        </ol>
      </nav>
      <div className={cn("mx-auto grid gap-10 px-4 pt-6 pb-10", wide && "max-w-[1100px] grid-cols-[minmax(0,1fr)_340px] px-7 pt-10")}>
        <Main className="flex min-w-0 flex-col">
          <p className="text-[13px] text-muted-foreground">{when}</p>
          <H className="mt-[7px] text-[24px] font-semibold leading-tight tracking-[-0.025em]">{headline}</H>
          <div className="mt-[9px] flex items-center gap-3 text-[13.5px] text-muted-foreground">
            <span className="flex gap-1" aria-hidden="true">
              {decisions.map((d, i) => (
                <span key={d.id} className={cn("h-[3px] w-3 rounded-full transition-colors duration-[120ms]", i < decided.length ? "bg-foreground" : "bg-[color-mix(in_srgb,var(--foreground)_15%,transparent)]")} />
              ))}
            </span>
            <span aria-live="polite">
              {decided.length} of {decisions.length} decided · {closed} gaps closed · {usd(total)} spent {period}
            </span>
          </div>
          {!wide && (
            <div className={cn(CARD, "mt-7 flex items-center gap-3 px-3.5 py-[11px]")}>
              <span className="sr-only">{bots.map((b) => b.name).join(", ")}</span>
              <Faces bots={bots} size={21} className="relative -top-[2.7px]" />
              <span className="flex-1 text-[13px] font-medium">Autonomy {autonomy ? "on" : "off"}</span>
              <Switch checked={autonomy} onCheckedChange={setAuto} aria-label="Autonomy" />
            </div>
          )}

          <section aria-label="Waiting on you" className={cn("flex flex-col", wide ? "mt-10" : "mt-7")}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Waiting on you</h2>
              <span className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                <Kbd size="sm">Y</Kbd> yes <Kbd size="sm" className="ml-2">N</Kbd> no <Kbd size="sm" className="ml-2">S</Kbd> later
              </span>
            </div>
            {current ? (
              <div className="relative pb-3">
                <DecisionCard key={current.id} d={current} bots={byId} index={decided.length + 1} total={decisions.length} onChoose={choose} />
                {queue.length > 1 && <span aria-hidden="true" className={cn(CARD, "absolute inset-x-2 bottom-1.5 h-6")} />}
                {queue.length > 2 && <span aria-hidden="true" className={cn(CARD, "absolute inset-x-4 bottom-0 -z-0 h-6 opacity-70")} />}
              </div>
            ) : (
              <div className={cn(CARD, "grid place-items-center px-4 py-10 text-center")}>
                <p className="text-[14px] font-medium">All decided</p>
                <p className="mt-1 text-[12.5px] text-muted-foreground">Nothing else is waiting on you this morning.</p>
              </div>
            )}
          </section>

          <section aria-label="Gaps in progress" className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Gaps in progress</h2>
              <span className="text-[12px] text-muted-foreground">
                {gaps.length} gaps · {closed} closed
              </span>
            </div>
            <ul className={cn(CARD, "overflow-hidden")}>
              {gaps.map((g) => (
                <GapRow key={g.id} gap={g} open={open.includes(g.id)} note={gapNote(g)} onToggle={() => setOpen(open.includes(g.id) ? open.filter((x) => x !== g.id) : [...open, g.id])} />
              ))}
            </ul>
            <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">Every gap climbs the same ladder: reuse what the team has, install a tool, build one, then hire a bot. Installs always ask you first.</p>
          </section>
          {!wide && <div className="mt-8">{roster}</div>}
        </Main>
        {wide && <Aside className="min-w-0">{roster}</Aside>}
      </div>
    </div>
  );
}

export default TemplateAgentTeamBrief;
