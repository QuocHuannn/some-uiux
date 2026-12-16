"use client";
/** @registry part-of="template-team-directory" */
/**
 * The pieces of TeamDirectoryTemplate: icons, local clocks, where someone is today (on shift, off shift, on leave,
 * not started yet), the hub strip and the profile sheet with shift overlap and the Led by field.
 */
import { useId } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { HUBS, isoDay, type Hub, type Leave, type Person } from "./team-directory-data";

export const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const ICON = {
  people: "M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM1.5 13.5c.4-2.3 2.2-3.8 4.5-3.8s4.1 1.5 4.5 3.8M11 2.7a2.5 2.5 0 0 1 0 4.6M12.5 9.9c1.1.6 1.8 1.9 2 3.6",
  tree: "M6 2.5h4v3H6zM2 10.5h4v3H2zM10 10.5h4v3h-4zM8 5.5V8M4 10.5V8h8v2.5",
  leave: "M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5v3M10.5 2.5v3M6 10.2l1.4 1.3L10 9",
  search: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.5 10.5l3 3",
  shift: "M3 8.5l3 3 7-7",
  off: "M12.5 9.5A5 5 0 0 1 6.5 3.5a5 5 0 1 0 6 6z",
  away: "M2 12.5h12M4 12.5l2.5-7 3 4 2-2 2.5 5",
  soon: "M5 2.5h6M5 13.5h6M5.5 2.5c0 3 5 3 5 5.5s-5 2.5-5 5.5M10.5 2.5c0 1.5-1 2.3-2.5 3",
  copy: "M5.5 5.5h7v7h-7zM3.5 10.5v-7h7",
  phone: "M4 2.5h3l1 3-1.8 1.2a7 7 0 0 0 3.1 3.1L10.5 8l3 1v3a1.5 1.5 0 0 1-1.5 1.5A10 10 0 0 1 2.5 4 1.5 1.5 0 0 1 4 2.5z",
  check: "M3.5 8.5l3 3 6-7",
  close: "M4 4l8 8M12 4l-8 8",
  grip: "M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01",
};

/* ── Clocks ── */

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(key: string, tz: string, o: Intl.DateTimeFormatOptions, locale = "en-GB") {
  let f = cache.get(`${key}|${tz}`);
  if (!f) cache.set(`${key}|${tz}`, (f = new Intl.DateTimeFormat(locale, { timeZone: tz, ...o })));
  return f;
}
export const clock = (t: Date, tz: string) => fmt("c", tz, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(t);
/** Hour of the day as a fraction, on that zone's clock. */
export function hourAt(t: Date, tz: string) {
  const [h, m] = clock(t, tz).split(":").map(Number);
  return h! + m! / 60;
}
/** That zone's calendar date as an ISO string. */
export const isoAt = (t: Date, tz: string) => fmt("i", tz, { year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA").format(t);
export const shortDate = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(isoDay(iso)));
const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;
/** Offset of a zone from UTC in hours at that instant, from its full local date and time (right for +13 and +14 too). */
export function offsetOf(t: Date, tz: string) {
  const parts = fmt("o", tz, { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(t);
  const n = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((x) => x.type === type)!.value);
  const local = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"));
  return (local - Math.floor(t.getTime() / 60_000) * 60_000) / 3_600_000;
}

export const hubOf = (p: Person) => HUBS.find((h) => h.id === p.hub)!;

/* ── Where someone is ── */

export type Presence = { kind: "shift" | "off" | "leave" | "soon"; word: string };

export function presenceOf(p: Person, leave: Leave[], now: Date): Presence {
  const hub = hubOf(p);
  const today = isoAt(now, hub.timeZone);
  if (p.since > today) return { kind: "soon", word: `Joins ${shortDate(p.since)}` };
  const away = leave.find((l) => l.person === p.id && l.state === "approved" && l.from <= today && l.to >= today);
  if (away) return { kind: "leave", word: `${away.kind === "Annual leave" ? "On leave" : away.kind} until ${shortDate(away.to)}` };
  const h = hourAt(now, hub.timeZone);
  if (h >= hub.hours[0] && h < hub.hours[1]) return { kind: "shift", word: `On shift until ${pad(hub.hours[1])}` };
  return { kind: "off", word: `Off shift, back ${h < hub.hours[0] ? "at" : "tomorrow at"} ${pad(hub.hours[0])}` };
}

const PRESENCE_ICON = { shift: ICON.shift, off: ICON.off, leave: ICON.away, soon: ICON.soon } as const;
const PRESENCE_TEXT = { shift: STATE_TEXT.finished, off: STATE_TEXT.idle, leave: STATE_TEXT.blocked, soon: STATE_TEXT.busy } as const;

export function PresenceLabel({ presence, className }: { presence: Presence; className?: string }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5 text-[12.5px]", PRESENCE_TEXT[presence.kind], className)}>
      {glyph(PRESENCE_ICON[presence.kind], "size-3.5 flex-none")}
      <span className="truncate">{presence.word}</span>
    </span>
  );
}

export const onShiftCount = (hub: Hub, people: Person[], leave: Leave[], now: Date) => people.filter((p) => p.hub === hub.id && presenceOf(p, leave, now).kind === "shift").length;

/* ── Shift overlap ── */

/** Hours both shifts cover, in UTC, as [start, end] pieces on a 0–24 line. */
function utcSpan(hub: Hub, now: Date): [number, number][] {
  const off = offsetOf(now, hub.timeZone);
  const a = (((hub.hours[0] - off) % 24) + 24) % 24;
  const b = a + (hub.hours[1] - hub.hours[0]);
  return b <= 24 ? [[a, b]] : [[a, 24], [0, b - 24]];
}
export function overlapHours(a: Hub, b: Hub, now: Date) {
  let total = 0;
  for (const [x1, x2] of utcSpan(a, now)) for (const [y1, y2] of utcSpan(b, now)) total += Math.max(0, Math.min(x2, y2) - Math.max(x1, y1));
  return total;
}

function OverlapBar({ person, me, now }: { person: Person; me: Person; now: Date }) {
  const theirs = hubOf(person);
  const mine = hubOf(me);
  const both = overlapHours(theirs, mine, now);
  const nowUtc = now.getUTCHours() + now.getUTCMinutes() / 60;
  const row = (label: string, hub: Hub) => (
    <div className="flex items-center gap-2">
      <span className="w-12 flex-none truncate text-[11.5px] text-muted-foreground">{label}</span>
      <span className="relative h-2 flex-1 rounded-full bg-muted">
        {utcSpan(hub, now).map(([a, b]) => (
          <span key={a} className="absolute inset-y-0 rounded-full bg-primary/70" style={{ left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%` }} />
        ))}
        <span className="absolute -inset-y-1 w-px bg-foreground" style={{ left: `${(nowUtc / 24) * 100}%` }} />
      </span>
    </div>
  );
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-medium">Shift overlap</span>
        <span className="text-[12px] text-muted-foreground tabular-nums">{both === 0 ? "None shared" : `${both} h shared`}</span>
      </div>
      <p className="text-[12.5px] text-muted-foreground tabular-nums">
        {pad(theirs.hours[0])} to {pad(theirs.hours[1])} in {theirs.name}, {clock(now, theirs.timeZone)} there now
      </p>
      <div aria-hidden="true" className="flex flex-col gap-1.5">
        {row(person.name.split(" ")[0]!, theirs)}
        {person.id !== me.id && row("You", mine)}
        <div className="flex justify-between pl-14 text-[10.5px] text-muted-foreground tabular-nums">
          <span>0 UTC</span>
          <span>12</span>
          <span>24</span>
        </div>
      </div>
    </div>
  );
}

/* ── Profile ── */

export interface ProfileSheetProps {
  person: Person | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  people: Person[];
  leave: Leave[];
  me: Person;
  now: Date;
  onLead: (person: Person, lead: string) => void;
  onCopy: (person: Person) => void;
}

/** Ids of everyone under someone, so the Led by field never offers a loop. */
export function below(id: string, people: Person[]): Set<string> {
  const out = new Set<string>();
  const walk = (lead: string) => {
    for (const p of people) {
      if (p.lead !== lead || out.has(p.id)) continue;
      out.add(p.id);
      walk(p.id);
    }
  };
  walk(id);
  return out;
}

export function ProfileSheet({ person, open, onOpenChange, people, leave, me, now, onLead, onCopy }: ProfileSheetProps) {
  const leadId = useId();
  if (!person) return null;
  const hub = hubOf(person);
  const presence = presenceOf(person, leave, now);
  const blocked = below(person.id, people);
  const choices = people.filter((p) => p.id !== person.id && !blocked.has(p.id));
  const upcoming = leave.filter((l) => l.person === person.id && l.state !== "declined" && l.to >= isoAt(now, hub.timeZone));
  const years = Math.max(0, Math.floor((now.getTime() - isoDay(person.since)) / (365.25 * 86_400_000)));
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={person.name} description={`${person.title}${person.pronouns ? `, ${person.pronouns}` : ""}`} size="md">
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <Avatar label={person.name} size="lg" />
          <div className="flex min-w-0 flex-col gap-1">
            <PresenceLabel presence={presence} />
            <span className="text-[12.5px] text-muted-foreground">
              {person.crew} · {hub.name}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={glyph(ICON.copy, "size-3.5")} onClick={() => onCopy(person)}>
            Copy address
          </Button>
          <a href={`tel:${person.phone.replace(/\s/g, "")}`} className={cn("inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-border px-3 text-[13px] font-medium hover:bg-muted", focusRing)}>
            {glyph(ICON.phone, "size-3.5")}
            Call
          </a>
        </div>
        <OverlapBar person={person} me={me} now={now} />
        <dl className="grid grid-cols-[96px_1fr] items-center gap-x-3 gap-y-3 text-[13px]">
          <dt className="text-muted-foreground">
            <label htmlFor={leadId}>Led by</label>
          </dt>
          <dd>
            {person.lead === null ? (
              <span className="text-muted-foreground">Nobody, top of the chart</span>
            ) : (
              <Select id={leadId} size="sm" value={person.lead} onChange={(e) => onLead(person, e.currentTarget.value)} options={choices.map((p) => ({ value: p.id, label: p.name }))} />
            )}
          </dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd className="truncate">{person.email}</dd>
          <dt className="text-muted-foreground">Phone</dt>
          <dd className="tabular-nums">{person.phone}</dd>
          <dt className="text-muted-foreground">With us since</dt>
          <dd className="tabular-nums">
            {person.since > isoAt(now, hub.timeZone) ? `Starts ${shortDate(person.since)}` : `${shortDate(person.since)} ${person.since.slice(0, 4)}`}
            {years > 0 && <span className="text-muted-foreground"> · {years === 1 ? "1 year" : `${years} years`}</span>}
          </dd>
        </dl>
        <div className="flex flex-col gap-2">
          <h3 className="text-[13px] font-medium">Good to ask about</h3>
          <ul className="flex flex-wrap gap-1.5">
            {person.skills.map((s) => (
              <li key={s} className="rounded-md bg-muted px-2 py-0.5 text-[12px]">
                {s}
              </li>
            ))}
          </ul>
        </div>
        {upcoming.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-[13px] font-medium">Time away</h3>
            <ul className="flex flex-col gap-1 text-[12.5px]">
              {upcoming.map((l) => (
                <li key={l.id} className="flex justify-between gap-2 tabular-nums">
                  <span>{l.kind}</span>
                  <span className="text-muted-foreground">
                    {l.from === l.to ? shortDate(l.from) : `${shortDate(l.from)} to ${shortDate(l.to)}`}
                    {l.state === "requested" ? ", waiting for an OK" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Sheet>
  );
}
