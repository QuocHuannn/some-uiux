"use client";
/**
 * Smart Scheduler: choosing a meeting time, in one card. A plain sentence ("45 min with Kofi and Ingrid on Thursday or
 * Friday afternoon") is read into chips (length, people, days, part of the day), then up to three times come back
 * ranked against every attendee's calendar. Each time says why it ranks where it does and what it is on each guest's own clock;
 * pointing at or choosing one moves a band across everyone's day below, so the free and busy blocks it lands between
 * are plain to see, with tentative holds dashed. Draft the invite, adjust the title and note, copy the call link and
 * send.
 *
 * readRequest and rankTimes are yours (a model call with structured output, and a free/busy query); without them the
 * exported reference parser and slot finder run on sample calendars. With the sample it plays one quiet search and
 * previews each time once when it first comes on screen; any press, key or focus inside the card ends that for good.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { CopyButton } from "../copy-button/copy-button";
import { Input } from "../input";
import { Textarea } from "../textarea";
import { ShimmerText } from "../text-animation/shimmer-text";
import {
  SAMPLE_DIRECTORY,
  SAMPLE_ORGANIZER,
  SAMPLE_QUERY,
  SAMPLE_VIDEO_LINK,
  clock,
  clockRange,
  durationLabel,
  rankSampleTimes,
  firstName,
  hourLabel,
  nameList,
  readSampleRequest,
  type CalendarEvent,
  type InvitePayload,
  type ScheduleRequest,
  type SchedulerPerson,
  type SlotOption,
} from "./smart-scheduler-data";

export type { CalendarEvent, InvitePayload, ScheduleDay, ScheduleRequest, SchedulerPerson, SlotClash, SlotOption } from "./smart-scheduler-data";
export { clockRange, rankSampleTimes, readSampleRequest } from "./smart-scheduler-data";

export interface SmartSchedulerProps {
  defaultQuery?: string;
  placeholder?: string;
  /** Who sends the invite; shown as You. */
  organizer?: SchedulerPerson;
  /** Everyone the sample reader recognises by first name; the card also takes names and local clocks from here. */
  directory?: SchedulerPerson[];
  /** Your reader (a model call with structured output, say). An Error you throw is printed under the field; starting another search aborts the signal. */
  readRequest?: (query: string, signal: AbortSignal) => Promise<ScheduleRequest>;
  /** Your ranking over real free/busy data, strongest first; the card keeps three, and an empty list means nothing fits. Each option brings every attendee's events for its day. */
  rankTimes?: (request: ScheduleRequest, signal: AbortSignal) => Promise<SlotOption[]>;
  /** Fires as the draft opens: make the real call link here and hand it back as videoLink. */
  onDraft?: (slot: SlotOption) => void;
  /** Delivers the invite. If it rejects, the draft stays with the message and Try again; without it nothing leaves the page. */
  sendInvite?: (invite: InvitePayload, signal: AbortSignal) => Promise<void>;
  videoLink?: string;
  /** Names the organizer's clock beside times: "Lisbon time". Left out beside your own data, nothing is named. */
  timeZoneLabel?: string;
  /** One quiet search and preview when first on screen. Default on for the sample without readRequest, rankTimes and sendInvite; never under reduced motion. */
  autoPlay?: boolean;
  className?: string;
}

type Phase = "idle" | "reading" | "finding" | "results" | "none" | "draft" | "sending" | "sent";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Glyph = {
  search: (
    <svg {...S}>
      <circle cx="7" cy="7" r="4.25" />
      <path d="m10.25 10.25 3 3" />
    </svg>
  ),
  clock: (
    <svg {...S}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 5v3.25l2 1.25" />
    </svg>
  ),
  days: (
    <svg {...S}>
      <rect x="2.5" y="3.5" width="11" height="10" rx="1.75" />
      <path d="M2.5 6.75h11M5.5 2.25v2.5M10.5 2.25v2.5" />
    </svg>
  ),
  sun: (
    <svg {...S}>
      <circle cx="8" cy="8" r="2.75" />
      <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" />
    </svg>
  ),
  video: (
    <svg {...S}>
      <rect x="1.75" y="4" width="9" height="8" rx="1.75" />
      <path d="m10.75 7 3.5-2v6l-3.5-2" />
    </svg>
  ),
  ok: (
    <svg {...S} className="size-3.5 flex-none">
      <circle cx="8" cy="8" r="6.25" />
      <path d="m5.4 8.2 1.8 1.8 3.4-3.6" />
    </svg>
  ),
  warn: (
    <svg {...S} className="size-3.5 flex-none">
      <path d="M8 1.9 14.6 13.6H1.4Z" />
      <path d="M8 6.4v3M8 11.6v.1" />
    </svg>
  ),
  back: (
    <svg {...S}>
      <path d="M9.5 3.5 5 8l4.5 4.5" />
    </svg>
  ),
  sent: (
    <svg {...S} className="size-[18px]">
      <path className="su-m-stroke" pathLength={1} d="m4 8.4 2.6 2.6L12 5.4" />
    </svg>
  ),
};

/** Whole hours inside a window for the axis, at most five of them. */
function axisTicks(from: number, to: number): number[] {
  const first = Math.ceil(from / 60) * 60;
  const step = (to - first) / 60 > 4 ? 120 : 60;
  const out: number[] = [];
  for (let t = first; t <= to; t += step) out.push(t);
  return out;
}

/** Wait before the next step of the sample preview, in order. */
const SCRIPT = [900, 1700, 1400, 1400];

const YOU: SchedulerPerson = { id: "you", name: "You" };

export function SmartScheduler(props: SmartSchedulerProps) {
  // The sample team meets when no data is given. Your own requests are read and ranked only by your handlers.
  const data = orSample(props, { defaultQuery: SAMPLE_QUERY, organizer: SAMPLE_ORGANIZER, directory: SAMPLE_DIRECTORY, videoLink: SAMPLE_VIDEO_LINK });
  return <SmartSchedulerView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function SmartSchedulerView({ data, sample }: { data: SmartSchedulerProps; sample: boolean }) {
  const {
    defaultQuery = "",
    placeholder = "Who, how long, and roughly when",
    organizer = YOU,
    directory = NONE,
    readRequest,
    rankTimes,
    onDraft,
    sendInvite,
    videoLink = "",
    timeZoneLabel = sample ? "Lisbon time" : "",
    autoPlay,
    className,
  } = data;
  const uid = useId();
  const [query, setQuery] = useState(defaultQuery);
  const [phase, setPhase] = useState<Phase>("idle");
  const [request, setRequest] = useState<ScheduleRequest | null>(null);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [sendError, setSendError] = useState("");
  const [say, setSay] = useState("");
  const [playing, setPlaying] = useState(true);
  const [step, setStep] = useState(0);
  // Bumped per search so the chips replay their entrance for a new reading.
  const [runs, setRuns] = useState(0);

  const root = useRef<HTMLElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const titleRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);
  const pendingFocus = useRef<"option" | "title" | "sent" | null>(null);
  const searchCtl = useRef<AbortController | null>(null);
  const sendCtl = useRef<AbortController | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const searchId = useRef(0);

  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const simulated = !readRequest && !rankTimes && !sendInvite;
  const canSearch = sample || (!!readRequest && !!rankTimes);
  const live = canSearch && (autoPlay ?? (sample && simulated)) && playing && !reduced && inView && visible;

  useEffect(() => {
    const ts = timers.current;
    return () => {
      // A request that is read after the card has gone looks for no times.
      searchId.current += 1;
      searchCtl.current?.abort();
      sendCtl.current?.abort();
      ts.forEach(clearTimeout);
      ts.clear();
    };
  }, []);

  useLayoutEffect(() => {
    const f = pendingFocus.current;
    if (!f) return;
    pendingFocus.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && !root.current?.contains(active)) return;
    if (f === "option") optionRefs.current[selected]?.focus();
    else if (f === "title") titleRef.current?.focus();
    else sentRef.current?.focus();
  });

  const wait = (ms: number, signal: AbortSignal) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const t = setTimeout(() => {
      timers.current.delete(t);
      resolve();
    }, ms);
    timers.current.add(t);
    signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    return promise;
  };

  const person = (id: string): SchedulerPerson => (id === organizer.id ? organizer : (directory.find((p) => p.id === id) ?? { id, name: id }));
  const guests = request ? request.guests.map(person) : [];

  const search = async (auto = false) => {
    const text = query.trim();
    if (!canSearch) return;
    if (!text) {
      setError("Describe the meeting first: who, how long and roughly when.");
      return;
    }
    const mine = ++searchId.current;
    searchCtl.current?.abort();
    // An invite still sending belongs to the old results: a new search abandons it.
    sendCtl.current?.abort();
    const c = new AbortController();
    searchCtl.current = c;
    setError("");
    setSendError("");
    setHovered(null);
    setPhase("reading");
    if (!auto) setSay("Reading the request.");
    try {
      const req = readRequest ? await readRequest(text, c.signal) : (await wait(reduced ? 120 : 650, c.signal), readSampleRequest(text, directory));
      if (mine !== searchId.current) return;
      setRequest(req);
      setRuns((n) => n + 1);
      setPhase("finding");
      const found = rankTimes ? await rankTimes(req, c.signal) : (await wait(reduced ? 120 : 750, c.signal), rankSampleTimes(req, { organizerId: organizer.id, directory }));
      if (mine !== searchId.current) return;
      const top = found.slice(0, 3);
      setSlots(top);
      setSelected(0);
      setPhase(top.length ? "results" : "none");
      if (!auto) {
        const names = nameList(req.guests.map((id) => firstName(person(id))));
        setSay(
          `Read as ${durationLabel(req.minutes).replace("min", "minutes")} with ${names}, ${req.days.label}, ${req.hours.label.toLowerCase()}. ` +
            (top.length ? `${top.length === 1 ? "1 time fits" : `${top.length} times fit`}; the best is ${top[0]!.day.label}, ${clockRange(top[0]!.start, top[0]!.end)}.` : "No time works for everyone."),
        );
      }
    } catch (e) {
      if (mine !== searchId.current || c.signal.aborted) return;
      setPhase(request && slots.length ? "results" : "idle");
      setError(e instanceof Error && e.message ? e.message : "That request could not be read.");
    }
  };

  const openDraft = (index = selected) => {
    const slot = slots[index];
    if (!slot || !request) return;
    setSelected(index);
    setTitle(`${durationLabel(request.minutes)} with ${nameList(guests.map(firstName))}`);
    setSendError("");
    setPhase("draft");
    pendingFocus.current = "title";
    onDraft?.(slot);
    setSay(`Draft invite for ${slot.day.label}, ${clockRange(slot.start, slot.end)}.`);
  };

  const backToTimes = () => {
    sendCtl.current?.abort();
    setPhase("results");
    pendingFocus.current = "option";
  };

  const send = async () => {
    const slot = slots[selected];
    if (!slot || phase === "sending") return;
    const invite: InvitePayload = { title: title.trim() || "Meeting", slot, organizer, guests, videoLink, note: note.trim() };
    sendCtl.current?.abort();
    const c = new AbortController();
    sendCtl.current = c;
    setPhase("sending");
    setSendError("");
    try {
      if (sendInvite) await sendInvite(invite, c.signal);
      else await wait(reduced ? 150 : 900, c.signal);
      if (c.signal.aborted) return;
      setPhase("sent");
      pendingFocus.current = "sent";
      setSay(`Invite sent to ${nameList(guests.map(firstName))} for ${slot.day.label}, ${clockRange(slot.start, slot.end)}.${sendInvite ? "" : " Simulated: nothing was sent."}`);
    } catch (e) {
      if (c.signal.aborted) return;
      setPhase("draft");
      setSendError(e instanceof Error && e.message ? e.message : "The invite did not go out.");
    }
  };

  const stopScript = () => {
    if (playing) setPlaying(false);
  };

  // The sample preview: one search, then each time in turn, then back to the best one.
  useEffect(() => {
    if (!live || step >= SCRIPT.length) return;
    const t = setTimeout(() => {
      if (step === 0) void search(true);
      else setSelected(step === 3 ? 0 : step);
      setStep((n) => n + 1);
      if (step === SCRIPT.length - 1) setPlaying(false);
    }, SCRIPT[step]);
    return () => clearTimeout(t);
    // search reads the latest query through state of this render, which is what the script wants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, step]);

  const optionKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = slots.length;
    const to = { ArrowDown: (i + 1) % n, ArrowRight: (i + 1) % n, ArrowUp: (i - 1 + n) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setSelected(to);
    optionRefs.current[to]?.focus();
  };

  const shown = slots[hovered ?? selected] ?? slots[0];
  const busyPhase = phase === "reading" || phase === "finding";
  const chips: { key: string; icon: ReactNode; label: ReactNode; detail?: string }[] = request
    ? [
        { key: "len", icon: Glyph.clock, label: durationLabel(request.minutes) },
        {
          key: "who",
          icon: (
            <span className="flex -space-x-1.5">
              {guests.slice(0, 3).map((p) => (
                <Avatar key={p.id} label={p.name} src={p.avatar} size="xs" shape="circle" ring decorative />
              ))}
            </span>
          ),
          label: nameList(guests.map(firstName)),
        },
        { key: "days", icon: Glyph.days, label: request.days.list.length > 2 ? request.days.label : request.days.list.map((d) => d.label.split(", ")[0] + " " + d.label.split(" ").pop()).join(" or ") },
        { key: "when", icon: Glyph.sun, label: `${hourLabel(request.hours.from).replace(/ (AM|PM)$/, (request.hours.from >= 720) === (request.hours.to >= 720) ? "" : " $1")} to ${hourLabel(request.hours.to)}`, detail: request.hours.label },
      ]
    : [];

  /** One person's day across the window: busy blocks, with the chosen time as a band on top. */
  const dayRow = (id: string, slot: SlotOption, req: ScheduleRequest) => {
    const p = person(id);
    const span = req.hours.to - req.hours.from;
    const blocks = (slot.calendars[id] ?? []).filter((b) => b.end > req.hours.from && b.start < req.hours.to);
    const label = `${id === organizer.id ? "You" : p.name}: ${blocks.length ? blocks.map((b) => `${b.title}${b.hold ? " (tentative)" : ""} ${clockRange(Math.max(b.start, req.hours.from), Math.min(b.end, req.hours.to))}`).join(", ") : `free from ${hourLabel(req.hours.from)} to ${hourLabel(req.hours.to)}`}`;
    const pos = (b: CalendarEvent) => ({ left: `${((Math.max(b.start, req.hours.from) - req.hours.from) / span) * 100}%`, width: `${((Math.min(b.end, req.hours.to) - Math.max(b.start, req.hours.from)) / span) * 100}%` });
    return (
      <li key={id} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 @max-[420px]/sched:grid-cols-[2rem_minmax(0,1fr)]">
        <span className="flex min-w-0 items-center gap-2 text-[12.5px]">
          <Avatar label={p.name} src={p.avatar} size="xs" shape="circle" decorative />
          <span className="truncate @max-[420px]/sched:sr-only">{id === organizer.id ? "You" : firstName(p)}</span>
        </span>
        <span role="img" aria-label={label} className="relative block h-6 overflow-hidden rounded-md bg-muted/60">
          <span key={slot.day.id} className="absolute inset-0 animate-[su-smart-scheduler-fade_200ms_var(--su-ease-out)_both] motion-reduce:animate-none">
            {blocks.map((b, i) => (
              <span
                key={i}
                title={`${b.title}${b.hold ? " (tentative)" : ""}`}
                className={cn("absolute inset-y-1 rounded-[4px]", b.hold ? "border border-dashed border-amber-600/70 bg-amber-500/10 dark:border-amber-400/70" : "bg-foreground/20", slot.clashes.some((c) => c.who === id && c.event === b.title) && "bg-amber-500/25")}
                style={pos(b)}
              />
            ))}
          </span>
        </span>
      </li>
    );
  };

  const results = phase === "results" && request && shown && (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="text-[13.5px] font-semibold">{slots.length === 1 ? "1 time fits" : `${slots.length} times fit`}</h4>
        <span className="text-[12px] text-muted-foreground">{timeZoneLabel}</span>
      </div>
      <div role="radiogroup" aria-label="Suggested times" className="flex flex-col gap-1.5" onPointerLeave={() => setHovered(null)}>
        {slots.map((s, i) => {
          const on = i === selected;
          const locals = guests.filter((g) => g.zone && g.zone.offset !== 0).map((g) => `${clock(s.start + g.zone!.offset)} for ${firstName(g)}`);
          return (
            <button
              key={s.id}
              ref={(el) => {
                optionRefs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => setSelected(i)}
              onDoubleClick={() => openDraft(i)}
              onPointerEnter={() => setHovered(i)}
              onKeyDown={(e) => optionKey(e, i)}
              className={cn(
                "grid w-full cursor-pointer grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-2.5 rounded-xl border px-3 py-2.5 text-left transition-[border-color,background-color,box-shadow] duration-(--su-dur-fast)",
                on ? "border-foreground/70 bg-muted/40 shadow-[inset_0_0_0_1px_var(--foreground)]" : "border-border [@media(hover:hover)]:hover:bg-muted/30",
                focusRing,
              )}
            >
              <span className={cn("mt-0.5 grid size-5 place-items-center rounded-full text-[11px] font-semibold tabular-nums", on ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}>{i + 1}</span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[13.5px] [overflow-wrap:anywhere]">
                  <span className="font-semibold">{s.day.label}</span> <span className="tabular-nums">{clockRange(s.start, s.end)}</span>
                </span>
                <span className={cn("inline-flex items-start gap-1 text-[12.5px] leading-[1.4] [overflow-wrap:anywhere]", s.clashes.length ? STATE_TEXT.blocked : STATE_TEXT.finished)}>
                  <span className="mt-[2px]">{s.clashes.length ? Glyph.warn : Glyph.ok}</span>
                  {s.why}
                </span>
                {locals.length > 0 && <span className="text-[12px] text-muted-foreground tabular-nums [overflow-wrap:anywhere]">{locals.join(" · ")}</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-2 rounded-xl border border-border/80 p-3">
        <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
          <span className="font-medium">{shown.day.label}</span>
          <span className="text-muted-foreground tabular-nums">{clockRange(shown.start, shown.end)}</span>
        </div>
        <div className="relative">
          <ul className="flex flex-col gap-1.5" aria-label={`Everyone's ${shown.day.label}`}>
            {[...(organizer === YOU ? [] : [organizer.id]), ...request.guests].map((id) => dayRow(id, shown, request))}
          </ul>
          {/* The chosen time as one band across every row: fixed width, moved with a transform. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-[-3px] right-0 left-[6.25rem] @max-[420px]/sched:left-[2.75rem]">
            <span
              className={cn(
                "absolute inset-y-0 left-0 rounded-md border-2 transition-[transform,background-color,border-color] duration-[260ms] ease-(--su-ease-out) motion-reduce:transition-none",
                shown.clashes.length ? "border-amber-500/80 bg-amber-500/12 dark:border-amber-400/80" : "border-emerald-500/80 bg-emerald-500/12 dark:border-emerald-400/80",
              )}
              style={
                {
                  width: `${((shown.end - shown.start) / (request.hours.to - request.hours.from)) * 100}%`,
                  transform: `translateX(${((shown.start - request.hours.from) / (shown.end - shown.start)) * 100}%)`,
                } as CSSProperties
              }
            />
          </span>
        </div>
        <div aria-hidden="true" className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 @max-[420px]/sched:grid-cols-[2rem_minmax(0,1fr)]">
          <span />
          {/* Whole hours at their true places: every hour for short windows, every other hour for long ones. */}
          <span className="relative h-4 text-[11px] text-muted-foreground tabular-nums">
            {axisTicks(request.hours.from, request.hours.to).map((t, i, all) => (
              <span
                key={t}
                className={cn("absolute top-0 whitespace-nowrap", i === 0 ? "" : i === all.length - 1 && t === request.hours.to ? "-translate-x-full" : "-translate-x-1/2")}
                style={{ left: `${((t - request.hours.from) / (request.hours.to - request.hours.from)) * 100}%` }}
              >
                {hourLabel(t)}
              </span>
            ))}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] text-muted-foreground">Tentative holds are dashed.</span>
        <Button onClick={() => openDraft()}>Draft the invite</Button>
      </div>
    </div>
  );

  const slot = slots[selected];
  const draft = (phase === "draft" || phase === "sending") && slot && request && (
    <form
      aria-label="Draft invite"
      className="flex flex-col gap-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-title`} className="text-[12.5px] font-medium text-muted-foreground">
          Title
        </label>
        <Input ref={titleRef} id={`${uid}-title`} value={title} readOnly={phase === "sending"} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <ul className="flex flex-col gap-2.5 text-[13px]">
        <li className="flex items-start gap-2.5 [&_svg]:size-4">
          <span className="mt-0.5 text-muted-foreground">{Glyph.days}</span>
          <span className="tabular-nums [overflow-wrap:anywhere]">
            {slot.day.label} · {clockRange(slot.start, slot.end)} <span className="text-muted-foreground">{timeZoneLabel}</span>
          </span>
        </li>
        {videoLink && <li className="flex items-center gap-2.5 [&_svg]:size-4">
          <span className="text-muted-foreground">{Glyph.video}</span>
          <span className="min-w-0 flex-1 truncate font-mono text-[12.5px]" title={videoLink}>
            {videoLink}
          </span>
          <CopyButton value={`https://${videoLink.replace(/^https?:\/\//, "")}`} iconOnly variant="ghost" size="sm" label="Copy call link" />
        </li>}
        <li className="flex items-start gap-2.5">
          <span className="flex flex-none -space-x-1.5 pt-0.5">
            {guests.slice(0, 4).map((p) => (
              <Avatar key={p.id} label={p.name} src={p.avatar} size="xs" shape="circle" ring decorative />
            ))}
          </span>
          <span className="[overflow-wrap:anywhere]">
            {nameList(guests.map((g) => g.name))} <span className="text-muted-foreground">and you</span>
          </span>
        </li>
      </ul>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-note`} className="text-[12.5px] font-medium text-muted-foreground">
          Note <span className="font-normal">(optional)</span>
        </label>
        <Textarea id={`${uid}-note`} rows={2} value={note} readOnly={phase === "sending"} placeholder="An agenda or a link to read first" onChange={(e) => setNote(e.target.value)} />
      </div>
      {sendError && (
        <p role="alert" className="text-[12.5px] font-medium text-destructive [overflow-wrap:anywhere]">
          Not sent. {sendError}
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="ghost" icon={Glyph.back} onClick={backToTimes}>
          Other times
        </Button>
        <Button type="submit" loading={phase === "sending"} className="min-w-[7.5rem]">
          {sendError ? "Try again" : phase === "sending" ? "Sending" : `Send to ${guests.length === 1 ? "1 guest" : `${guests.length} guests`}`}
        </Button>
      </div>
    </form>
  );

  return (
    <section
      ref={root}
      aria-label="Find a meeting time"
      onPointerDownCapture={stopScript}
      onKeyDownCapture={stopScript}
      onFocusCapture={stopScript}
      onKeyDown={(e) => {
        if (e.key === "Escape" && (phase === "draft" || phase === "sending")) {
          e.preventDefault();
          backToTimes();
        }
      }}
      className={cn(
        "@container/sched w-full max-w-[600px] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <MotionStyle />
      <div className="flex flex-col gap-2.5 border-b border-border/80 p-3">
        <form
          role="search"
          aria-label="Describe the meeting"
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void search();
          }}
        >
          <label htmlFor={`${uid}-q`} className="sr-only">
            Describe the meeting
          </label>
          <Input
            id={`${uid}-q`}
            value={query}
            placeholder={placeholder}
            invalid={!!error}
            aria-describedby={error ? `${uid}-err` : undefined}
            onChange={(e) => {
              setQuery(e.target.value);
              if (error) setError("");
            }}
            className="min-w-0 flex-1"
          />
          {canSearch && <Button type="submit" loading={busyPhase} icon={Glyph.search} aria-label="Find a time" className="flex-none">
            <span className="@max-[400px]/sched:sr-only">Find a time</span>
          </Button>}
        </form>
        {error && (
          <p id={`${uid}-err`} role="alert" className="px-1 text-[12.5px] font-medium text-destructive [overflow-wrap:anywhere]">
            {error}
          </p>
        )}
        <ul aria-label="Read as" className="flex min-h-7 flex-wrap gap-1.5">
          {phase === "reading" ? (
            <li className="px-1 text-[12.5px]">
              <ShimmerText text="Reading the request" className="text-[12.5px]" />
            </li>
          ) : chips.length ? (
            chips.map((c, i) => (
              <li
                key={`${c.key}-${runs}`}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-muted/30 py-1 pr-2.5 pl-2 text-[12.5px] animate-[su-smart-scheduler-chip_220ms_var(--su-ease-out)_both] motion-reduce:animate-none [&_svg]:size-3.5 [&_svg]:text-muted-foreground"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {c.icon}
                <span className="truncate font-medium">{c.label}</span>
                {c.detail && <span className="truncate text-muted-foreground @max-[460px]/sched:hidden">· {c.detail}</span>}
              </li>
            ))
          ) : (
            <li className="px-1 text-[12.5px] text-muted-foreground">Length, people, days and part of the day show here.</li>
          )}
        </ul>
      </div>

      <div className="min-h-[24rem] p-4 @[480px]/sched:p-5">
        <div key={phase === "sending" ? "draft" : phase} className="h-full animate-[su-smart-scheduler-fade_180ms_var(--su-ease-out)_both] motion-reduce:animate-none">
          {phase === "idle" && (
            <div className="relative min-h-[22rem]">
              <div aria-hidden="true" className="flex flex-col gap-1.5 opacity-60">
                {[68, 54, 61].map((w, i) => (
                  <div key={i} className="flex flex-col gap-2 rounded-xl border border-border/70 px-3 py-3">
                    <span className="h-2.5 rounded bg-muted" style={{ width: `${w}%` }} />
                    <span className="h-2 w-1/3 rounded bg-muted" />
                  </div>
                ))}
                <div className="mt-2.5 flex flex-col gap-1.5 rounded-xl border border-border/70 p-3">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-6 rounded-md bg-muted/60" />
                  ))}
                </div>
              </div>
              <p className="absolute inset-0 grid place-items-center px-6 text-center text-[13px] text-muted-foreground">
                <span className="rounded-full bg-card px-3 py-1">Times that suit everyone appear here, best first.</span>
              </p>
            </div>
          )}
          {phase === "finding" && (
            <div className="grid min-h-[22rem] place-items-center text-[13px]">
              <ShimmerText text={`Checking ${request ? request.guests.length + 1 : ""} calendars`} className="text-[13px]" />
            </div>
          )}
          {phase === "reading" && <div className="min-h-[22rem]" />}
          {phase === "none" && (
            <div className="flex min-h-[22rem] flex-col items-center justify-center gap-1 px-6 text-center">
              <p className="text-[13.5px] font-medium">No time works for everyone</p>
              <p className="text-[12.5px] text-muted-foreground">Try more days, a shorter meeting or a wider part of the day.</p>
            </div>
          )}
          {results}
          {draft}
          {phase === "sent" && slot && (
            <div className="flex min-h-[22rem] flex-col items-center justify-center gap-1.5 px-6 text-center">
              <span data-su-m="draw" className="mb-1 grid size-9 place-items-center rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                {Glyph.sent}
              </span>
              <h4 ref={sentRef} tabIndex={-1} className={cn("rounded-[4px] text-[15px] font-semibold", focusRing)}>
                Invite sent
              </h4>
              <p className="text-[13px] text-muted-foreground tabular-nums [overflow-wrap:anywhere]">
                {title.trim() || "Meeting"} · {slot.day.label}, {clockRange(slot.start, slot.end)}
              </p>
              {!sendInvite && <p className="text-[12px] text-muted-foreground">Demo only: nothing was sent.</p>}
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => {
                  setPhase("results");
                  setNote("");
                  pendingFocus.current = "option";
                }}
              >
                Pick another time
              </Button>
            </div>
          )}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {say}
      </p>
    </section>
  );
}

export default SmartScheduler;
