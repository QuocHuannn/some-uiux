import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "timezone-picker",
  title: "Timezone Picker",
  description:
    "Pick a time zone the way people think of one: by city, by region, by offset (+7, GMT-5, +05:45) or by its name (Pacific Time). Offsets are read for the day in question, so daylight saving is right; each row shows the zone's current time, your device's zone sits on top, and on phones the list opens as a bottom sheet. Uses the browser's own zone data, so nothing is shipped.",
  section: "Components",
  category: "Forms",
  usedFor: ["A user's or a workspace's home zone in settings", "The zone a schedule, a report or a meeting is read in", "Offices and on-call rotations spread across continents"],
  examples: [
    { title: "Timezone Picker", controls: ["Group by", "Region · Offset · None", "Clock", "Locale · 12-hour · 24-hour"], registry: ["timezone-picker"] },
    { title: "Offsets on a date", controls: ["Meeting on", "15 Jan · 15 Jul"], registry: ["timezone-picker"] },
  ],
  registry: ["timezone-picker"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string", description: "An IANA zone id. Old names (Asia/Saigon, Europe/Kiev) are read and handed back under their current names; an unknown name shows the placeholder." },
        { name: "timeZones", type: "readonly string[]", description: "Offer only these zones. Default: every zone the browser knows (about 420)." },
        { name: "groupBy", type: "\"region\" | \"offset\" | \"none\"", default: "\"region\"", description: "Headers by the first part of the id, by UTC offset, or one list. Always sorted by offset, then city." },
        { name: "showDeviceZone", type: "boolean", default: "true", description: "Pins the device's zone in a “This device” group on top." },
        { name: "at", type: "Date | number", description: "Read offsets and times at this instant (a meeting date) instead of now. Without it the list refreshes on the minute while the page is visible." },
        { name: "showTime / hourCycle / locale", type: "boolean / 12 | 24 / string", default: "true", description: "Each zone's time on its second line, and the clock it uses." },
        { name: "presentation", type: "\"popover\" | \"dialog\" | \"auto\"", default: "\"auto\"", description: "A popover on desktop, a bottom sheet with search on phones and touch (from Combobox)." },
        { name: "size / placeholder / disabled / invalid", type: "Combobox props", description: "As on Combobox." },
        { name: "id / name / aria-*", type: "string", description: "id goes on the trigger for FormField or <label for>; name submits the zone id with a form." },
        { name: "listTimeZones / offsetKeywords / resolveWall / wallAt", type: "pure functions", description: "Zone list with offsets, search terms for an offset, and wall-clock helpers (which instant a wall time names, and whether it was skipped or repeated by a clock change)." },
      ],
    },
  ],
  handles: [
    "Search by city (“Lisbon”), region (“indiana”), offset written any common way (+7, +07:00, UTC+7, GMT-3:30, −5) and zone name (“pacific”, “Indochina Time”, “PST”).",
    "Offsets follow daylight saving at the reference instant: New York reads UTC−04:00 in July and UTC−05:00 in January; half- and quarter-hour zones (+05:45, −03:30) show as they are.",
    "Renamed zones are stored under current names, so Asia/Saigon becomes Asia/Ho_Chi_Minh and never appears twice.",
    "The device's zone is pinned on top once the page knows it; before mount the trigger shows the chosen city without times, so nothing flickers.",
    "Keyboard and screen-reader behaviour, the phone sheet and form submission come from Combobox.",
  ],
  states: [
    { state: "Closed", moves: "City, its offset and a globe glyph in the trigger", timing: "none" },
    { state: "Open", moves: "Popover (or bottom sheet) with search focused and the chosen zone highlighted", timing: "120ms, ease out" },
    { state: "No match", moves: "A line suggesting a city, region or offset", timing: "none" },
    { state: "Before mount", moves: "The chosen city alone, without offset or time", timing: "none" },
    { state: "Reduced motion", moves: "The panel appears without the fade", timing: "0ms" },
  ],
  worksWith: [
    { slug: "combobox", title: "Combobox", note: "Used by it: the trigger, list, search and phone sheet." },
    { slug: "cron-input", title: "Cron Input", note: "Uses it for the zone a schedule runs in." },
    { slug: "recurrence-editor", title: "Recurrence Editor", note: "Uses it for the zone an event repeats in." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A Combobox: the trigger is a button with role combobox named by its label; the list is a listbox with group headers, the search field drives it with aria-activedescendant, and Escape returns focus to the trigger. Each option's name is the city, its offset and its region with the time.",
      ],
    },
  ],
  whenToUse: ["Any setting that stores a zone id: profiles, workspaces, schedules, meetings."],
  whenNotToUse: ["Comparing times across several zones at once: use [Find a time across zones](/docs/flow-find-a-time-across-zones).", "A fixed short list of regions with no offsets to explain: a [Select](/docs/select) is enough."],
};

export default meta;
