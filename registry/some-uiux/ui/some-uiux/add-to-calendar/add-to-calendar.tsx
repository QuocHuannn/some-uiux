"use client";
/** @registry name="add-to-calendar" type="ui" title="Add to Calendar" description="One button that puts an event in any calendar: a calendar file that survives time zones, clock changes, whole days and long notes, links that open web calendars with the event filled in, and the details as text to copy. Takes one event or a set of dates, and the file can replace or cancel an entry saved earlier." */

/**
 * AddToCalendar: one button for an event, or for a set of dates. The calendar file comes first because it works with
 * every calendar on the device; web calendars open in a new tab with the event filled in; Copy details is for people
 * who keep a paper one. A web calendar takes one event per link and can only add, so a set of dates and a cancelled event
 * offer the file and the text only.
 *
 * The button answers in place (File saved, Copied) without changing width. It never says "Added": the page cannot know.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button, type ButtonSize, type ButtonVariant } from "../button";
import { Dropdown, type DropdownItem } from "../dropdown";
import { calendarLink, downloadCalendarFile, eventDetails, type CalendarEvent, type WebCalendar } from "./calendar-file";

export * from "./calendar-file";

export const ADD_TO_CALENDAR_MESSAGES = {
  label: "Add to calendar",
  menu: "Add to calendar",
  file: "Calendar file",
  fileHint: "Apple Calendar, Thunderbird and most apps",
  /** For a set of dates. `{n}` is how many. */
  fileMany: "All {n} dates, one file",
  google: "Google Calendar",
  outlook: "Outlook.com",
  office365: "Outlook for work or school",
  copy: "Copy details",
  saved: "File saved",
  copied: "Copied",
  failed: "Couldn’t copy",
};
export type AddToCalendarMessages = typeof ADD_TO_CALENDAR_MESSAGES;

export interface AddToCalendarProps {
  /** One event, or several dates that belong together (the evenings of a course). */
  event: CalendarEvent | readonly CalendarEvent[];
  /** Web calendars offered, in order. Default all three. Left out for a cancelled event, which a link could only add again. */
  calendars?: readonly WebCalendar[];
  /** Name of the file. Default the first event's title. */
  fileName?: string;
  /** The domain after the @ of each event's UID. Use your own, and keep it. */
  domain?: string;
  /** For the copied text. Default "en-US". */
  locale?: string;
  /** Called when the file is saved, a web calendar is opened or the text is copied. */
  onAdd?: (how: "file" | "copy" | WebCalendar) => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  align?: "start" | "end";
  messages?: Partial<AddToCalendarMessages>;
  className?: string;
}

const ALL: readonly WebCalendar[] = ["google", "outlook", "office365"];
const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const CalendarPlus = () => (
  <svg {...S}>
    <path d="M13.5 7.25V4.5A1.5 1.5 0 0 0 12 3H4a1.5 1.5 0 0 0-1.5 1.5V12A1.5 1.5 0 0 0 4 13.5h3.25M5.25 1.75v2.5M10.75 1.75v2.5M2.5 6.5h11M11.5 9.5v4.5M9.25 11.75h4.5" />
  </svg>
);
const FileGlyph = () => (
  <svg {...S}>
    <path d="M8 2.5v7.25M5 7l3 3 3-3M2.75 11.5v.75A1.25 1.25 0 0 0 4 13.5h8a1.25 1.25 0 0 0 1.25-1.25v-.75" />
  </svg>
);
const WebGlyph = () => (
  <svg {...S}>
    <rect x="2.5" y="3" width="11" height="10.5" rx="1.5" />
    <path d="M2.5 6.5h11M5.25 1.75v2.5M10.75 1.75v2.5" />
  </svg>
);
const CopyGlyph = () => (
  <svg {...S}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" />
    <path d="M3.5 10.5a1.5 1.5 0 0 1-1-1.42V4A1.5 1.5 0 0 1 4 2.5h5.08a1.5 1.5 0 0 1 1.42 1" />
  </svg>
);

type Said = "saved" | "copied" | "failed";

export function AddToCalendar({ event, calendars = ALL, fileName, domain, locale, onAdd, variant = "secondary", size = "md", align = "start", messages, className }: AddToCalendarProps) {
  const t = { ...ADD_TO_CALENDAR_MESSAGES, ...messages };
  const [said, setSaid] = useState<Said | null>(null);
  // Bumped on every answer, so a repeat replays the check and is read out again.
  const [turn, setTurn] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const say = (next: Said) => {
    window.clearTimeout(timer.current);
    setSaid(next);
    setTurn((n) => n + 1);
    timer.current = window.setTimeout(() => setSaid(null), 2200);
  };

  const events = Array.isArray(event) ? (event as readonly CalendarEvent[]) : [event as CalendarEvent];
  const only = events.length === 1 ? events[0] : undefined;
  const items: DropdownItem[] = [
    { id: "file", label: t.file, description: only ? t.fileHint : t.fileMany.replace("{n}", String(events.length)), icon: <FileGlyph /> },
    ...(only && !only.cancelled ? calendars.map((c): DropdownItem => ({ id: c, kind: "link", href: calendarLink(only, c), external: true, label: t[c], icon: <WebGlyph /> })) : []),
    { id: "copy", label: t.copy, icon: <CopyGlyph /> },
  ];

  const pick = async (id: string) => {
    if (id === "file") {
      downloadCalendarFile(events, { fileName, domain });
      say("saved");
      onAdd?.("file");
    } else if (id === "copy") {
      try {
        await writeClipboard(events.map((e) => eventDetails(e, locale)).join("\n\n"));
        say("copied");
        onAdd?.("copy");
      } catch {
        say("failed");
      }
    } else onAdd?.(id as WebCalendar);
  };

  const word = said ? t[said] : t.label;
  const glyph: ReactNode =
    said === null ? (
      <CalendarPlus />
    ) : said === "failed" ? (
      <svg {...S}>
        <circle cx="8" cy="8" r="6" />
        <path d="M8 5v3.5M8 10.9v.1" />
      </svg>
    ) : (
      <svg {...S} strokeWidth={1.75}>
        <path className="su-m-stroke" pathLength={1} d="M3.25 8.5 6.5 11.5l6.25-6.75" />
      </svg>
    );

  return (
    <>
      <MotionStyle />
      <Dropdown
        aria-label={t.menu}
        align={align}
        items={items}
        onSelect={(item) => void pick(item.id)}
        trigger={
          <Button
            variant={variant}
            size={size}
            aria-label={t.label}
            className={cn("max-w-full", className)}
            data-state={said ?? "idle"}
            icon={
              <span key={turn} data-su-m={said === null ? undefined : said === "failed" ? "shake" : "draw"} className="grid flex-none place-items-center">
                {glyph}
              </span>
            }
          >
            {/* Every word shares one cell, so the button keeps the width of the longest. */}
            <span className="inline-grid justify-items-start">
              {[t.label, t.saved, t.copied, t.failed].map((w, i) => (
                <span key={i} aria-hidden="true" className="invisible col-start-1 row-start-1">
                  {w}
                </span>
              ))}
              <span key={`${word}-${turn}`} className={cn("col-start-1 row-start-1", said && "su-m-text")}>
                {word}
              </span>
            </span>
          </Button>
        }
      />
      <span role="status" className="sr-only">
        {said ? t[said] : ""}
        {/* A zero-width space on alternate turns, so the same answer is read again on a repeat. */}
        {turn % 2 ? "\u200b" : ""}
      </span>
    </>
  );
}

export default AddToCalendar;
