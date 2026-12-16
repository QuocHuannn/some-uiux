"use client";
/** @registry part-of="ai-feature-launch" */

/*
 * The three sample previews for AI Feature Launch. Each one is a pure function of the loop time, so the card's clock
 * can pause, loop, freeze on a poster frame or jump between steps without timers. Every preview starts and ends on
 * the same quiet frame, which makes the loop seamless.
 */

import type { ReactNode } from "react";
import { Check, Columns3, FileText, MessageSquareText, Sparkles } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";

/** The loop length the sample previews were timed for; other durations are scaled to it. */
export const DEMO_LOOP = 6400;

/** 0 before `start`, 1 after `start + ms`, linear between. */
export const ramp = (t: number, start: number, ms: number) => (ms <= 0 ? (t >= start ? 1 : 0) : Math.min(1, Math.max(0, (t - start) / ms)));

/**
 * The part of `text` streamed by loop time `t`: three words every 40ms from `start`. Reveals never use opacity,
 * so text on screen always has full contrast, whatever frame an audit or a screenshot catches.
 */
export function streamedText(text: string, t: number, start: number): string {
  if (t < start) return "";
  const words = text.match(/\S+\s*/g) ?? [];
  return words.slice(0, (Math.floor((t - start) / 40) + 1) * 3).join("");
}

/** Clips an element open from the left as `p` goes from 0 to 1. */
const wipe = (p: number) => ({ clipPath: `inset(0 ${((1 - p) * 100).toFixed(1)}% 0 0)` });

/** A thinking label whose light band is placed from the loop time instead of a CSS animation. */
function Thinking({ label, t }: { label: string; t: number }) {
  const x = 120 - ((t % 1100) / 1100) * 140;
  return (
    <span
      className="bg-clip-text text-transparent"
      style={{
        backgroundImage: "linear-gradient(90deg, var(--muted-foreground) 0%, var(--muted-foreground) 35%, var(--foreground) 50%, var(--muted-foreground) 65%, var(--muted-foreground) 100%)",
        backgroundSize: "250% 100%",
        backgroundPosition: `${x}% 0`,
      }}
    >
      {label}
    </span>
  );
}

/** Shared frame: a small window with a title row. Its body wipes in at the start of the loop and out at the end. */
function Panel({ t, icon, title, meta, children }: { t: number; icon: ReactNode; title: string; meta: ReactNode; children: ReactNode }) {
  const hidden = Math.max(1 - ramp(t, 0, 220), ramp(t, DEMO_LOOP - 420, 320));
  return (
    <div className="mx-auto flex h-full w-full max-w-[360px] flex-col rounded-[10px] bg-card p-3 text-[12.5px] leading-[18px] shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]">
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="shrink-0 text-muted-foreground [&_svg]:size-3.5">{icon}</span>
        <span className="truncate font-medium">{title}</span>
        <span className="ml-auto shrink-0 text-[11.5px] text-muted-foreground">{meta}</span>
      </div>
      <div className="mt-2.5 min-h-0 flex-1" style={{ clipPath: `inset(0 0 ${(hidden * 100).toFixed(1)}% 0)` }}>
        {children}
      </div>
    </div>
  );
}

const scale = (time: number, duration: number) => (duration > 0 ? (time * DEMO_LOOP) / duration : time);

/* ── 1. Notes to tasks ── */

const NOTES = ["Pilot starts in the east wing on the 14th.", "Rosa sends the staff rota by Friday.", "Ken to book two training slots next week."];
const TASKS = [
  { text: "Send the staff rota", owner: "RO", due: "Fri" },
  { text: "Book two training slots", owner: "KE", due: "Next wk" },
];

export function NotesToTasksDemo(time: number, duration: number) {
  const t = scale(time, duration);
  const picked = ramp(t, 500, 260);
  const working = t >= 1100 && t < 1900;
  const done = t >= 1900;
  return (
    <Panel t={t} icon={<FileText />} title="Kickoff, Riverside clinic" meta={done ? "2 tasks found" : working ? <Thinking label="Finding tasks" t={t} /> : "Notes"}>
      <ul className="space-y-0.5">
        {NOTES.map((line, i) => (
          <li key={i} className="truncate">
            <span className="rounded-[3px] px-px" style={{ backgroundColor: i > 0 ? `color-mix(in srgb, var(--primary) ${Math.round(picked * 16)}%, transparent)` : undefined }}>
              {line}
            </span>
          </li>
        ))}
      </ul>
      <ul className="mt-2 space-y-1">
        {TASKS.map((task, i) => {
          const at = 1900 + i * 520;
          const shown = ramp(t, at, 160);
          return (
            <li key={task.text} style={wipe(shown)} className="flex min-w-0 items-center gap-2 rounded-[7px] bg-muted px-2 py-1">
              <span className="flex size-3.5 shrink-0 items-center justify-center rounded-[4px] shadow-[inset_0_0_0_1px_var(--border)]" />
              <span className="min-w-0 flex-1 truncate">
                {streamedText(task.text, t, at)}
              </span>
              <span className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-background text-[9px] font-semibold text-muted-foreground shadow-[0_0_0_1px_var(--border)]">{task.owner}</span>
              <span className="w-12 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">{task.due}</span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/* ── 2. Reply draft ── */

const INCOMING = "Could we move the onboarding call to Thursday afternoon?";
const DRAFT = "Thursday at 2pm works for us. I moved the invite and kept the agenda, so nothing changes on your side.";

export function ReplyDraftDemo(time: number, duration: number) {
  const t = scale(time, duration);
  const pressed = t >= 900 && t < 1050;
  const thinking = t >= 1050 && t < 1800;
  const streaming = t >= 1800;
  const actions = ramp(t, 4300, 160);
  return (
    <Panel t={t} icon={<MessageSquareText />} title="Mateo Ruiz" meta="Support inbox">
      <p className="truncate rounded-[8px] bg-muted px-2 py-1">{INCOMING}</p>
      <div className="mt-2 rounded-[8px] p-2 shadow-[inset_0_0_0_1px_var(--border)]">
        <p className="line-clamp-2 h-9 text-foreground">
          {streaming ? streamedText(DRAFT, t, 1800) : thinking ? <Thinking label="Drafting a reply" t={t} /> : <span className="text-muted-foreground">Write a reply</span>}
        </p>
        <div className="mt-1.5 flex h-6 items-center gap-1.5">
          {streaming ? (
            <span style={wipe(actions)} className="flex items-center gap-1.5">
              <span className="inline-flex h-6 items-center gap-1 rounded-full bg-primary px-2.5 text-[11.5px] font-medium text-primary-foreground">
                <Check className="size-3" aria-hidden="true" />
                Use draft
              </span>
              <span className="inline-flex h-6 items-center rounded-full px-2.5 text-[11.5px] text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]">Shorter</span>
            </span>
          ) : (
            <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[11.5px] shadow-[inset_0_0_0_1px_var(--border)]", pressed && "bg-muted")} style={{ transform: pressed ? "scale(0.96)" : undefined }}>
              <Sparkles className="size-3 text-primary" aria-hidden="true" />
              Draft reply
            </span>
          )}
        </div>
      </div>
    </Panel>
  );
}

/* ── 3. Column fill ── */

const ROWS = [
  { name: "Tidewell Freight", value: "Logistics" },
  { name: "Northbank Clinics", value: "Healthcare" },
  { name: "Amberfield Schools", value: "Education" },
];

export function ColumnFillDemo(time: number, duration: number) {
  const t = scale(time, duration);
  const filled = ROWS.filter((_, i) => t >= 1500 + i * 700).length;
  return (
    <Panel t={t} icon={<Columns3 />} title="Accounts" meta={t < 900 ? "3 rows" : filled < ROWS.length ? <Thinking label={`Filling ${ROWS.length - filled} of 3`} t={t} /> : "Filled 3 rows"}>
      <div className="overflow-hidden rounded-[8px] shadow-[inset_0_0_0_1px_var(--border)]">
        <div className="grid grid-cols-[1fr_7.5rem] border-b border-border bg-muted px-2 py-1 text-[11.5px] text-muted-foreground">
          <span>Company</span>
          <span className="flex items-center gap-1">
            <Sparkles className="size-3 text-primary" aria-hidden="true" />
            Industry
          </span>
        </div>
        {ROWS.map((row, i) => {
          const at = 1500 + i * 700;
          const waiting = t >= 900 && t < at;
          const shown = ramp(t, at, 160);
          return (
            <div key={row.name} className="grid grid-cols-[1fr_7.5rem] items-center px-2 py-1 [&+&]:border-t [&+&]:border-border">
              <span className="truncate">{row.name}</span>
              <span className="relative h-[18px]">
                {waiting && <span className="absolute inset-y-[5px] left-0 w-16 rounded-full bg-muted" style={{ opacity: 0.6 + 0.4 * Math.sin((t - 900) / 140) ** 2 }} />}
                {t >= at && (
                  <span className="absolute inset-0 truncate" style={wipe(shown)}>
                    {row.value}
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
