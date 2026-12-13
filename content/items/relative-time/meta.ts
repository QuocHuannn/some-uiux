import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "relative-time",
  title: "Relative Time",
  description: "A timestamp that reads \"3 min ago\" and keeps itself current, with a card on hover or focus that gives the exact time in your zone and any others you list.",
  section: "Components",
  category: "Data display",
  usedFor: ["When a run, a deploy or a message happened", "Activity feeds and audit logs", "Last seen, last synced, next run", "Timestamps a distributed team reads in several zones"],
  examples: [{ title: "Relative Time", controls: ["Format", "Long · Short · Narrow", "Zones", "UTC · UTC, New York, Tokyo", "Copy", "On · Off"], registry: ["relative-time"] }],
  registry: ["relative-time"],
  props: [
    {
      rows: [
        { name: "date", type: "Date | string | number", description: "The moment: a Date, an ISO string or epoch ms." },
        { name: "now", type: "Date | string | number", description: "Pins \"now\" so it does not tick (tests, screenshots, server-rendered digests)." },
        { name: "format", type: "\"long\" | \"short\" | \"narrow\"", default: "\"long\"", description: "\"3 minutes ago\", \"3 min. ago\" or \"3m ago\" (the locale decides the exact words)." },
        { name: "absoluteAfter", type: "number", default: "604800000 (7 days)", description: "Past this many ms either way it shows a short date, with the year when it differs. Infinity never does." },
        { name: "zones", type: "string[]", default: "[\"UTC\"]", description: "IANA zones the card lists after the reader's own." },
        { name: "card", type: "boolean", default: "true", description: "The hover card. false renders a plain <time> with the full date as its title." },
        { name: "copyable", type: "boolean", default: "false", description: "A Copy button in the card for the ISO 8601 timestamp (the card is then reachable with Tab)." },
        { name: "locale", type: "string", description: "BCP 47 locale. Default the reader's; the server prints en-US." },
        { name: "className", type: "string", description: "Classes for the trigger; it inherits the surrounding text colour and size." }
      ]
    }
  ],
  handles: [
    "Words the label with Intl.RelativeTimeFormat: \"now\" under ten seconds, then seconds, minutes, hours, \"yesterday\" and days, past and future.",
    "Runs one clock for every timestamp on the page: it ticks once a second while any is mounted and the tab is visible, and each timestamp re-renders only when its own words change.",
    "Prints the absolute date in UTC on the server and in the first client render, then swaps in the relative label, so hydration never mismatches.",
    "Lists the time in the reader's zone first, then each zone you pass with its UTC offset, in the reader's locale.",
    "Opens the card on hover, on keyboard focus and on a tap; Escape and a tap outside close it.",
    "Copies the ISO timestamp and confirms with a check and \"Copied\"."
  ],
  states: [
    { state: "Server and hydration", moves: "Shows the date (\"Dec 12, 2026\")", timing: "none" },
    { state: "Mounted", moves: "The label becomes relative and updates as minutes pass", timing: "checked every 1s" },
    { state: "Card", moves: "Fades in after the pointer rests, at once on focus", timing: "500ms delay, 120ms fade" },
    { state: "Hidden tab", moves: "The clock stops and catches up when the tab returns", timing: "none" },
    { state: "Reduced motion", moves: "The card appears without the fade", timing: "none" }
  ],
  worksWith: [
    { slug: "hover-card", title: "Hover card", note: "Used by it: the card with the exact times." },
    { slug: "activity-feed", title: "Activity feed", note: "Pairs with it: a timestamp on every event." },
    { slug: "timeline-scrubber", title: "Timeline scrubber", note: "Pairs with it: pick a moment, show how long ago it was." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The trigger is a button holding a <time datetime> element, so the exact moment is in the markup. The card describes the trigger (aria-describedby) and opens on keyboard focus as well as hover; with copyable it becomes a labelled non-modal dialog reached with Tab. The ticking label is not a live region: screen readers hear the time when they reach it, not every second."
      ]
    }
  ],
  whenToUse: ["Recent events where how long ago matters more than the exact clock time."],
  whenNotToUse: ["Schedules and deadlines people plan around: show the date and time.", "Tables people sort or compare by time: show absolute times in one zone."]
};

export default meta;
