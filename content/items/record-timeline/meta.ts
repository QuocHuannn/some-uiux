import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "record-timeline",
  title: "Record Timeline",
  description: "One record's history in one place: emails, calls, meetings, notes and stage changes grouped by day, filtered by type or person, with a note field at the top.",
  section: "Blocks",
  category: "CRM",
  usedFor: [
    "Contact history",
    "Account activity",
    "Deal log",
    "Support case history",
    "Candidate record"
  ],
  examples: [
    {
      title: "Record Timeline",
      controls: [
        "Order: Newest / Oldest",
        "Zone: UTC / Ho Chi Minh",
        "Note field"
      ],
      registry: [
        "record-timeline"
      ],
    },
    {
      title: "Without filters or a note field",
      controls: [],
      registry: [
        "record-timeline"
      ],
    }
  ],
  registry: [
    "record-timeline"
  ],
  props: [
    {
      rows: [
        {
          name: "events",
          type: "TimelineEvent[]",
          description: "{ id, kind, at, title, body?, author?, detail?, from?, to? }. kind is email, call, meeting, note or stage. at is an ISO date-time with a zone. A stage event shows from and to."
        },
        {
          name: "today",
          type: "string",
          description: "ISO date (YYYY-MM-DD) that makes the first group read Today and Yesterday."
        },
        {
          name: "timeZone",
          type: "string",
          default: "\"UTC\"",
          description: "IANA zone for the days and times. An unknown zone falls back to UTC."
        },
        {
          name: "order",
          type: "\"newest\" | \"oldest\"",
          default: "\"newest\"",
          description: "Days and events inside a day follow it."
        },
        {
          name: "onAddNote",
          type: "(text) => void | Promise<void>",
          description: "Shows the note field. The text is trimmed and limited to 2,000 characters. A rejection keeps the text and shows an error."
        },
        {
          name: "filter / onFilterChange",
          type: "{ kinds, authors } / (filter) => void",
          description: "Controlled filter. Without them the block keeps its own."
        },
        {
          name: "avatarFor",
          type: "(author) => string | undefined",
          description: "A picture for an author by name, shown small before the name."
        },
        {
          name: "filterable",
          type: "boolean",
          default: "true",
          description: "Show the Type and Person filters."
        },
        {
          name: "title",
          type: "ReactNode",
          description: "Heading above the note field."
        }
      ]
    }
  ],
  handles: [
    "Lists one record's history grouped by day, newest first (or oldest first), with Today and Yesterday when you pass today.",
    "Gives each type its own icon and tint: email, call, meeting, note and stage change. A stage change reads Proposal to Negotiation.",
    "Shows who did it, a short detail (Received, 32 min) and the time in the zone you pass. Long bodies fold behind Show more.",
    "Filters by type and by person; a filter that matches nothing offers Clear filters.",
    "Composes a note inline: Ctrl or Cmd with Enter adds it, a saving state shows while your promise runs, and a failed save keeps the text.",
    "Holds no data and reads no clock: events, today and the time zone come in, a new note goes out."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing plays; the list paints as it is",
      timing: "none"
    },
    {
      state: "No events",
      moves: "A line that says history will appear here",
      timing: "none"
    },
    {
      state: "Filter matches nothing",
      moves: "A line and a Clear filters button",
      timing: "none"
    },
    {
      state: "Saving a note",
      moves: "The button shows its loading state and the field is locked",
      timing: "button loading"
    },
    {
      state: "Save failed",
      moves: "The text stays and the line under the field turns red",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Nothing here depends on motion",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "record-header",
      title: "Record Header",
      note: "The top of the same record page."
    },
    {
      slug: "deal-pipeline",
      title: "Deal Pipeline",
      note: "A stage change here is a move there."
    },
    {
      slug: "filter-chips",
      title: "Filter Chips",
      note: "The type and person filters."
    }
  ],
  notes: [],
  whenToUse: [
    "The history of one contact, company or deal: emails, calls, meetings, notes and stage changes.",
    "An activity column beside a record header, with a note field."
  ],
  whenNotToUse: [
    "A feed of everything that happens across the product: use [Activity Feed](/docs/activity-feed).",
    "Versions of one document: use [Revision History](/docs/revision-history)."
  ]
};

export default meta;
