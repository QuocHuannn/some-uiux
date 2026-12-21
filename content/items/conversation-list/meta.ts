import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "conversation-list",
  title: "Conversation List",
  description: "The history column of a chat app: a search box, pinned chats, groups for today, yesterday and earlier, inline rename and a row menu. One tab stop, arrow keys between rows. It owns no dialogs: you confirm a delete and remove the row.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Chat history sidebar",
    "Pin a chat",
    "Rename a chat",
    "Search past chats",
    "Delete a chat"
  ],
  examples: [
    {
      title: "Conversation List",
      controls: [
        "Search Pin Rename Delete"
      ],
      registry: [
        "conversation-list"
      ],
    },
    {
      title: "Empty",
      controls: [],
      registry: [
        "conversation-list"
      ],
    },
    {
      title: "Archive and restore",
      controls: [],
      registry: [
        "conversation-list"
      ],
    }
  ],
  registry: [
    "conversation-list"
  ],
  props: [
    {
      rows: [
        {
          name: "conversations",
          type: "{ id, title, updatedAt, pinned?, archived? }[]",
          description: "updatedAt is a Date, a timestamp or an ISO string. Order does not matter: groups are sorted newest first. An archived chat leaves the day groups for the Archived section."
        },
        {
          name: "activeId / onSelect",
          type: "string | null / (id) => void",
          description: "The open chat gets aria-current. onSelect is called on click and Enter."
        },
        {
          name: "onRename",
          type: "(id, title) => void",
          description: "Adds Rename to the row menu and F2. Blank or unchanged titles are ignored; the title is trimmed to 120 characters."
        },
        {
          name: "onDelete",
          type: "(conversation) => void",
          description: "Adds Delete to the row menu and the Delete key. Confirm, then remove the row; focus moves to the next row."
        },
        {
          name: "onPin",
          type: "(id, pinned) => void",
          description: "Adds Pin or Unpin. Pinned chats sit in a group at the top."
        },
        {
          name: "onArchive",
          type: "(id, archived) => void",
          description: "Adds Archive, or Unarchive on an archived chat, to the row menu. Archived chats sit in a folded Archived section under the day groups, with or without this prop; the section appears only once there is one."
        },
        {
          name: "search / searchPlaceholder",
          type: "boolean / string",
          default: "true / \"Search chats\"",
          description: "Filters titles by every typed word, ignoring case and accents. Escape clears it; Down moves to the first row."
        },
        {
          name: "now",
          type: "Date | number | string",
          default: "now",
          description: "Fix the clock so day groups are stable in tests and docs."
        },
        {
          name: "empty",
          type: "ReactNode",
          default: "\"No chats yet…\"",
          description: "Shown when conversations is empty."
        }
      ]
    }
  ],
  handles: [
    "Groups chats into Pinned, Today, Yesterday and Earlier by updatedAt, newest first, and leaves out groups that are empty.",
    "Filters as you type in the search box, matching every word of the query in a title and ignoring case and accents.",
    "Renames in place with F2 or the row menu, trims the new title to 120 characters, and keeps it only when it differs from the old one.",
    "Asks the host to delete with the Delete key or the row menu, then moves focus to the next row, or the previous one, after the row goes.",
    "Keeps the list to one tab stop, with Up, Down, Home and End moving between rows and Enter opening a chat.",
    "Folds the Archived section away with its count, opens it while a search is running so matches there are not hidden, and keeps focus on a chat that moves between the day groups and the archive.",
    "Marks the open chat with aria-current, and shows your empty content or a \"No chats match\" line when nothing is listed."
  ],
  states: [
    {
      state: "Any change",
      moves: "Search, rename, pin and delete update the list at once",
      timing: "none"
    },
    {
      state: "Row hover or focus",
      moves: "The row background and text colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Row actions",
      moves: "The more button fades in on hover or focus",
      timing: "120ms, ease out"
    },
    {
      state: "Archived section opens",
      moves: "The chevron turns and the archived chats fold open",
      timing: "200ms"
    },
    {
      state: "Rename starts",
      moves: "The title swaps to an input at once",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "input",
      title: "Input",
      note: "Installed with it. Holds the search box and the inline rename field."
    },
    {
      slug: "menu",
      title: "Menu",
      note: "Installed with it. The row menu offers Pin, Rename and Delete."
    },
    {
      slug: "chat-composer",
      title: "Chat composer",
      note: "Pairs with it: pick a chat here, then write the next prompt in the composer."
    }
  ],
  notes: [],
  whenToUse: [
    "The history column of a chat app: find, pin, rename and delete past conversations.",
    "A sidebar list of saved threads grouped by day."
  ],
  whenNotToUse: [
    "A whole chat screen with the thread and composer: use [Chat App](/docs/screen-chat).",
    "Searching everything in the app: use [Command Menu](/docs/command-menu)."
  ]
};

export default meta;
