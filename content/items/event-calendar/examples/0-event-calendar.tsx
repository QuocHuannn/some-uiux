"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { EventCalendar, type CalendarEvent, type CalendarSource, type CalendarView, type EventStatus } from "@/components/ui/some-uiux/event-calendar/event-calendar";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { localZone, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

const subscribeNone = () => () => {};

export const title = "Event Calendar";

const CALENDARS: CalendarSource[] = [
  { id: "meetings", name: "Meetings", color: "var(--color-teal-500, #14b8a6)" },
  { id: "tasks", name: "Agent tasks", color: "var(--color-fuchsia-500, #d946ef)" },
  { id: "runs", name: "Scheduled runs", color: "var(--color-indigo-500)" },
];
const AGENTS = ["evals-nightly", "triage-bot", "release-notes", "memory-bot", "digest-bot"];

/** The week of Mon Nov 16 2026, built on the viewer's clock. "Now" is pinned to Wed Nov 18, 10:20, so the demo reads the same every day. */
function build(tz: string): CalendarEvent[] {
  const at = (day: number, hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return zonedInstant(tz, 2026, 11, 16 + day, h, m);
  };
  const ev = (id: string, day: number, from: string, to: string, e: Partial<CalendarEvent> & { title: string }): CalendarEvent => ({ id, start: at(day, from), end: at(day, to), ...e });
  const run = (status: EventStatus, extra: Partial<CalendarEvent> = {}) => ({ kind: "run", status, ...extra });
  const nightly = (day: number, status: EventStatus): CalendarEvent => ev(`n${day}`, day, "02:00", "03:00", { title: "Nightly evals", calendarId: "runs", agent: "evals-nightly", cron: "0 2 * * *", ...run(status, status === "done" ? { durationMs: 41 * 60_000, cost: 0.84 } : {}) });
  const triage = (day: number, status: EventStatus): CalendarEvent => ev(`t${day}`, day, "07:00", "07:30", { title: "Triage inbox", calendarId: "tasks", agent: "triage-bot", cron: "0 7 * * 1-5", ...run(status) });
  return [
    nightly(0, "done"),
    nightly(1, "failed"),
    nightly(2, "done"),
    nightly(3, "scheduled"),
    nightly(4, "scheduled"),
    nightly(5, "scheduled"),
    nightly(6, "scheduled"),
    triage(0, "done"),
    triage(1, "done"),
    triage(2, "done"),
    triage(3, "scheduled"),
    triage(4, "scheduled"),
    ...[0, 1, 2, 3, 4].map((day) => ev(`s${day}`, day, "09:00", "09:30", { title: "Stand-up", kind: "meeting", calendarId: "meetings" })),
    ev("m1", 0, "10:00", "11:00", { title: "Weekly sync", kind: "meeting", calendarId: "meetings" }),
    ev("e1", 0, "14:00", "15:30", { title: "Eval suite: support-triage", calendarId: "runs", agent: "evals-nightly", ...run("done", { durationMs: 82 * 60_000, cost: 1.06 }) }),
    ev("m2", 1, "11:00", "11:30", { title: "1:1 with Linh", kind: "meeting", calendarId: "meetings" }),
    ev("m8", 1, "14:00", "15:00", { title: "Budget for next year", kind: "meeting", calendarId: "meetings" }),
    ev("r1", 2, "10:00", "11:30", { title: "Draft release notes", calendarId: "tasks", agent: "release-notes", ...run("running") }),
    ev("m3", 2, "10:00", "11:00", { title: "Design review", kind: "meeting", calendarId: "meetings" }),
    ev("r3", 2, "14:00", "14:30", { title: "Triage follow-ups", calendarId: "tasks", agent: "triage-bot", ...run("scheduled") }),
    ev("m4", 3, "11:00", "12:00", { title: "Retro", kind: "meeting", calendarId: "meetings" }),
    ev("r2", 3, "13:00", "14:00", { title: "Summarize merged PRs", calendarId: "tasks", agent: "release-notes", ...run("scheduled") }),
    ev("m5", 3, "16:00", "16:30", { title: "Release cut", kind: "deadline", calendarId: "meetings" }),
    ev("m6", 4, "15:00", "16:00", { title: "Demo to customers", kind: "meeting", calendarId: "meetings" }),
    { id: "off", title: "Company offsite", kind: "meeting", allDay: true, calendarId: "meetings", start: at(4, "00:00"), end: at(5, "00:00") },
    ev("m7", 5, "10:00", "10:30", { title: "On-call handoff", kind: "meeting", calendarId: "meetings" }),
    ev("b1", 5, "12:00", "12:30", { title: "Back up agent memory", calendarId: "tasks", agent: "memory-bot", ...run("scheduled") }),
    ev("w1", 6, "09:00", "09:30", { title: "Weekly digest", calendarId: "tasks", agent: "digest-bot", ...run("scheduled") }),
  ];
}

type Density = "chips" | "dots";
type Snap = "5" | "10" | "15" | "30";

export default function EventCalendarExample() {
  // Some engines still report the legacy id "Asia/Saigon" for Ho Chi Minh City.
  const tz = useMemo(() => localZone().replace("Asia/Saigon", "Asia/Ho_Chi_Minh"), []);
  const now = useMemo(() => zonedInstant(tz, 2026, 11, 18, 10, 20), [tz]);
  const [events, setEvents] = useState<CalendarEvent[]>(() => build(tz));
  const [view, setView] = useState<CalendarView>("week");
  const [density, setDensity] = useState<Density>("chips");
  const [snap, setSnap] = useState<Snap>("15");
  // Times depend on the viewer's zone, so the calendar paints on the client only.
  const mounted = useSyncExternalStore(subscribeNone, () => true, () => false);

  return (
    <>
      <div className="w-full">
        {mounted ? <EventCalendar
          events={events}
          view={view}
          onViewChange={setView}
          monthDensity={density}
          snap={Number(snap) as 5 | 10 | 15 | 30}
          calendars={CALENDARS}
          agents={AGENTS}
          now={now}
          height={560}
          scrollToHour={8}
          timeZone={tz}
          onEventChange={(event, next) => setEvents((all) => all.map((e) => (e.id === event.id ? { ...e, ...next } : e)))}
          onCreate={(draft) => setEvents((all) => [...all, { id: `new-${all.length}`, ...draft, kind: draft.agent ? "run" : "meeting", status: draft.agent ? "scheduled" : undefined }])}
          onEventUpdate={(event, draft) => setEvents((all) => all.map((e) => (e.id === event.id ? { ...e, ...draft } : e)))}
          onEventDuplicate={(event) => setEvents((all) => [...all, { ...event, id: `copy-${all.length}`, title: `${event.title} (copy)` }])}
          onEventDelete={(event) => setEvents((all) => all.filter((e) => e.id !== event.id))}
          onEventRestore={(event) => setEvents((all) => [...all, event])}
          onRunNow={(event) => setEvents((all) => all.map((e) => (e.id === event.id ? { ...e, status: "running" } : e)))}
          onOpenTrace={() => undefined}
        /> : <div style={{ height: 596 }} />}
        <p className="mt-3 text-[12.5px] text-muted-foreground">Drag an upcoming run (finished ones are locked), or drag across empty time to book one.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="View">
            <SegmentedControl
              aria-label="View"
              size="sm"
              value={view}
              onValueChange={(v) => setView(v as CalendarView)}
              options={[
                { value: "week", label: "Week" },
                { value: "day", label: "Day" },
                { value: "month", label: "Month" },
                { value: "agenda", label: "Agenda" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Month shows">
            <SegmentedControl
              aria-label="Month shows"
              size="sm"
              value={density}
              onValueChange={(v) => setDensity(v as Density)}
              options={[
                { value: "chips", label: "Chips" },
                { value: "dots", label: "Dots" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Snap">
            <SegmentedControl
              aria-label="Snap"
              size="sm"
              value={snap}
              onValueChange={(v) => setSnap(v as Snap)}
              options={(["5", "10", "15", "30"] as const).map((v) => ({ value: v, label: v }))}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
