"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { BentoSection, type BentoTile } from "@/components/ui/some-uiux/blocks/marketing/bento-section";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { ContextWindow, type ContextSegment } from "@/components/ui/some-uiux/context-window/context-window";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { TimeSlots } from "@/components/ui/some-uiux/time-slots/time-slots";
import { buildSlots } from "@/components/ui/some-uiux/time-slots/slots";
import { UptimeBar, type UptimeDay } from "@/components/ui/some-uiux/uptime-bar/uptime-bar";
import { dayRange } from "@/components/ui/some-uiux/uptime-bar/uptime-bar-utils";
import type { Actor, Approval } from "@/lib/some-uiux/types";

export const title = "Bento Section";

/* ── Tile surface: a quiet card the live parts sit on ── */

const SURFACE = "flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl bg-[#f4f4f5] ring-1 ring-inset ring-black/[0.05] dark:bg-[#18181b] dark:ring-white/[0.07]";
const LABEL = "mb-1.5 truncate text-[12px] leading-none font-medium text-muted-foreground";

function Surface({ label, pad = true, children }: { label?: ReactNode; pad?: boolean; children: ReactNode }) {
  return (
    <div className={`${SURFACE} ${pad ? "p-3" : ""}`}>
      {label ? <div className={`${LABEL} ${pad ? "" : "px-3 pt-3"}`}>{label}</div> : null}
      <div className="flex min-h-0 flex-1 flex-col justify-start">{children}</div>
    </div>
  );
}

/* ── Event calendar (day, week, month) ── */

type CalView = "day" | "week" | "month";
const HOUR = 40;
const TODAY = new Date(2026, 10, 12);
const EVENTS = [
  { title: "Pull analytics", from: 6, to: 7, done: true },
  { title: "Send issue 48", from: 7.5, to: 8.5, done: false },
  { title: "Edit issue 48", from: 9, to: 10, done: false },
  { title: "Clean the list", from: 10, to: 11, done: false },
];
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const hasEvents = (d: Date) => sameDay(d, TODAY);
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`;
const longDay = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

const Chevron = ({ dir }: { dir: "l" | "r" }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
    <path d={dir === "l" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);

function EventBlock({ e }: { e: (typeof EVENTS)[number] }) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${e.title}, run, ${e.done ? "done" : "scheduled"}`}
      className="group absolute cursor-grab overflow-hidden rounded-[7px] px-1.5 py-1 text-left text-[11.5px] leading-tight outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      style={{
        top: e.from * HOUR,
        height: (e.to - e.from) * HOUR - 1,
        left: 2,
        right: 2,
        background: "color-mix(in srgb, var(--su-accent, var(--color-indigo-500)) 15%, var(--background))",
        boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--su-accent, var(--color-indigo-500)) 35%, transparent)",
      }}
    >
      <span className="flex items-start gap-1 font-medium text-foreground">
        <span aria-hidden="true" className="mt-[3px] size-1.5 flex-none rounded-full" style={{ background: e.done ? "var(--color-emerald-500, #10b981)" : "var(--muted-foreground)" }} />
        <span className="line-clamp-2 min-w-0">{e.title}</span>
      </span>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 grid h-4 max-h-[40%] place-items-end pb-0.5">
        <span className="mx-auto h-[3px] w-6 rounded-full bg-foreground/30" />
      </span>
    </div>
  );
}

function EventCalendar() {
  const [view, setView] = useState<CalView>("day");
  const [day, setDay] = useState(TODAY);
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 200;
  }, [view]);

  const step = (n: number) => setDay((d) => (view === "month" ? new Date(d.getFullYear(), d.getMonth() + n, 1) : addDays(d, n * (view === "week" ? 7 : 1))));
  const monday = mondayOf(day);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const ghost = "grid h-8 cursor-pointer place-items-center rounded-[8px] text-[13px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const gridEvents = (d: Date) => (hasEvents(d) ? EVENTS.map((e) => <EventBlock key={e.title} e={e} />) : null);

  const hourLines = (
    <>
      {hours.map((h) => (
        <div key={h} aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-border/60" style={{ top: h * HOUR }} />
      ))}
    </>
  );
  const gutter = (
    <div className="relative">
      {hours.map((h) => (
        <div key={h} aria-hidden="true" className="absolute right-1.5 -translate-y-1/2 text-[11px] leading-none whitespace-nowrap text-muted-foreground tabular-nums" style={{ top: h * HOUR }}>
          {h === 0 ? "" : hourLabel(h)}
        </div>
      ))}
    </div>
  );

  const first = new Date(day.getFullYear(), day.getMonth(), 1);
  const monthStart = mondayOf(first);
  const weeks = Math.ceil(((first.getDay() + 6) % 7 + new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate()) / 7);

  return (
    <section aria-label="Event calendar" className="relative flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <div className="flex items-center gap-1">
          <button type="button" aria-label={`Previous ${view}`} onClick={() => step(-1)} className={`${ghost} w-8 px-0`}>
            <Chevron dir="l" />
          </button>
          <button type="button" onClick={() => setDay(TODAY)} className={`${ghost} px-2.5`}>
            Today
          </button>
          <button type="button" aria-label={`Next ${view}`} onClick={() => step(1)} className={`${ghost} w-8 px-0`}>
            <Chevron dir="r" />
          </button>
        </div>
        <h2 aria-live="polite" className="min-w-0 flex-1 text-[15px] font-semibold tracking-tight">
          <span className="block truncate">{day.toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>
        </h2>
        <div role="group" aria-label="View" className="flex w-full rounded-[9px] bg-muted p-0.5">
          {(["day", "week", "month"] as CalView[]).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`h-7 flex-1 cursor-pointer rounded-[7px] px-2.5 text-[12.5px] font-medium capitalize transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                view === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-background">
        {view === "month" ? (
          <div role="group" aria-label={`${day.toLocaleDateString("en-US", { month: "long", year: "numeric" })}`} className="grid grid-cols-7 text-center">
            {["M", "T", "W", "T", "F", "S", "S"].map((n, i) => (
              <div key={i} className="py-1.5 text-[11px] font-medium text-muted-foreground">
                {n}
              </div>
            ))}
            {Array.from({ length: weeks * 7 }, (_, i) => {
              const d = addDays(monthStart, i);
              const inMonth = d.getMonth() === day.getMonth();
              const picked = sameDay(d, day);
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={longDay(d)}
                  onClick={() => {
                    setDay(d);
                    setView("day");
                  }}
                  className="group flex h-12 cursor-pointer flex-col items-center gap-0.5 border-t border-border/60 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className={`grid size-6 place-items-center rounded-full text-[12.5px] font-semibold tabular-nums ${picked ? "bg-foreground text-background" : inMonth ? "text-foreground group-hover:bg-muted" : "font-normal text-muted-foreground"}`}>{d.getDate()}</span>
                  {hasEvents(d) ? <span aria-hidden="true" className="size-1 rounded-full" style={{ background: "var(--su-accent, var(--color-indigo-500))" }} /> : null}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div role="group" aria-label="Week" className="grid grid-cols-7 border-b border-border px-1 py-1.5">
              {week.map((d) => {
                const picked = sameDay(d, day);
                return (
                  <button
                    key={d.getDate()}
                    type="button"
                    aria-pressed={picked}
                    aria-label={`${longDay(d)}${hasEvents(d) ? `, ${EVENTS.length} events` : ""}`}
                    onClick={() => setDay(d)}
                    className="group flex cursor-pointer flex-col items-center gap-0.5 rounded-lg py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="text-[11px] font-medium text-muted-foreground">{d.toLocaleDateString("en-US", { weekday: "narrow" })}</span>
                    <span className={`grid size-8 place-items-center rounded-full text-[14px] font-semibold tabular-nums transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) ${picked ? "bg-foreground text-background" : "text-foreground group-hover:bg-muted"}`}>{d.getDate()}</span>
                    <span aria-hidden="true" className="mt-1 flex h-1.5 items-center gap-0.5">
                      {hasEvents(d) ? EVENTS.slice(0, 3).map((e) => <span key={e.title} className="size-1 rounded-full" style={{ background: "var(--su-accent, var(--color-indigo-500))" }} />) : null}
                    </span>
                  </button>
                );
              })}
            </div>
            <div ref={scroll} className="overflow-y-auto" style={{ height: 240 }}>
              <div role="group" aria-label={`${day.toLocaleDateString("en-US", { month: "short", year: "numeric" })}, time grid`} className="relative grid select-none" style={{ height: HOUR * 24, gridTemplateColumns: `40px repeat(${view === "week" ? 7 : 1}, minmax(0, 1fr))` }}>
                {gutter}
                {view === "week" ? (
                  week.map((d) => (
                    <div key={d.getDate()} className="relative border-l border-border/60">
                      {hourLines}
                      {gridEvents(d)}
                    </div>
                  ))
                ) : (
                  <div className="relative border-l border-border/60">
                    {hourLines}
                    {gridEvents(day)}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/* ── Diff (unified, split) ── */

function DiffTile() {
  const [mode, setMode] = useState<"unified" | "split">("unified");
  const del = <del className="rounded-[3px] bg-red-500/[0.16] no-underline dark:bg-red-400/25">Small</del>;
  const ins = <ins className="rounded-[3px] bg-emerald-500/[0.18] no-underline dark:bg-emerald-400/25">Seven</ins>;
  const num = "select-none px-2 text-right text-muted-foreground tabular-nums";
  return (
    <div className="overflow-hidden rounded-none border-0 bg-transparent text-foreground shadow-none">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-muted/30 px-3 py-2">
        <span className="min-w-0 flex-auto truncate font-mono text-[12.5px]">subject.txt</span>
        <span className="inline-flex gap-1.5 font-mono text-[12px] tabular-nums" aria-label="1 added, 1 removed">
          <span className="text-emerald-700 dark:text-emerald-400">+1</span>
          <span className="text-red-700 dark:text-red-400">−1</span>
        </span>
        <SegmentedControl
          aria-label="Diff view"
          size="sm"
          value={mode}
          onValueChange={(v) => setMode(v as "unified" | "split")}
          options={[
            { value: "unified", label: "Unified" },
            { value: "split", label: "Split" },
          ]}
        />
      </div>
      <div className="overflow-x-auto font-mono text-[12.5px] leading-5">
        <div className="min-w-max">
          <section aria-label="Change 1 of 1, lines 1–1">
            <div className="sticky left-0 flex items-center gap-2 border-y bg-indigo-500/[0.05] px-3 py-1 font-sans text-[12px] text-muted-foreground first:border-t-0">
              <span className="truncate font-mono">@@ −1,1 +1,1 @@</span>
            </div>
            {mode === "unified" ? (
              <>
                <div className="grid grid-cols-[3.25rem_3.25rem_1.25rem_1fr] bg-red-500/[0.055] dark:bg-red-400/[0.09]">
                  <span className={num}>1</span>
                  <span className={num} />
                  <span aria-hidden="true" className="text-center text-red-700 select-none dark:text-red-400">
                    −
                  </span>
                  <span className="pr-3 whitespace-pre">
                    <span className="sr-only">Removed: </span>
                    {del} fixes
                  </span>
                </div>
                <div className="grid grid-cols-[3.25rem_3.25rem_1.25rem_1fr] bg-emerald-500/[0.06] dark:bg-emerald-400/[0.09]">
                  <span className={num} />
                  <span className={num}>1</span>
                  <span aria-hidden="true" className="text-center text-emerald-700 select-none dark:text-emerald-400">
                    +
                  </span>
                  <span className="pr-3 whitespace-pre">
                    <span className="sr-only">Added: </span>
                    {ins} fixes
                  </span>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2">
                <div className="grid grid-cols-[3.25rem_1.25rem_1fr] border-r bg-red-500/[0.055] dark:bg-red-400/[0.09]">
                  <span className={num}>1</span>
                  <span aria-hidden="true" className="text-center text-red-700 select-none dark:text-red-400">
                    −
                  </span>
                  <span className="pr-3 whitespace-pre">
                    <span className="sr-only">Removed: </span>
                    {del} fixes
                  </span>
                </div>
                <div className="grid grid-cols-[3.25rem_1.25rem_1fr] bg-emerald-500/[0.06] dark:bg-emerald-400/[0.09]">
                  <span className={num}>1</span>
                  <span aria-hidden="true" className="text-center text-emerald-700 select-none dark:text-emerald-400">
                    +
                  </span>
                  <span className="pr-3 whitespace-pre">
                    <span className="sr-only">Added: </span>
                    {ins} fixes
                  </span>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

/* ── Data ── */

const NOW = Date.now();
const WRITER: Actor = { id: "writer", type: "agent", label: "Writer", model: "Atlas 5" };
const APPROVALS: Approval[] = [
  { id: "a48", actor: "writer", title: "Send issue 48", requestedAt: NOW - 8_000, decision: "approved", decidedAt: NOW },
  { id: "a47", actor: "writer", title: "Send issue 47", requestedAt: NOW - 9 * 60_000 - 8_000, decision: "approved", decidedAt: NOW - 9 * 60_000 },
  { id: "a46", actor: "writer", title: "Send issue 46", requestedAt: NOW - 19 * 60_000 - 8_000, decision: "approved", decidedAt: NOW - 19 * 60_000 },
];

const k = (n: number) => n * 1000;
const CONTEXT: ContextSegment[] = [
  { id: "style", label: "Style guide", tokens: k(6), kind: "system" },
  { id: "tools", label: "Tools", tokens: k(14), kind: "tools" },
  { id: "notes", label: "This week's notes", tokens: k(46), kind: "files" },
  { id: "draft", label: "Draft so far", tokens: k(91), kind: "history" },
  { id: "reserve", label: "Reserved for draft", tokens: k(16), kind: "output" },
];
const CONTEXT_HISTORY = [k(72), k(89), k(104), k(121), k(137), k(152)];

const MAIL_DAYS: UptimeDay[] = dayRange("2026-11-12", 30).map((date) => ({ date, status: "up" }));

const SLOTS = buildSlots({ day: new Date(2026, 10, 12), timeZone: "UTC", from: "07:00", to: "09:30", step: 30 });

const DEFAULT_SLOT = SLOTS[1] ?? null;

function SendSettings() {
  const [staff, setStaff] = useState(true);
  const [queue, setQueue] = useState("drafts");
  const [size, setSize] = useState(10);
  const [checks, setChecks] = useState({ links: true, subject: true, unsub: false });
  return (
    <div className="flex flex-wrap gap-x-10 gap-y-4">
      <div className="flex min-w-[14rem] flex-1 flex-col gap-4">
        <Switch checked={staff} onCheckedChange={setStaff} aria-label="Staff first" label="Staff first" />
        <SegmentedControl
          aria-label="Queue"
          tone="accent"
          value={queue}
          onValueChange={setQueue}
          options={[
            { value: "drafts", label: "Drafts" },
            { value: "review", label: "Review" },
          ]}
        />
      </div>
      <div className="flex min-w-[14rem] flex-1 flex-col gap-4">
        <div className="flex w-full flex-col gap-2">
          <Slider aria-label="Test group size" value={size} onValueChange={setSize} min={0} max={20} step={1} formatValue={(v) => `${v}%`} />
          <p className="text-xs text-muted-foreground">{size}% of readers</p>
        </div>
        <div className="flex flex-col gap-2">
          <Checkbox size="sm" label="Links work" checked={checks.links} onChange={(e) => setChecks((c) => ({ ...c, links: e.target.checked }))} />
          <Checkbox size="sm" label="Subject fits" checked={checks.subject} onChange={(e) => setChecks((c) => ({ ...c, subject: e.target.checked }))} />
          <Checkbox size="sm" label="Unsubscribe" checked={checks.unsub} onChange={(e) => setChecks((c) => ({ ...c, unsub: e.target.checked }))} />
        </div>
      </div>
    </div>
  );
}

const TILES: BentoTile[] = [
  {
    cols: 2,
    pad: false,
    className: "bg-transparent ring-0",
    children: (
      <div className={SURFACE}>
        <div className="flex min-h-0 flex-1 flex-col justify-start">
          <div className="min-h-[34px] px-3 pt-3 text-[12px] leading-snug text-foreground">Issue 48 is scheduled for 07:30</div>
          <ChatComposer frame={false} footer={false} placeholder="Ask Lantern" onSubmit={() => {}} />
        </div>
      </div>
    ),
  },
  {
    pad: false,
    className: "bg-transparent ring-0",
    children: (
      <Surface label="On shift">
        <div role="group" aria-label="Newsletter desk" className="flex items-center gap-1.5">
          <Avatar label="Writer" initials="WR" shape="square" size="md" status="online" />
          <Avatar label="Editor" initials="ED" shape="square" size="md" status="online" />
          <Avatar label="Sender" initials="SE" shape="square" size="md" status="online" />
        </div>
        <p className="mt-2 text-[12px] text-muted-foreground">Writer, Editor, Sender</p>
      </Surface>
    ),
  },
  {
    pad: false,
    className: "bg-transparent ring-0",
    children: (
      <Surface label="Run stats">
        <div className="flex flex-col gap-3">
          <Progress label="Credits" value={71} max={100} valueLabel="top" />
          <Progress label="Checks" value={4} max={4} valueLabel="top" format={(v) => `${v} / 4`} />
        </div>
      </Surface>
    ),
  },
  { cols: 2, rows: 2, pad: false, hint: "Drag to move events", children: <EventCalendar /> },
  {
    cols: 2,
    pad: false,
    hint: "Pick a slot, then confirm",
    className: "bg-transparent ring-0",
    children: (
      <Surface label="Send at" pad={false}>
        <TimeSlots slots={SLOTS} defaultValue={DEFAULT_SLOT?.start ?? null} timeZone="UTC" hourCycle="24" showZone={false} label="Send at" onConfirm={() => {}} />
      </Surface>
    ),
  },
  {
    pad: false,
    className: "bg-transparent ring-0",
    children: (revealed) => (
      <Surface label="Open rate">
        <div className="flex flex-col items-start gap-1.5">
          <AnimatedNumber value={revealed ? 41.8 : 0} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix="%" className="text-[30px] leading-none font-semibold tracking-tight" />
          <div className="h-[22px]" />
        </div>
      </Surface>
    ),
  },
  {
    pad: false,
    className: "bg-transparent ring-0",
    children: (revealed) => (
      <Surface label="Readers">
        <div className="flex flex-col items-start gap-1.5">
          <AnimatedNumber value={revealed ? 12476 : 0} className="text-[30px] leading-none font-semibold tracking-tight" />
          <span className="text-[12px] text-muted-foreground">on the list</span>
        </div>
      </Surface>
    ),
  },
  { cols: 2, label: "Send settings", hint: "Toggle, drag, tick", children: <SendSettings /> },
  {
    cols: 2,
    pad: false,
    className: "bg-transparent ring-0",
    children: (
      <div className={SURFACE}>
        <div className="flex min-h-0 flex-1 flex-col justify-start">
          <ApprovalPrompt actors={[WRITER]} approvals={APPROVALS} live={false} />
        </div>
      </div>
    ),
  },
  {
    cols: 2,
    rows: 2,
    pad: false,
    className: "bg-transparent ring-0",
    children: (
      <div className={SURFACE}>
        <div className="flex min-h-0 flex-1 flex-col justify-start">
          <ContextWindow title="Writer agent" segments={CONTEXT} limit={k(200)} warnAt={0.8} fullAt={0.95} history={CONTEXT_HISTORY} className="h-full border-0 bg-transparent shadow-none" />
        </div>
      </div>
    ),
  },
  {
    cols: 2,
    pad: false,
    className: "bg-transparent ring-0",
    children: (
      <Surface>
        <UptimeBar days={MAIL_DAYS} label="Mail API" startLabel="30 days ago" size="sm" quiet />
      </Surface>
    ),
  },
  { cols: 2, pad: false, hint: "Switch the view", children: <DiffTile /> },
];

export default function BentoSectionExample() {
  return <BentoSection spacing="tight" eyebrow="Lantern Press" title="One desk for the whole issue" lead="Draft, check and send a newsletter from one wall of small, live parts." tiles={TILES} />;
}
