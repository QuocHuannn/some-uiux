import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "activity-feed",
  title: "Activity Feed",
  description: "A timeline of what people and agents did: who, what they did, to which thing, and when. Tabs with counts narrow it by type, unread rows carry a dot, and Mark all read clears them with a short sweep. A row opens in place to show its full snippet, a diff summary or a tool call. New events wait behind a pill instead of moving the list. The names, projects and runs shown are made up.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Agent run timeline",
    "Team activity stream",
    "Deploy and merge log",
    "Unread updates inbox",
    "Audit trail with details"
  ],
  examples: [
    {
      title: "Activity Feed",
      controls: [
        "Filters Empty",
        "Add event Reset"
      ],
      registry: [
        "activity-feed"
      ],
    }
  ],
  registry: [
    "activity-feed"
  ],
  props: [
    {
      rows: [
        {
          name: "itemsrequired",
          type: "ActivityItem[]",
          default: "required",
          description: "id, at (ms), type, actor { name, agent, src }, verb, object, plus unread, project, snippet and details (diff | tool | text)."
        },
        {
          name: "now / timeZone",
          type: "number / string",
          default: "first render / \"UTC\"",
          description: "The clock and the zone that cuts days; fix both so server and client match."
        },
        {
          name: "filters",
          type: "boolean",
          default: "true",
          description: "Show the type tabs with counts and the Everyone / People / Agents control."
        },
        {
          name: "who / onWhoChange",
          type: "\"all\" | \"people\" | \"agents\"",
          default: "uncontrolled",
          description: "The who filter."
        },
        {
          name: "types / onTypesChange",
          type: "string[]",
          default: "uncontrolled",
          description: "The selected tab: empty is All, one entry is that type."
        },
        {
          name: "typeMeta",
          type: "Record<string, { label, icon }>",
          default: "comment, change, deploy, file, invite",
          description: "Tab label and avatar badge icon per type; merged over the defaults."
        },
        {
          name: "onMarkRead",
          type: "(ids: string[]) => void",
          description: "A row was opened and became read."
        },
        {
          name: "onMarkAllRead",
          type: "(ids: string[]) => void",
          description: "Mark all read was pressed; ids are the rows it cleared. Also shows the header when no item has unread."
        },
        {
          name: "holdNew",
          type: "boolean",
          default: "false",
          description: "Hold arriving items behind the pill even when the list is at the top."
        },
        {
          name: "onOpen",
          type: "(item) => void",
          description: "\"Open\" in an expanded row was pressed."
        },
        {
          name: "onLoadMore / hasMore / loadingMore",
          type: "() => void / boolean / boolean",
          description: "\"Show older\" at the end of the list."
        },
        {
          name: "label",
          type: "string",
          default: "\"Activity\"",
          description: "The name of the feed region."
        },
        {
          name: "headingLevel",
          type: "2 | 3 | 4",
          default: "3",
          description: "Level of the day headings; set it so heading levels do not skip on your page."
        },
        {
          name: "emptyText",
          type: "string",
          default: "\"No activity matches these filters.\"",
          description: "Shown when the filters leave nothing."
        }
      ]
    }
  ],
  handles: [
    "Groups events by calendar day in the time zone you pass, newest first, with sticky Today and Yesterday headings and a short relative time on each row.",
    "Filters by type through tabs with counts, and by Everyone, People or Agents through a segmented control, either of them controllable from outside.",
    "Opens a row in place to show its snippet and a diff, tool or text detail, and offers an Open button that calls `onOpen`.",
    "Tracks unread rows with a dot, counts them in the header, and Mark all read clears them with a short staggered sweep and reports the ids to `onMarkAllRead`.",
    "Holds items that arrive while the list is scrolled down, or always with `holdNew`, behind an N new updates pill so the page never shifts under the reader.",
    "Names the type of each event with a badge icon from `typeMeta`, merged over the built-in comment, change, deploy, file and invite types."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The list paints as it is",
      timing: "none"
    },
    {
      state: "Hover a type tab or a row",
      moves: "Background and colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Mark all read",
      moves: "The unread dots fade to grey, staggered row by row",
      timing: "180ms, ease out, up to 4 steps of 40ms"
    },
    {
      state: "Open a row",
      moves: "The details show at once and the row reads as read",
      timing: "none"
    },
    {
      state: "New updates pill",
      moves: "The pill appears at the top of the list",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Mark all read clears every dot at once",
      timing: "0ms"
    }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
