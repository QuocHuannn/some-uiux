import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "event-calendar",
  title: "Event Calendar",
  description: "Day, week, month and agenda views for scheduled work. Drag across empty time, or click it, to book a slot with a quick-create card. Drag an event to move it, drag its top or bottom edge to resize it. Everything snaps, nothing animates while the pointer moves, and a change you reject settles back. Keyboard users pick an event up with Space. Below 640px wide it opens on one day with a week strip, and Week reads as a list. Time zones and clock changes are handled with Intl, no date library.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [],
  examples: [
    {
      title: "Event Calendar",
      controls: [
        "View",
        "Week Day Month Agenda",
        "Month shows",
        "Chips Dots",
        "Snap",
        "5 10 15 30"
      ],
      registry: [
        "event-calendar"
      ],
    }
  ],
  registry: [
    "event-calendar"
  ],
  props: [
    {
      rows: [
        {
          name: "events",
          type: "CalendarEvent[]",
          description: "{ id, title, start, end, allDay?, kind?, status?, agent?, calendarId?, color?, editable?, tentative? }. tentative draws a dashed outline and reads as not answered yet, for an invitation nobody has answered. The component never edits it: you do, in the callbacks."
        },
        {
          name: "view / defaultView / onViewChange",
          type: "\"day\" | \"week\" | \"month\" | \"agenda\"",
          default: "\"week\"",
          description: "The view shown. Day and week are time grids, month has chips (or dots) with +N more, agenda is a list."
        },
        {
          name: "monthDensity / agendaBelow",
          type: "\"chips\" | \"dots\" / number",
          default: "\"chips\" / 640",
          description: "Month cells show titles or dots. Below this container width (not the viewport) the page opens on Day with a week strip, Week shows the agenda, Month shows dots and quick-create is a bottom sheet; 0 turns it off."
        },
        {
          name: "date / defaultDate / onDateChange",
          type: "Date",
          default: "now",
          description: "Any instant in the day or week. Today, previous and next page it."
        },
        {
          name: "timeZone / locale / weekStartsOn",
          type: "string / string / number",
          default: "viewer's / browser / 1",
          description: "The grid is read on the clock of this IANA zone. A day with a clock change is 23 or 25 hours long, and a missing hour holds nothing."
        },
        {
          name: "snap / defaultDuration",
          type: "5 | 10 | 15 | 30 / number",
          default: "15 / 30",
          description: "Minutes one step of dragging, resizing and the keyboard is, and the length of an event made with a click."
        },
        {
          name: "hourHeight / height / scrollToHour",
          type: "number",
          default: "48 / 560 / 8",
          description: "Pixels per hour, height of the scrolling grid, and the hour in view when it opens."
        },
        {
          name: "calendars / agents",
          type: "CalendarSource[] / string[]",
          description: "Fill the Calendar and Agent selects of the quick-create card, and set event colours."
        },
        {
          name: "onCreate",
          type: "(draft, source) => void",
          description: "The card was saved. source is drag, click or keyboard."
        },
        {
          name: "onEventChange",
          type: "(event, { start, end }, kind) => void | boolean | Promise",
          description: "A move or resize was dropped. Return false or reject to put it back: the block settles to its place and a screen reader hears it."
        },
        {
          name: "detail / renderDetail",
          type: "boolean / fn",
          default: "true",
          description: "Tapping an event opens its detail card (title, calendar, time in the zone, cron in words, agent, run status with duration, cost and Open trace). false turns it off; renderDetail(event, close) replaces the body."
        },
        {
          name: "onEventUpdate / onEventDuplicate / onEventDelete / onEventRestore / onRunNow / onOpenTrace",
          type: "fn",
          description: "Actions on the card. A button shows only when its callback is passed. Edit opens the quick-create fields filled in; Delete shows an Undo row when onEventRestore is passed. Finished runs have Edit, Duplicate and Delete disabled with a reason."
        },
        {
          name: "onEventOpen / renderCreate / now",
          type: "fn / fn / Date",
          description: "A click or Enter on an event, a replacement body for the quick-create card, and a pinned clock for tests."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A schedule of agent runs, results and meetings you can book, move and resize: day and week grid.",
    "A planner where a person drags a run to another time and your code confirms or rejects it."
  ],
  whenNotToUse: [
    "Choosing a day or a range in a form: use [Calendar](/docs/calendar).",
    "Times of one day to book from: use [Time Slots](/docs/time-slots)."
  ]
};

export default meta;
