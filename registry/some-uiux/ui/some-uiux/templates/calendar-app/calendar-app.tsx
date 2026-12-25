"use client";
/**
 * CalendarAppTemplate: a whole calendar app on the App Shell. Day, Week and Agenda are the Event Calendar (drag to
 * create, move and resize, keyboard throughout); Month is a grid of days beside a docked panel for the picked day, with
 * its open stretches you can hold for focus. Invitations answer in place, on the grid or on their own page; teammates'
 * calendars lay over yours from the sidebar; booking pages switch on and off.
 *
 * All data is in calendar-app-data.ts (a fictional newsroom). Replace it and the handlers with your calendar API.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Calendar } from "@/components/ui/some-uiux/calendar/calendar";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { EventCalendar, type CalendarView } from "@/components/ui/some-uiux/event-calendar/event-calendar";
import { ymdOf } from "@/components/ui/some-uiux/event-calendar/event-calendar-utils";
import { todayIn, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { BOOKING_PAGES, CALENDARS, EVENTS, ME, MY_CALENDARS, NOW, TEAMMATES, TIME_ZONE, personOf, type AppEvent, type BookingPage, type Rsvp } from "./calendar-app-data";
import { MonthView } from "./calendar-app-month";
import { BookingPagesPage, EventDetail, ICON, InvitationsPage, RSVP_WORD, glyph, lengthWords, shortDay, timeOf } from "./calendar-app-parts";

type Page = "calendar" | "invitations" | "booking";

export interface CalendarAppTemplateProps {
  /** Events to start with. Default: the sample newsroom week. */
  defaultEvents?: AppEvent[];
  /** Every change: a create, a move or resize, an answer, a focus hold, a delete or its undo. */
  onEventsChange?: (events: AppEvent[]) => void;
  /** An invitation was answered, on the grid, in the day panel or on the RSVPs page. */
  onRespond?: (event: AppEvent, rsvp: Exclude<Rsvp, "pending">) => void;
  defaultPage?: Page;
  defaultView?: CalendarView;
  /** IANA zone the app reads its clock in. Default "America/Denver", the sample's. */
  timeZone?: string;
  /** A pinned clock. Default: the sample's Wednesday morning. */
  now?: Date;
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": the page fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

export function CalendarAppTemplate(props: CalendarAppTemplateProps) {
  return (
    <ToastProvider>
      <CalendarApp {...props} />
    </ToastProvider>
  );
}

const subscribeNone = () => () => {};

function CalendarApp({ defaultEvents = EVENTS, onEventsChange, onRespond, defaultPage = "calendar", defaultView = "week", timeZone: tz = TIME_ZONE, now = NOW, layout = "page", embedded, labelPrefix, className }: CalendarAppTemplateProps) {
  const toast = useToast();
  const [page, setPage] = useState<Page>(defaultPage);
  const [view, setView] = useState<CalendarView>(defaultView);
  const [date, setDate] = useState<Date>(now);
  const [events, setEventsState] = useState<AppEvent[]>(defaultEvents);
  const [shown, setShown] = useState<Set<string>>(() => new Set([...MY_CALENDARS, "invites"]));
  const [openId, setOpenId] = useState<string | null>(null);
  const [pages, setPages] = useState<BookingPage[]>(BOOKING_PAGES);
  const [said, setSaid] = useState("");
  const [width, setWidth] = useState(0);
  const main = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const seq = useRef(0);
  const detailId = useId();
  const nextId = useId();
  /** Set by a view switch, so the switch in the newly shown view takes focus (the old one just unmounted). */
  const switched = useRef(false);
  /** Set by a page change from the sidebar, so the new page's heading takes focus. */
  const paged = useRef(false);
  // Times are words on the app's clock: paint them on the client only, so server and browser never disagree.
  const mounted = useSyncExternalStore(subscribeNone, () => true, () => false);

  const setEvents = (next: (all: AppEvent[]) => AppEvent[]) =>
    setEventsState((all) => {
      const out = next(all);
      onEventsChange?.(out);
      return out;
    });

  useLayoutEffect(() => {
    const el = main.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [mounted]);

  useEffect(() => {
    if (!switched.current) return;
    switched.current = false;
    main.current?.querySelector<HTMLElement>("[role=group][aria-label=View] [aria-pressed=true]")?.focus();
  }, [view]);

  // A page change from the sidebar or an invitation opened from its page: focus the new page's heading, or the
  // invitation's details when one opened.
  useEffect(() => {
    if (!paged.current) return;
    paged.current = false;
    (document.getElementById(detailId) ?? heading.current)?.focus();
  }, [page, detailId]);

  const changeView = (v: CalendarView) => {
    switched.current = true;
    setOpenId(null);
    setView(v);
  };

  /** A stable place for focus when the thing holding it goes away: the week's time grid, else its Today button. */
  const focusCalendar = () =>
    requestAnimationFrame(() => {
      const root = main.current;
      (root?.querySelector<HTMLElement>("[aria-roledescription='time grid']") ?? root?.querySelector<HTMLElement>("[data-focus='plan']") ?? [...(root?.querySelectorAll<HTMLElement>("button") ?? [])].find((b) => b.textContent === "Today"))?.focus();
    });

  const visible = useMemo(() => events.filter((e) => shown.has(e.calendarId ?? "") && e.rsvp !== "no"), [events, shown]);
  const waiting = events.filter((e) => e.rsvp === "pending").length;

  const answer = (ev: AppEvent, rsvp: Exclude<Rsvp, "pending">) => {
    setEvents((all) => all.map((e) => (e.id === ev.id ? { ...e, rsvp, tentative: false, calendarId: "desk" } : e)));
    // An accepted invitation lands on Metro desk: show that calendar, or the event (and the focus inside its details) would vanish.
    if (rsvp !== "no") setShown((s) => (s.has("desk") ? s : new Set(s).add("desk")));
    onRespond?.(ev, rsvp);
    const msg = `${RSVP_WORD[rsvp]}: ${ev.title}. ${personOf(ev.organizer)?.name ?? "The organizer"} will hear back.`;
    setSaid(msg);
    toast({ title: msg, tone: "success", action: { label: "Undo", onClick: () => setEvents((all) => all.map((e) => (e.id === ev.id ? { ...e, rsvp: ev.rsvp, tentative: ev.tentative, calendarId: ev.calendarId } : e))) } });
  };

  const remove = (ev: AppEvent) => {
    const at = events.findIndex((e) => e.id === ev.id);
    setEvents((all) => all.filter((e) => e.id !== ev.id));
    setOpenId(null);
    setSaid(`Deleted ${ev.title}.`);
    toast({
      title: `Deleted ${ev.title}`,
      tone: "success",
      duration: 6000,
      action: {
        label: "Undo",
        onClick: () =>
          setEvents((all) => {
            const next = [...all];
            next.splice(Math.min(at, next.length), 0, ev);
            return next;
          }),
      },
    });
  };

  const hold = (start: Date, end: Date) => {
    const id = `focus-${++seq.current}`;
    setEvents((all) => [...all, { id, title: "Deep work", calendarId: "focus", start, end }]);
    setShown((s) => new Set(s).add("focus"));
    toast({ title: `Held ${timeOf(start, tz)} to ${timeOf(end, tz)} for focus`, tone: "success", action: { label: "Undo", onClick: () => setEvents((all) => all.filter((e) => e.id !== id)) } });
    return id;
  };

  const toggle = (id: string, on: boolean) =>
    setShown((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const go = (p: Page) => {
    paged.current = true;
    setOpenId(null);
    setPage(p);
  };

  // The next thing on your own calendars, for the side panel.
  const next = visible.filter((e) => !e.owner && !e.allDay && e.start > now).sort((a, b) => a.start.getTime() - b.start.getTime())[0];
  const narrow = width > 0 && width < 640;
  const wide = width >= 1120;

  const NAV: SidebarNode[] = [
    { id: "calendar", label: "Calendar", href: "#/calendar", icon: glyph(ICON.calendar) },
    { id: "invitations", label: "RSVPs", href: "#/invitations", icon: glyph(ICON.inbox), count: waiting || undefined },
    { id: "booking", label: "Booking pages", href: "#/booking", icon: glyph(ICON.link) },
  ];
  const titles: Record<Page, string> = { calendar: "Calendar", invitations: "RSVPs", booking: "Booking pages" };

  // Hash links in the demo switch pages instead of leaving the page.
  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  const swatch = (color: string) => <span aria-hidden="true" className="size-2.5 flex-none rounded-[3px]" style={{ background: color }} />;
  const toggles = (ids: string[]) =>
    ids.map((id) => {
      const c = CALENDARS.find((x) => x.id === id)!;
      return (
        <Checkbox
          key={id}
          size="sm"
          checked={shown.has(id)}
          onChange={(e) => toggle(id, e.currentTarget.checked)}
          label={
            <span className="flex min-w-0 items-center gap-2">
              {swatch(c.color)}
              <span className="truncate">{c.name}</span>
            </span>
          }
        />
      );
    });

  const ymd = ymdOf(date, tz);
  const miniValue = useMemo(() => ({ from: new Date(ymd.y, ymd.m - 1, ymd.d) }), [ymd.y, ymd.m, ymd.d]);

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={236}
        workspaces={[{ id: "ridgeline", name: "Ridgeline Courier", description: "Metro desk" }]}
        workspace="ridgeline"
        nav={NAV}
        active={page}
        onSelect={(n) => n.href && go(n.id as Page)}
        onHome={() => go("calendar")}
        breadcrumb={[{ label: "Ridgeline Courier", href: "#/calendar" }, { label: titles[page] }]}
        sidebarFooter={
          <div className="flex flex-col gap-4 px-1 pb-1">
            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className="mb-2 text-[12px] font-medium text-muted-foreground">Your calendars</legend>
              {toggles(MY_CALENDARS)}
            </fieldset>
            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className="mb-2 text-[12px] font-medium text-muted-foreground">Lay a teammate over</legend>
              {toggles(TEAMMATES)}
            </fieldset>
          </div>
        }
        user={<UserMenu user={{ name: personOf(ME)!.name, email: personOf(ME)!.email }} items={[{ id: "booking", label: "Booking pages" }]} onSelect={() => go("booking")} onSignOut={() => toast({ title: "Signed out of the demo", description: "Nothing happened: this is a preview." })} sheet="never" />}
      >
        <div ref={main} className="@container min-w-0">
          {!mounted ? (
            <div className="h-[640px]" aria-busy="true" />
          ) : page === "invitations" ? (
            <InvitationsPage
              events={events}
              calendars={CALENDARS}
              timeZone={tz}
              onAnswer={answer}
              headingRef={heading}
              onOpen={(ev) => {
                paged.current = true;
                setDate(ev.start);
                setView("month");
                setOpenId(ev.id);
                setPage("calendar");
              }}
            />
          ) : page === "booking" ? (
            <BookingPagesPage
              pages={pages}
              headingRef={heading}
              onToggle={(p, on) => {
                setPages((all) => all.map((x) => (x.id === p.id ? { ...x, on } : x)));
                toast({ title: on ? `${p.title} is open for booking` : `${p.title} is closed`, description: on ? undefined : "The link shows that no times are offered." });
              }}
              onCopy={(p) => {
                void navigator.clipboard?.writeText(`https://ridgeline.example/${p.slug}`).catch(() => undefined);
                toast({ title: "Link copied", description: `ridgeline.example/${p.slug}`, tone: "success" });
              }}
            />
          ) : (
            <div className="flex w-full flex-col gap-4 px-4 pt-5 pb-10 sm:px-6">
              <h1 ref={heading} tabIndex={-1} className="sr-only">
                Calendar
              </h1>
              {view === "month" ? (
                <MonthView
                  events={visible}
                  calendars={CALENDARS}
                  timeZone={tz}
                  now={now}
                  date={date}
                  onDateChange={setDate}
                  onViewChange={changeView}
                  openId={openId}
                  onOpenChange={setOpenId}
                  onAnswer={answer}
                  onDelete={remove}
                  onHold={hold}
                  narrow={narrow}
                  detailId={detailId}
                />
              ) : (
                <div className={cn("flex min-w-0 flex-col gap-4", wide && "flex-row")}>
                  <div className="min-w-0 flex-1">
                    <EventCalendar
                      events={visible}
                      calendars={CALENDARS}
                      view={view}
                      onViewChange={(v) => {
                        if (v === "month") changeView(v);
                        else setView(v);
                      }}
                      date={date}
                      onDateChange={setDate}
                      timeZone={tz}
                      locale="en-US"
                      now={now}
                      height={620}
                      scrollToHour={7.5}
                      onCreate={(draft, source) => {
                        const id = `new-${++seq.current}`;
                        const calendarId = draft.calendarId && MY_CALENDARS.includes(draft.calendarId) ? draft.calendarId : "desk";
                        setEvents((all) => [...all, { id, title: draft.title.trim() || "New event", start: draft.start, end: draft.end, allDay: draft.allDay, calendarId }]);
                        // A new event on a hidden calendar would not appear: show that calendar.
                        setShown((s) => (s.has(calendarId) ? s : new Set(s).add(calendarId)));
                        setSaid(`Added ${draft.title.trim() || "New event"}, ${shortDay(draft.start, tz)} at ${timeOf(draft.start, tz)}${source === "keyboard" ? "" : "."}`);
                      }}
                      onEventChange={(ev, nextTime) => {
                        setEvents((all) => all.map((e) => (e.id === ev.id ? { ...e, ...nextTime } : e)));
                      }}
                      renderDetail={(ev, close) => {
                        const full = events.find((e) => e.id === ev.id) ?? (ev as AppEvent);
                        const shut = () => {
                          close();
                          requestAnimationFrame(() => main.current?.querySelector<HTMLElement>(`[data-ev="${CSS.escape(ev.id)}"]`)?.focus());
                        };
                        return (
                          <div
                            onKeyDown={(e) => {
                              if (e.key !== "Escape") return;
                              e.stopPropagation();
                              shut();
                            }}
                          >
                            <EventDetail
                              event={full}
                              events={events}
                              calendars={CALENDARS}
                              timeZone={tz}
                              onAnswer={(x, r) => {
                                answer(x, r);
                                // Not going takes it off the week: the popover goes with it.
                                if (r === "no") {
                                  close();
                                  focusCalendar();
                                }
                              }}
                              onDelete={(x) => {
                                close();
                                remove(x);
                                focusCalendar();
                              }}
                              dismiss={{ label: "Close details", icon: "close", onClick: shut }}
                            />
                          </div>
                        );
                      }}
                    />
                  </div>
                  <aside aria-label="Week at a glance" className={cn("flex min-w-0 flex-col gap-4", wide ? "w-[296px] flex-none" : "@min-[600px]:flex-row @min-[600px]:items-start")}>
                    <div className="flex-none self-start rounded-xl border border-border bg-card p-2">
                      <Calendar
                        mode="single"
                        value={miniValue}
                        today={todayIn(tz, now)}
                        onValueChange={(v) => setDate(zonedInstant(tz, v.from.getFullYear(), v.from.getMonth() + 1, v.from.getDate(), 12))}
                      />
                    </div>
                    <section aria-labelledby={nextId} className={cn("flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card p-4", !wide && "@min-[600px]:flex-1")}>
                      <h2 id={nextId} className="text-[12px] font-medium text-muted-foreground">
                        Up next
                      </h2>
                      {next ? (
                        <>
                          <p className="text-[14px] font-medium [overflow-wrap:anywhere]">{next.title}</p>
                          <p className="text-[12.5px] text-muted-foreground tabular-nums">
                            {timeOf(next.start, tz)}, in {lengthWords(next.start.getTime() - now.getTime())}
                            {next.location ? ` · ${next.location}` : ""}
                          </p>
                          {next.call && (
                            <a href={next.call} target="_blank" rel="noreferrer" className={cn("mt-1 flex items-center gap-2 self-start rounded text-[13px] font-medium text-primary underline-offset-2 hover:underline", focusRing)}>
                              {glyph(ICON.video, "size-3.5")}
                              Join the call
                            </a>
                          )}
                        </>
                      ) : (
                        <p className="text-[13px] text-muted-foreground">Nothing else coming up on your calendars.</p>
                      )}
                      {waiting > 0 && (
                        <button type="button" onClick={() => go("invitations")} className={cn("mt-2 self-start rounded text-[12.5px] font-medium text-primary underline-offset-2 hover:underline", focusRing)}>
                          {waiting === 1 ? "1 invitation waits for an answer" : `${waiting} invitations wait for an answer`}
                        </button>
                      )}
                    </section>
                  </aside>
                </div>
              )}
              <p role="status" aria-live="polite" className="sr-only">
                {said}
              </p>
            </div>
          )}
        </div>
      </AppShell>
    </div>
  );
}

export default CalendarAppTemplate;
