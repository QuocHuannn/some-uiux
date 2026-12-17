import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "integrations-directory",
  "title": "Integrations Directory",
  "description": "The connectors a workspace can add, as a grid: search, a status filter with counts, a category and the sort. Connect opens a dialog with what the connector may access, Disconnect asks first, and each card opens a sheet with the account, the last sync, Sync now, permissions and settings. Logos are neutral monograms on a tint.",
  "section": "Blocks",
  "category": "Operations",
  "usedFor": [
    "Integrations settings page",
    "App marketplace",
    "Connected accounts",
    "Data source picker",
    "Connector catalogue"
  ],
  "examples": [
    {
      "title": "Integrations Directory",
      "controls": [],
      "registry": [
        "integrations-directory"
      ],
    },
    {
      "title": "Connect in place",
      "controls": [],
      "registry": [
        "integrations-directory"
      ],
    }
  ],
  "registry": [
    "integrations-directory"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "integrations",
          "type": "Integration[]",
          "description": "Each with name, category, description, monogram or icon, tint, connected, account, lastSync, permissions, badge and settings."
        },
        {
          "name": "onConnect",
          "type": "(integration, { signal, report }) => Promise<{ account?, synced? } | void>",
          "description": "Connects after the dialog. Reject with an Error to show it and offer Try again. With progress, call report({ step: \"authorizing\" }) and report({ step: \"syncing\", synced, total? }) as the sign-in and first sync move on, honour signal (Cancel or unmount aborts it), and return synced for the announcement."
        },
        {
          "name": "progress",
          "type": "boolean",
          "default": "false",
          "description": "Opt-in. After the confirm the dialog closes and the card carries the connection: Opening sign-in, Waiting for approval, then Syncing 380 of 1,840 over a 2px line along its bottom edge. Connect becomes Cancel on the same button, so focus stays put, and a failure stays on the card with its reason and Try again. Each step is announced."
        },
        {
          "name": "onDisconnect",
          "type": "(integration) => Promise<void>",
          "description": "Disconnects after the confirm. A rejection keeps it connected."
        },
        {
          "name": "onSync",
          "type": "(integration) => Promise<void>",
          "description": "Adds Sync now to the detail sheet."
        },
        {
          "name": "onSettingChange",
          "type": "(integration, settingId, enabled) => void",
          "description": "A settings switch in the sheet."
        },
        {
          "name": "defaultFilter",
          "type": "\"all\" | \"connected\" | \"available\"",
          "default": "\"all\"",
          "description": "The status it opens on."
        },
        {
          "name": "now",
          "type": "number",
          "description": "A fixed now for demos; otherwise the sync times move on each minute."
        },
        {
          "name": "title / description",
          "type": "ReactNode",
          "default": "\"Integrations\"",
          "description": "The header."
        }
      ]
    }
  ],
  "handles": [
    "Filters by text, status (with counts) and category, sorts by name, and shows Clear filters when nothing matches.",
    "Connects through a dialog that lists what the connector may access, busy while it works, with the error and Try again when it fails.",
    "Disconnects only after a destructive confirm that says what stops and what stays.",
    "Opens a detail sheet from the card: account, last sync with Sync now, permissions and settings switches, and Connect or Disconnect.",
    "Keeps the connected state it is told about; every write is a callback."
  ],
  "states": [
    {
      "state": "Connect",
      "moves": "The button is busy, then the card reads Connected · synced just now",
      "timing": "your promise"
    },
    {
      "state": "Open a card",
      "moves": "The sheet slides in from the right",
      "timing": "280ms, ease out"
    },
    {
      "state": "Confirm",
      "moves": "The dialog fades in, a bottom sheet on phones",
      "timing": "180ms"
    },
    {
      "state": "Reduced motion",
      "moves": "Dialogs and sheets fade only",
      "timing": "0ms"
    }
  ],
  "worksWith": [
    {
      "slug": "mcp-servers",
      "title": "MCP Servers",
      "note": "Tool-level permissions for the servers an agent uses."
    },
    {
      "slug": "integrations-section",
      "title": "Integrations Section",
      "note": "The marketing version of the same list."
    },
    {
      "slug": "template-users-admin",
      "title": "Users Admin",
      "note": "Another settings page of an admin console."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "Each card's name is a button that opens its sheet (the whole card is its click target) and its action says which connector it acts on. The status filter is a radio group; the result count and connect results are announced politely, errors are alerts.",
        "Status is a word with its dot, never colour alone. Dialogs and sheets trap focus, close on Escape and return focus."
      ]
    }
  ],
  "whenToUse": [
    "A settings page of connectors to add and manage.",
    "A catalogue of apps with connected state."
  ],
  "whenNotToUse": [
    "Per-tool permissions for an agent's servers: use [MCP Servers](/docs/mcp-servers).",
    "A marketing logo grid: use [Integrations Section](/docs/integrations-section)."
  ]
};

export default meta;
