import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stay-calendar",
  title: "Stay Calendar",
  description:
    "Several rooms side by side, night by night, to book a stay in one of them. Press a free night and the shortest stay that room allows is chosen; press another to make it longer. Weekend rates, taken nights and the sum are worked out, and on a phone the nights run down the page.",
  section: "Blocks",
  category: "Forms",
  usedFor: ["Rooms, cabins and guest flats", "Camper vans, boats and anything lent by the night", "Seeing at a glance which one is free"],
  examples: [
    { title: "Stay Calendar", controls: [], registry: ["stay-calendar"] },
    { title: "Camper vans", controls: [], registry: ["stay-calendar"] },
    { title: "The guest flat", controls: [], registry: ["stay-calendar"] },
  ],
  registry: ["stay-calendar"],
  props: [
    {
      title: "StayCalendar",
      rows: [
        { name: "title / noun", type: "ReactNode / string", default: "A sample house / \"room\"", description: "The heading, and what a row is." },
        { name: "rooms", type: "{ id, name, note?, rate, weekendRate?, min? }[]", default: "Three cabins", description: "rate is a night in minor units; weekendRate is for Friday and Saturday nights. min is the fewest nights." },
        { name: "taken", type: "{ room, from, to }[]", default: "[]", description: "Nights that are gone. to is the day of leaving, so the next stay can begin on it." },
        { name: "value / defaultValue / onValueChange", type: "Stay | null / Stay | null / (stay, quote) => void", default: "- / null / -", description: "The chosen stay as { room, from, to }. quote has the nights, a line for each rate and the total." },
        { name: "today / timeZone", type: "string / string", default: "The visitor's today", description: "The first night that can be booked, as YYYY-MM-DD, or the zone to read today in." },
        { name: "nights / ahead", type: "number / number", default: "14 / 180", description: "Nights on show, and how far ahead can be booked." },
        { name: "footer", type: "ReactNode | (stay, quote) => ReactNode", description: "Under the sum: the button that books." },
        { name: "currency / locale", type: "string / string", default: "\"USD\" / \"en-US\"", description: "ISO 4217 code and the locale for every amount. Fixed by default, so server and client print the same text." },
        { name: "headingLevel / className", type: "2 | 3 | 4 / string", default: "3 / -", description: "The level of the title, and classes for the card." },
      ],
    },
  ],
  handles: [
    "One press is enough: it takes the shortest stay the room allows, moved earlier when the next guest is in the way.",
    "A gap that is shorter than the shortest stay can still be booked whole, so no night is stuck.",
    "A stay ends in the morning. The day somebody leaves is free for the next one.",
    "If the nights are taken while somebody is looking, or the day of arrival passes, it says so and shows no sum.",
    "On a narrow card the nights run down and the rooms stand side by side.",
  ],
  states: [
    { state: "Press a night", moves: "A bar covers the stay and the sum appears", timing: "0ms" },
    { state: "Press another", moves: "The nearer end of the bar moves there", timing: "0ms" },
    { state: "At the edge", moves: "Arrow keys turn to the next nights", timing: "0ms" },
  ],
  worksWith: [
    { slug: "date-range-picker", title: "Date Range Picker", note: "Two dates and nothing to choose between." },
    { slug: "calendar", title: "Calendar", note: "A month grid on its own." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["The nights are one Tab stop with a roving focus. Arrow keys go by night and by room, and swap when the grid turns; Home and End go to the ends, Page Up and Page Down turn. Each night says its room, date and price, or that it is taken. The chosen stay is a live region."] },
  ],
  whenToUse: ["There are a few rooms, and which one is free matters as much as when."],
  whenNotToUse: ["One thing with nothing else beside it: use [Date Range Picker](/docs/date-range-picker).", "More than six rooms on a phone: let people choose the kind first.", "Hours instead of nights: use [Time Slots](/docs/time-slots)."],
};

export default meta;
