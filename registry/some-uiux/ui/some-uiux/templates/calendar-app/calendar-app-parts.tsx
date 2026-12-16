"use client";
/** @registry part-of="template-calendar-app" */
/**
 * The pieces of CalendarAppTemplate: icons, time words, the answer control for invitations, the event details used
 * by the week popover and the month's day panel, the RSVPs page and the Booking pages page.
 */
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import type { CalendarSource } from "@/components/ui/some-uiux/event-calendar/event-calendar";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ME, personOf, type AppEvent, type BookingPage, type Rsvp } from "./calendar-app-data";

export const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const ICON = {
  calendar: "M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5v3M10.5 2.5v3",
  inbox: "M2.5 9 4 3.5h8L13.5 9v4.5h-11zM2.5 9h3.2l.8 1.6h3l.8-1.6h3.2",
  link: "M7 9a2.5 2.5 0 0 0 3.5 0l2-2A2.5 2.5 0 0 0 9 3.5l-.7.7M9 7a2.5 2.5 0 0 0-3.5 0l-2 2A2.5 2.5 0 0 0 7 12.5l.7-.7",
  pin: "M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14zM8 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  video: "M2 4.5h8v7H2zM10 7l4-2.5v7L10 9",
  close: "M4 4l8 8M12 4l-8 8",
  back: "M10 3.5 5.5 8l4.5 4.5",
  trash: "M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 9h5.8l.6-9",
  copy: "M5.5 5.5h7v7h-7zM3.5 10.5v-7h7",
  focus: "M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8 10.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  lock: "M4.5 7.5h7v6h-7zM6 7.5V5.5a2 2 0 0 1 4 0v2",
  plus: "M8 3v10M3 8h10",
};

/* ── Time words on the app's clock ── */

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(key: string, tz: string, o: Intl.DateTimeFormatOptions) {
  let f = cache.get(`${key}|${tz}`);
  if (!f) cache.set(`${key}|${tz}`, (f = new Intl.DateTimeFormat("en-US", { timeZone: tz, ...o })));
  return f;
}
export const timeOf = (t: Date, tz: string) => fmt("t", tz, { hour: "numeric", minute: "2-digit" }).format(t);
export const dayWords = (t: Date, tz: string) => fmt("d", tz, { weekday: "long", month: "long", day: "numeric" }).format(t);
export const shortDay = (t: Date, tz: string) => fmt("s", tz, { weekday: "short", month: "short", day: "numeric" }).format(t);

/** "1 h 30 min", "45 min", "2 h". */
export function lengthWords(ms: number) {
  const m = Math.round(ms / 60_000);
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h === 0 ? `${r} min` : r === 0 ? `${h} h` : `${h} h ${r} min`;
}

export const whenWords = (e: AppEvent, tz: string) => (e.allDay ? "All day" : `${timeOf(e.start, tz)} to ${timeOf(e.end, tz)}`);

export const RSVP_WORD: Record<Rsvp, string> = { pending: "Not answered", yes: "Going", maybe: "Maybe", no: "Not going" };

/** Clashes: your other timed events that overlap this one. */
export const clashesOf = (e: AppEvent, all: AppEvent[]) => (e.allDay ? [] : all.filter((o) => o.id !== e.id && !o.allDay && !o.owner && o.rsvp !== "no" && o.start < e.end && o.end > e.start));

/* ── Answer an invitation ── */

const ANSWERS: { value: Exclude<Rsvp, "pending">; label: string }[] = [
  { value: "yes", label: "Going" },
  { value: "maybe", label: "Maybe" },
  { value: "no", label: "Not going" },
];

/** Three radio buttons in a row. Arrow keys move and pick, like any radio group. */
export function AnswerControl({ value, onAnswer, label, className }: { value: Rsvp; onAnswer: (rsvp: Exclude<Rsvp, "pending">) => void; label: string; className?: string }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex rounded-[9px] bg-muted p-0.5", className)}>
      {ANSWERS.map((a) => (
        <label
          key={a.value}
          className={cn(
            "relative flex h-7 flex-1 cursor-pointer items-center justify-center rounded-[7px] px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-focus-visible:outline-solid",
            value === a.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <input type="radio" name={name} value={a.value} checked={value === a.value} onChange={() => onAnswer(a.value)} className="sr-only" />
          {a.label}
        </label>
      ))}
    </div>
  );
}

/* ── Event details ── */

export interface EventDetailProps {
  event: AppEvent;
  events: AppEvent[];
  calendars: CalendarSource[];
  timeZone: string;
  onAnswer: (event: AppEvent, rsvp: Exclude<Rsvp, "pending">) => void;
  onDelete?: (event: AppEvent) => void;
  /** The top-left button: Close in the week popover, Back in the day panel. */
  dismiss: { label: string; icon: "close" | "back"; onClick: () => void };
  headingId?: string;
}

export function EventDetail({ event, events, calendars, timeZone, onAnswer, onDelete, dismiss, headingId }: EventDetailProps) {
  const cal = calendars.find((c) => c.id === event.calendarId);
  const owner = personOf(event.owner);
  const organizer = event.organizer && event.organizer !== ME ? personOf(event.organizer) : undefined;
  const clashes = organizer && event.rsvp !== "no" ? clashesOf(event, events) : [];
  const guests = (event.guests ?? []).map((g) => personOf(g)).filter((p) => p !== undefined);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        {dismiss.icon === "back" && (
          <button type="button" aria-label={dismiss.label} onClick={dismiss.onClick} className={cn("-ml-1 grid size-7 flex-none place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
            {glyph(ICON.back)}
          </button>
        )}
        <span aria-hidden="true" className="mt-[7px] size-2.5 flex-none rounded-full" style={{ background: cal?.color, outline: event.tentative ? `1px dashed ${cal?.color}` : undefined, outlineOffset: 2 }} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 id={headingId} tabIndex={-1} className="text-[15px] leading-5 font-semibold outline-none [overflow-wrap:anywhere]">
            {event.title}
          </h3>
          <span className="text-[12.5px] text-muted-foreground">{owner ? `On ${owner.name}'s calendar` : cal?.name}</span>
        </div>
        {dismiss.icon === "close" && (
          <button type="button" aria-label={dismiss.label} onClick={dismiss.onClick} className={cn("grid size-6 flex-none place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
            {glyph(ICON.close, "size-3.5")}
          </button>
        )}
      </div>
      <div className="flex flex-col gap-0.5 text-[13px]">
        <span>{dayWords(event.start, timeZone)}</span>
        <span className="text-muted-foreground tabular-nums">
          {whenWords(event, timeZone)}
          {!event.allDay && ` · ${lengthWords(event.end.getTime() - event.start.getTime())}`}
        </span>
      </div>
      {(event.location || event.call) && (
        <div className="flex flex-col gap-1.5 text-[13px]">
          {event.location && (
            <span className="flex items-start gap-2">
              <span className="mt-0.5 text-muted-foreground">{glyph(ICON.pin, "size-3.5")}</span>
              {event.location}
            </span>
          )}
          {event.call && (
            <a href={event.call} target="_blank" rel="noreferrer" className={cn("flex items-center gap-2 self-start rounded font-medium text-primary underline-offset-2 hover:underline", focusRing)}>
              <span>{glyph(ICON.video, "size-3.5")}</span>
              Join the call
            </a>
          )}
        </div>
      )}
      {organizer && (
        <div className="flex flex-col gap-2 rounded-lg bg-muted/50 p-2.5">
          <p className="text-[12.5px] text-muted-foreground">
            Sent by <span className="font-medium text-foreground">{organizer.name}</span>
            {event.rsvp === "pending" ? ". Not answered yet." : `. Your answer: ${RSVP_WORD[event.rsvp ?? "pending"].toLowerCase()}.`}
          </p>
          {clashes.length > 0 && <p className={cn("text-[12.5px]", STATE_TEXT.blocked)}>Overlaps {clashes.map((c) => c.title).join(" and ")}</p>}
          <AnswerControl value={event.rsvp ?? "pending"} onAnswer={(r) => onAnswer(event, r)} label={`Your answer to ${event.title}`} />
        </div>
      )}
      {event.note && <p className="text-[13px] leading-5 text-muted-foreground">{event.note}</p>}
      {guests.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[12px] font-medium text-muted-foreground">{guests.length === 1 ? "1 guest" : `${guests.length} guests`}</p>
          <ul className="flex flex-col gap-1.5">
            {guests.map((g) => (
              <li key={g.id} className="flex items-center gap-2 text-[13px]">
                <Avatar label={g.name} size="xs" />
                <span className="min-w-0 truncate">{g.name}</span>
                <span className="ml-auto truncate text-[12px] text-muted-foreground">{g.id === event.organizer ? "Organizer" : g.role}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {owner ? (
        <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {glyph(ICON.lock, "size-3.5")}
          Read only: shown from a teammate&apos;s calendar.
        </p>
      ) : (
        onDelete &&
        !organizer && (
          <div className="flex">
            <Button size="sm" variant="secondary" icon={glyph(ICON.trash, "size-3.5")} onClick={() => onDelete(event)}>
              Delete
            </Button>
          </div>
        )
      )}
    </div>
  );
}

/* ── Pages ── */

export function PageHeader({ title, lead, headingRef }: { title: string; lead: ReactNode; headingRef?: React.Ref<HTMLHeadingElement> }) {
  return (
    <header className="flex flex-col gap-1.5">
      <h1 ref={headingRef} tabIndex={-1} className="text-[19px] leading-6 font-semibold tracking-[-0.01em] outline-none">
        {title}
      </h1>
      <p className="text-[14px] leading-[22px] text-muted-foreground">{lead}</p>
    </header>
  );
}

export function InvitationsPage({ events, calendars, timeZone, onAnswer, onOpen, headingRef }: { events: AppEvent[]; calendars: CalendarSource[]; timeZone: string; onAnswer: (event: AppEvent, rsvp: Exclude<Rsvp, "pending">) => void; onOpen: (event: AppEvent) => void; headingRef?: React.Ref<HTMLHeadingElement> }) {
  const invites = events.filter((e) => e.organizer && e.organizer !== ME).sort((a, b) => a.start.getTime() - b.start.getTime());
  const waiting = invites.filter((e) => e.rsvp === "pending");
  const answered = invites.filter((e) => e.rsvp !== "pending");
  const ids = useId();
  // An answered card moves to the other list: its picked answer keeps focus there.
  const moved = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!moved.current) return;
    document.querySelector<HTMLElement>(`[data-invite="${moved.current}"] input:checked`)?.focus();
    moved.current = null;
  });
  const card = (e: AppEvent) => {
    const from = personOf(e.organizer);
    const clashes = e.rsvp !== "no" ? clashesOf(e, events) : [];
    return (
      <li key={e.id} data-invite={e.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <Avatar label={from?.name ?? "Someone"} size="sm" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <button type="button" onClick={() => onOpen(e)} className={cn("self-start rounded text-left text-[14px] font-medium [overflow-wrap:anywhere] hover:underline", focusRing)}>
              {e.title}
            </button>
            <span className="text-[12.5px] text-muted-foreground tabular-nums">
              {shortDay(e.start, timeZone)}, {whenWords(e, timeZone)} · from {from?.name}
            </span>
            {e.location && <span className="text-[12.5px] text-muted-foreground">{e.location}</span>}
            {clashes.length > 0 && <span className={cn("text-[12.5px]", STATE_TEXT.blocked)}>Overlaps {clashes.map((c) => c.title).join(" and ")}</span>}
          </div>
        </div>
        <AnswerControl
          value={e.rsvp ?? "pending"}
          onAnswer={(r) => {
            moved.current = e.id;
            onAnswer(e, r);
          }}
          label={`Your answer to ${e.title}`}
          className="w-full flex-none sm:w-[248px]"
        />
      </li>
    );
  };
  return (
    <div className="flex w-full max-w-[880px] flex-col gap-6 px-4 pt-6 pb-10 sm:px-6">
      <PageHeader title="RSVPs" lead="Events people asked you to. An answer goes back to the organizer and puts the event on Metro desk, or takes it off your week." headingRef={headingRef} />
      <section aria-labelledby={`${ids}w`} className="flex flex-col gap-3">
        <h2 id={`${ids}w`} className="text-[14px] font-semibold">
          Waiting for an answer <span className="font-normal text-muted-foreground tabular-nums">{waiting.length}</span>
        </h2>
        {waiting.length === 0 ? <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-[13px] text-muted-foreground">You are all caught up.</p> : <ul className="flex flex-col gap-2">{waiting.map(card)}</ul>}
      </section>
      <section aria-labelledby={`${ids}a`} className="flex flex-col gap-3">
        <h2 id={`${ids}a`} className="text-[14px] font-semibold">
          Answered <span className="font-normal text-muted-foreground tabular-nums">{answered.length}</span>
        </h2>
        <ul className="flex flex-col gap-2">{answered.map(card)}</ul>
      </section>
      <p className="text-[12.5px] text-muted-foreground">
        Invitations sit on the {calendars.find((c) => c.id === "invites")?.name ?? "Unanswered"} calendar with a dashed outline until you answer.
      </p>
    </div>
  );
}

export function BookingPagesPage({ pages, onToggle, onCopy, headingRef }: { pages: BookingPage[]; onToggle: (page: BookingPage, on: boolean) => void; onCopy: (page: BookingPage) => void; headingRef?: React.Ref<HTMLHeadingElement> }) {
  return (
    <div className="flex w-full max-w-[880px] flex-col gap-6 px-4 pt-6 pb-10 sm:px-6">
      <PageHeader title="Booking pages" lead="Links people use to grab time with you. They only offer hours that are free on your Metro desk, Stories and deadlines, and Deep work calendars." headingRef={headingRef} />
      <ul className="flex flex-col gap-2">
        {pages.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[14px] font-medium">{p.title}</span>
              <span className="text-[12.5px] text-muted-foreground tabular-nums">
                {p.minutes} min · {p.window}
              </span>
              <span className="truncate text-[12.5px] text-muted-foreground">ridgeline.example/{p.slug}</span>
            </div>
            <div className="flex items-center gap-3 sm:flex-none">
              <span className="text-[12.5px] text-muted-foreground tabular-nums">{p.on ? (p.booked === 0 ? "Nothing booked yet" : `${p.booked} booked this week`) : "Turned off"}</span>
              <Button size="sm" variant="secondary" icon={glyph(ICON.copy, "size-3.5")} disabled={!p.on} onClick={() => onCopy(p)} aria-label={`Copy link to ${p.title}`}>
                Copy link
              </Button>
              <Switch checked={p.on} onCheckedChange={(on) => onToggle(p, on)} aria-label={`Take bookings on ${p.title}`} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
