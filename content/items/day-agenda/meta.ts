import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "day-agenda",
  title: "Day Agenda",
  description: "A month calendar beside one day's events. Each event shows its time and length, title, status as a tint, the room or call link and who is coming. A dot marks days that have events; a filter narrows to yours or the confirmed ones; an empty day offers Add. Stacks under 640px.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "A day's meetings beside the month",
    "Calendar side panels",
    "Rooms, call links and attendees"
  ],
  examples: [
    {
      title: "Day Agenda",
      controls: [
        "Filter",
        "Back to Thursday"
      ],
      registry: [
        "day-agenda"
      ],
    },
    {
      title: "Empty day",
      controls: [],
      registry: [
        "day-agenda"
      ],
    }
  ],
  registry: [
    "day-agenda"
  ],
  props: [
    {
      rows: [
        {
          name: "events",
          type: "AgendaEvent[]",
          description: "id, title, start, end, and optionally status, place, link ({ label, href? }: a call link, or a line like who canceled it), people ({ name, initials?, hue?, src? }), mine and note."
        },
        {
          name: "value / defaultValue",
          type: "Date",
          default: "today",
          description: "The selected day."
        },
        {
          name: "onValueChange",
          type: "(day: Date) => void",
          description: "A day was picked in the calendar."
        },
        {
          name: "filter / defaultFilter / onFilterChange",
          type: "\"all\" | \"mine\" | \"confirmed\"",
          default: "- / \"all\" / -",
          description: "Which events show. Mine reads `mine` on each event."
        },
        {
          name: "filters",
          type: "boolean",
          default: "true",
          description: "Shows the All, Mine and Confirmed switch."
        },
        {
          name: "onAdd",
          type: "(day: Date) => void",
          description: "Shows Add in the header and on an empty day."
        },
        {
          name: "onEventClick",
          type: "(event) => void",
          description: "Makes each event a button."
        },
        {
          name: "timeZone",
          type: "string",
          default: "the viewer's",
          description: "IANA zone events are placed and shown in. Server HTML shows UTC until the browser reads the viewer's zone."
        },
        {
          name: "empty",
          type: "ReactNode",
          default: "Nothing on <weekday>, with Add",
          description: "Replaces what shows when no event is left to list. Without it a clear day says so with Add, and a filter that hides every event says that."
        },
        {
          name: "hourCycle",
          type: "\"12\" | \"24\"",
          default: "the locale's",
          description: "The clock."
        },
        {
          name: "locale",
          type: "string",
          default: "en-US",
          description: "Day names, times and the calendar's month. Fixed by default so the server and the browser write the same text."
        }
      ]
    }
  ],
  handles: [
    "Marks every day that has an event that is not canceled with a dot in the calendar.",
    "Lists the day's events earliest first, each with its start and length beside a card.",
    "Tints the status (confirmed, tentative, canceled, proposed, invited), dashes a proposed card and strikes a canceled one through.",
    "Keeps the call link a link of its own when the card opens on click.",
    "Writes how many events the day has and how many are confirmed, and announces it when the day changes.",
    "Exports AgendaEventCard and AgendaDayList, the card and the list on their own, for a side panel or an assistant."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A side panel or page that shows one day's meetings next to the month.",
    "Events with a status, a room or call link and attendees, filtered to yours."
  ],
  whenNotToUse: [
    "A full week or month of events laid out on a grid: use [Event Calendar](/docs/event-calendar).",
    "Picking a time to book: use [Booking Card](/docs/booking-card)."
  ]
};

export default meta;
