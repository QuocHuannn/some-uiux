import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "notification-center",
  title: "Notification Center",
  description: "A bell with an unread count and a panel of notifications. Tabs split All, Mentions and Agents; days group the list; agent runs carry their state and inline actions such as Approve. It is controlled: you pass the items and handle read, action and load-more. Below 640px the panel opens as a full-height sheet. The names, runs and events shown are made up.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: [
    "Bell with unread count",
    "Agent approval requests",
    "Mentions inbox",
    "Run finished alerts",
    "Mobile notification sheet"
  ],
  examples: [
    {
      "title": "Notification Center",
      "controls": [
        "Empty",
        "More to load",
        "Add notification",
        "Reset"
      ],
      "registry": [
        "notification-center"
      ],
    },
    {
      "title": "Bell and popover",
      "controls": [],
      "registry": [
        "notification-center"
      ],
    }
  ],
  registry: [
    "notification-center"
  ],
  props: [
    {
      rows: [
        {
          name: "itemsrequired",
          type: "NotificationItem[]",
          default: "required",
          description: "id, type (mention | agent | update), title, body, at (ms), read, actor, state (finished | needs-approval | failed), actions."
        },
        {
          name: "now",
          type: "number",
          default: "first render time",
          description: "The clock in ms. Pass it so day groups and \"5m\" match on server and client."
        },
        {
          name: "timeZone",
          type: "string",
          default: "\"UTC\"",
          description: "The zone that cuts days. A fixed zone keeps server and client output the same."
        },
        {
          name: "onRead",
          type: "(id, read) => void",
          description: "One notification was marked read or unread."
        },
        {
          name: "onReadAll",
          type: "(ids) => void",
          description: "\"Mark all read\" on the tab shown; gets the ids that were unread."
        },
        {
          name: "onAction",
          type: "(item, actionId) => void",
          description: "An inline button was pressed."
        },
        {
          name: "onOpen",
          type: "(item) => void",
          description: "The row was pressed."
        },
        {
          name: "onLoadMore / hasMore / loadingMore",
          type: "() => void / boolean / boolean",
          description: "The end of the list scrolled into view, or \"Show older\" was pressed."
        },
        {
          name: "open / onOpenChange",
          type: "boolean / (open) => void",
          default: "uncontrolled",
          description: "NotificationCenter only: the popover or sheet."
        },
        {
          name: "label",
          type: "string",
          default: "\"Notifications\"",
          description: "NotificationCenter only: the name of the bell and the panel."
        },
        {
          name: "emptyText",
          type: "string",
          default: "\"You are all caught up.\"",
          description: "Shown when a tab has nothing."
        },
        {
          name: "headingLevel",
          type: "2 | 3 | 4",
          default: "3",
          description: "Level of the day headings; set it so heading levels do not skip on your page."
        }
      ]
    }
  ],
  handles: [
    "Shows a bell with an unread count that reads 99+ above 99 and puts the count in the button's accessible name.",
    "Opens the panel in a 400px popover on wide screens and as a full-height sheet below 640px, and NotificationPanel works alone inline.",
    "Splits the list into All, Mentions and Agents tabs, each with its own unread badge, and groups rows by day under Today and Yesterday headings.",
    "Marks one row read or unread, or all rows on the shown tab, through `onRead` and `onReadAll`; you own the read flag.",
    "Gives agent rows a bot mark, a coloured state word (Finished, Needs approval, Failed) and inline buttons that call `onAction` with the action id.",
    "Loads older items when the end of the list scrolls into view or Show older is pressed, and announces new arrivals politely but not on first render."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The bell and the list paint as they are",
      timing: "none"
    },
    {
      state: "Hover the bell",
      moves: "Background and colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Mark read or unread",
      moves: "The dot, the weight and the row tint change",
      timing: "none"
    },
    {
      state: "Switch tab",
      moves: "The list swaps to that type at once",
      timing: "none"
    },
    {
      state: "New notification arrives",
      moves: "A polite status line announces it; the row appears at once",
      timing: "none"
    },
    {
      state: "Open the panel",
      moves: "The popover or the sheet comes from its own component",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "popover",
      title: "Popover",
      note: "Installed with it. It holds the panel on wide screens, aligned to the bell."
    },
    {
      slug: "dialog",
      title: "Dialog",
      note: "Installed with it. Below 640px the panel opens in its sheet form."
    },
    {
      slug: "tabs",
      title: "Tabs",
      note: "Installed with it. The All, Mentions and Agents switch is a small tab list with badges."
    },
    {
      slug: "activity-feed",
      title: "Activity feed",
      note: "Pairs with it: share the same day grouping and relative times for the history view."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
