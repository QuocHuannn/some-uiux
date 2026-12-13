"use client";
/** @registry name="bot-roster" type="ui" title="Bot roster" description="The agents on a team at a glance: a face, a status, what each did and spent, an autonomy switch, and the agents on trial in their own group with their limits and a spend meter. Folds into a one-line strip." */

import { useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Switch } from "@/components/ui/some-uiux/switch";

export type BotStatus = "working" | "idle" | "at-cap" | "needs-you" | "paused";

export interface BotTrial {
  /** The day of the trial, from 1. */
  day: number;
  /** How many days it lasts. */
  days: number;
  /** Spend cap during the trial. */
  cap: number;
  /** What the bot may do meanwhile, e.g. "Read-only". */
  access?: string;
}

export interface TeamBot {
  id: string;
  name: string;
  /** Any CSS colour: the face is drawn in it. */
  hue: string;
  /** One line of what it did. */
  line?: string;
  status?: BotStatus;
  /** Spend so far. */
  spend?: number;
  /** Puts the bot in the "On trial" group with its day and a spend meter. */
  trial?: BotTrial;
}

export interface BotRosterProps {
  bots: TeamBot[];
  /** The autonomy switch, controlled. Without `autonomy` and `defaultAutonomy` there is no switch. */
  autonomy?: boolean;
  defaultAutonomy?: boolean;
  onAutonomyChange?: (on: boolean) => void;
  /** The line under "Autonomy on". */
  autonomyNote?: ReactNode;
  /** false hides the Autonomy row (it has data-slot="autonomy"), for a page that shows the switch elsewhere. */
  showAutonomy?: boolean;
  /** Appended to the spend total: "overnight", "today". */
  period?: string;
  /** Money format for spend, caps and the total. Default US dollars. */
  formatMoney?: (n: number) => string;
  /** Makes each row a button. */
  onBotClick?: (bot: TeamBot) => void;
  variant?: "card" | "strip";
  /** The heading. Default "Your team". */
  title?: string;
  className?: string;
}

const money = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
const moneyExact = (n: number) => `$${n.toFixed(2)}`;
const DEFAULT_NOTE = "Bots act inside their limits. New tools and more spend ask you.";
const OFF_NOTE = "Every action waits for your yes.";

const STATUS: Record<BotStatus, { label: string; text: string; dot: string }> = {
  working: { label: "Working", text: "text-muted-foreground", dot: "bg-emerald-500" },
  idle: { label: "Idle", text: "text-muted-foreground", dot: "bg-muted-foreground/45" },
  "at-cap": { label: "At cap", text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  "needs-you": { label: "Needs you", text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  paused: { label: "Paused", text: "text-muted-foreground", dot: "bg-muted-foreground/45 ring-1 ring-inset ring-muted-foreground/40" },
};

/**
 * A bot's face: a small orb with a visor and two eyes, drawn in `hue` (any CSS colour). Same silhouette for every bot,
 * so only the colour tells them apart. Decorative: name the bot in text next to it.
 */
export function BotFace({ hue, size = 30, className }: { hue: string; size?: number; className?: string }) {
  // The orb fills 58.8% of its box, so the box is drawn bigger than `size` and centred on it.
  const box = size / 0.588;
  const mix = (pct: number, base: string) => `color-mix(in srgb, ${hue} ${pct}%, ${base} ${100 - pct}%)`;
  const light: CSSProperties = {
    background: `radial-gradient(circle at 36% 30%, #fff, ${mix(10, "#f1f1f6")} 45%, ${mix(26, "#cfd0dc")})`,
    boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${hue} 22%, transparent)`,
  };
  const dark: CSSProperties = {
    background: `radial-gradient(circle at 36% 30%, ${mix(34, "#2b2c3c")}, ${mix(26, "#13131c")} 72%)`,
    boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${hue} 40%, transparent)`,
  };
  const eye: CSSProperties = { background: `color-mix(in srgb, ${hue} 18%, #fff 82%)` };
  return (
    <span aria-hidden="true" className={cn("relative inline-block flex-none", className)} style={{ width: size, height: size }}>
      <span className="absolute" style={{ width: box, height: box, left: (size - box) / 2, top: (size - box) / 2 }}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="absolute top-[22.6%] left-[20.6%] h-[54.8%] w-[58.8%] rounded-[50%] dark:hidden" style={light} />
          <span className="absolute top-[22.6%] left-[20.6%] hidden h-[54.8%] w-[58.8%] rounded-[50%] dark:block" style={dark} />
          <span className="absolute top-[38.8%] left-[31.8%] h-[17%] w-[36.4%] rounded-[38%] bg-[#0c0e17] shadow-[inset_0_1px_0_rgb(255_255_255/0.18)]">
            <span className="absolute top-[24%] h-[52%] w-[11%] rounded-full" style={{ ...eye, left: "28.5%" }} />
            <span className="absolute top-[24%] h-[52%] w-[11%] rounded-full" style={{ ...eye, left: "60.5%" }} />
          </span>
        </span>
      </span>
    </span>
  );
}

function FaceStack({ bots, className }: { bots: TeamBot[]; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex flex-none items-center -space-x-1", className)}>
      {bots.map((b) => (
        <span key={b.id} className="rounded-full bg-card p-px">
          <BotFace hue={b.hue} size={22} />
        </span>
      ))}
    </span>
  );
}

const ROW = "flex w-full items-center gap-2.5 rounded-[10px] px-2 py-2 text-left";

function Row({ bot, onBotClick, children }: { bot: TeamBot; onBotClick?: (bot: TeamBot) => void; children: ReactNode }) {
  const inner = (
    <>
      <BotFace hue={bot.hue} size={30} />
      {children}
    </>
  );
  return (
    <li>
      {onBotClick ? (
        <button type="button" onClick={() => onBotClick(bot)} className={cn(ROW, "cursor-pointer transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/60", focusRing)}>
          {inner}
        </button>
      ) : (
        <div className={ROW}>{inner}</div>
      )}
    </li>
  );
}

function StatusLabel({ status }: { status: BotStatus }) {
  const s = STATUS[status];
  return (
    <span className={cn("flex flex-none items-center gap-1 text-[11.5px]", s.text)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

/** The agents on a team: a face, a status, what each did and spent, an autonomy switch, and the agents on trial in their own group. */
export function BotRoster({
  bots,
  autonomy,
  defaultAutonomy,
  onAutonomyChange,
  autonomyNote = DEFAULT_NOTE,
  showAutonomy = true,
  period = "",
  formatMoney = money,
  onBotClick,
  variant = "card",
  title = "Your team",
  className,
}: BotRosterProps) {
  const hasSwitch = autonomy !== undefined || defaultAutonomy !== undefined;
  const [own, setOwn] = useState(defaultAutonomy ?? false);
  const on = autonomy ?? own;
  const setOn = (v: boolean) => {
    if (autonomy === undefined) setOwn(v);
    onAutonomyChange?.(v);
  };

  const team = bots.filter((b) => !b.trial);
  const trial = bots.filter((b) => b.trial);
  const spend = bots.reduce((n, b) => n + (b.spend ?? 0), 0);
  const noun = bots.length === 1 ? "bot" : "bots";
  const hasSpend = bots.some((b) => b.spend !== undefined);
  const sub = `${bots.length} ${noun}${hasSpend ? ` · ${formatMoney(Math.round(spend * 100) / 100)}${period ? ` ${period}` : ""}` : ""}`;

  const toggle = hasSwitch ? <Switch checked={on} onCheckedChange={setOn} aria-label="Autonomy" /> : null;

  if (variant === "strip") {
    return (
      <div role="group" aria-label={title} className={cn("flex items-center gap-2.5 rounded-2xl border border-border bg-card px-3 py-2 text-card-foreground", className)}>
        <FaceStack bots={bots} className="-space-x-1.5" />
        <span className="sr-only">{bots.map((b) => b.name).join(", ")}</span>
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{hasSwitch ? (on ? "Autonomy on" : "Autonomy off") : title}</span>
        {toggle}
      </div>
    );
  }

  const caps = [...new Set(trial.map((b) => b.trial!.cap))];
  const access = trial.find((b) => b.trial?.access)?.trial?.access;
  const shared = [access, caps.length === 1 ? `${formatMoney(caps[0])} cap each` : undefined].filter(Boolean).join(" · ");

  return (
    <section aria-label={title} className={cn("overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}>
      <div className="flex items-center gap-3.5 border-b px-4 py-3.5">
        <FaceStack bots={bots} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[14px] leading-tight font-semibold">{title}</h3>
          <p className="mt-0.5 truncate text-[12px] tabular-nums text-muted-foreground">{sub}</p>
        </div>
      </div>

      {hasSwitch && showAutonomy && (
        <div data-slot="autonomy" className="flex items-center gap-3 border-b px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium">{on ? "Autonomy on" : "Autonomy off"}</p>
            <p className="mt-0.5 text-[12px] leading-[17px] text-muted-foreground">{on ? autonomyNote : OFF_NOTE}</p>
          </div>
          {toggle}
        </div>
      )}

      {team.length > 0 && (
        <ul className="flex flex-col px-2 py-1.5">
          {team.map((b) => (
            <Row key={b.id} bot={b} onBotClick={onBotClick}>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-[13px] font-medium">{b.name}</span>
                  {b.status && <StatusLabel status={b.status} />}
                </span>
                {b.line && <span className="truncate text-[12px] text-muted-foreground">{b.line}</span>}
              </span>
              {b.spend !== undefined && <span className="flex-none text-[12px] tabular-nums text-muted-foreground">{formatMoney(b.spend)}</span>}
            </Row>
          ))}
        </ul>
      )}

      {trial.length > 0 && (
        <div className="px-2 pb-2">
          <section aria-label="On trial" className="rounded-xl border border-dashed px-1.5 pt-2.5 pb-1">
            <div className="flex items-baseline gap-2 px-2 pb-1">
              <h4 className="flex-1 text-[12.5px] font-semibold">On trial</h4>
              {shared && <p className="text-[12px] text-muted-foreground">{shared}</p>}
            </div>
            <ul className="flex flex-col">
              {trial.map((b) => {
                const t = b.trial!;
                const spent = b.spend ?? 0;
                const share = t.cap > 0 ? Math.min(1, Math.max(0, spent / t.cap)) : 0;
                return (
                  <Row key={b.id} bot={b} onBotClick={onBotClick}>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-[13px] font-medium">{b.name}</span>
                        <span className="ml-auto flex-none text-[11.5px] tabular-nums text-muted-foreground">{`Day ${t.day} of ${t.days}`}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span role="meter" aria-label={`${b.name} trial spend`} aria-valuemin={0} aria-valuemax={t.cap} aria-valuenow={spent} aria-valuetext={`${moneyExact(spent)} of ${moneyExact(t.cap)}`} className="relative h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                          <span className="absolute inset-0 origin-left rounded-full bg-foreground transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none" style={{ transform: `scaleX(${share})` }} />
                        </span>
                        <span className="flex-none text-[11.5px] tabular-nums text-muted-foreground">{`${formatMoney(spent)} of ${formatMoney(t.cap)}`}</span>
                      </span>
                    </span>
                  </Row>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </section>
  );
}

export default BotRoster;
