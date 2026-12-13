import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "audit-log",
  title: "Audit Log",
  description: "Who did what, to what, and when: events newest first in day runs, each one sentence with its time, opening to a field-by-field diff and the request it came from. Search, filters for actor, category and outcome, a period switch and CSV export.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["Workspace audit log", "Security and compliance review", "Admin activity history", "Change history of settings and roles"],
  examples: [
    {
      title: "Audit Log",
      controls: ["Data", "Events Empty Loading"],
      registry: ["audit-log"],
    },
  ],
  registry: ["audit-log"],
  props: [
    {
      rows: [
        {
          name: "events",
          type: "AuditEvent[]",
          description: "id, at, actor { id, name, kind: \"person\" | \"api-key\" | \"system\", email? }, action (machine name), verb, target { name, type? }, category, outcome?, changes? [{ field, before?, after? }], ip?, location?, userAgent?, requestId?. Any order; the block sorts newest first.",
        },
        {
          name: "now",
          type: "number",
          default: "the browser's clock, after hydration",
          description: "The clock the period switch and Today / Yesterday count from. Without it the server cannot know the time, so the block shows its loading rows until it hydrates. Pass it when you render on the server, and a fixed time for screenshots and tests.",
        },
        {
          name: "timeZone",
          type: "string",
          default: "\"UTC\"",
          description: "Every day heading and time is in this zone, so the server and the browser render the same text. The full time in the details names the zone.",
        },
        {
          name: "pageSize",
          type: "number",
          default: "15",
          description: "Events shown at first; Show older adds as many again.",
        },
        {
          name: "defaultPeriod",
          type: "\"24h\" | \"7d\" | \"30d\" | \"all\"",
          default: "\"30d\"",
          description: "The period at first. Clear filters goes back to it.",
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description: "Skeleton rows instead of events, and Export waits.",
        },
        {
          name: "onExport",
          type: "((events) => void) | null",
          description: "Export with the events that match. Default downloads them as audit-log.csv (toCsv); null hides the button.",
        },
        {
          name: "Helpers",
          type: "functions",
          description: "toCsv, groupByDay, matchesSearch, inPeriod, dayLabel and fullTime are exported for your server and tests.",
        },
      ],
    },
  ],
  handles: [
    "Puts events newest first in runs of one day, headed Today, Yesterday or the date, each as one sentence: who, what they did, and to what.",
    "Opens a row to the change itself, field by field from before to after, marked with minus and plus as well as colour, and to the time, event name, actor, client and request id with a copy button.",
    "Marks failed attempts, like a refused sign-in, with a Failed badge, and shows API keys and automatic events with their own mark instead of a face.",
    "Searches people, emails, targets, IPs and request ids, filters by actor, category and outcome with filter chips, and narrows to 24 hours, 7 or 30 days.",
    "Counts what matches, pages with Show older, and exports exactly what matches as CSV.",
    "Shows skeleton rows while loading, and an empty state that offers to clear the filters when nothing matches.",
  ],
  states: [
    { state: "Open a row", moves: "The chevron turns a quarter; the details appear below the row", timing: "120ms ease out" },
    { state: "Filter", moves: "Rows that no longer match leave; the count follows", timing: "none" },
    { state: "Loading", moves: "Skeleton rows sweep", timing: "loop" },
    { state: "Reduced motion", moves: "The chevron and skeletons stay still", timing: "none" },
  ],
  worksWith: [
    { slug: "roles-permissions", title: "Roles & Permissions", note: "Every saved permission change becomes an event with its diff." },
    { slug: "template-users-admin", title: "Users Admin", note: "Role changes, invites and removals from the members table." },
    { slug: "filter-chips", title: "Filter Chips", note: "The actor, category and outcome filters." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each day is a section named by its heading, and its events are an ordered list. Times are <time> elements with the ISO time, and the full time with the zone is in the details.",
        "The details button names the event it opens and reports aria-expanded. The diff is a table with Field, Before and After headers, and before and after values are <del> and <ins> with a minus or plus, so the change is not shown by colour alone. The event count is a polite live region.",
      ],
    },
  ],
  whenToUse: [
    "A settings or admin page where people check who changed members, roles, billing, keys or settings, and exactly what changed.",
    "A security review that needs failed attempts, IPs and request ids, and a CSV for the auditor.",
  ],
  whenNotToUse: [
    "A friendly feed of what teammates did: use [Activity Feed](/docs/activity-feed).",
    "The steps of one agent run: use [Agent Event Log](/docs/agent-event-log).",
  ],
};

export default meta;
