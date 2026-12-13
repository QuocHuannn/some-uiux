import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "user-menu",
  title: "User Menu",
  description: "The account menu behind an avatar: who is signed in and on which plan, a few account rows, theme and status switches, and a sign out that waits for your auth call. A bottom sheet on phones.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Account menu",
    "Sign out control",
    "Presence status",
    "Theme choice in header"
  ],
  examples: [
    {
      title: "User Menu",
      controls: [],
      registry: [
        "user-menu"
      ],
    }
  ],
  registry: [
    "user-menu"
  ],
  props: [
    {
      rows: [
        {
          name: "user",
          type: "{ name, email?, image?, plan? }",
          description: "Who is signed in. The photo falls back to initials; plan shows as a small accent badge after the name. Long names and emails are cut with an ellipsis."
        },
        {
          name: "items",
          type: "UserMenuItem[] | UserMenuItem[][]",
          description: "Account rows: id, label, icon?, shortcut?, href?, target?, disabled?, textValue?. Nested arrays become sections."
        },
        {
          name: "onSelect",
          type: "(item) => void",
          description: "A row was picked; the menu closes. Link rows navigate as real links."
        },
        {
          name: "theme / onThemeChange",
          type: "\"light\" | \"dark\" | \"system\"",
          description: "Shows the theme switch. Picking keeps the menu open; Left and Right change it from the keyboard."
        },
        {
          name: "status / onStatusChange",
          type: "\"available\" | \"busy\" | \"away\"",
          description: "Optional status switch and a presence mark on the avatar. Each status has its own shape, not only a colour."
        },
        {
          name: "onSignOut",
          type: "() => unknown",
          description: "Shows Sign out. Return a promise to keep the menu open with a spinner and aria-busy until it settles."
        },
        {
          name: "badge",
          type: "ReactNode",
          description: "A small mark on the avatar's corner (a plan star, a verified tick) on a ring in the background colour, in the trigger and the panel header. Bottom-right, top-right when the presence mark shows. Decorative; name it with badgeLabel."
        },
        {
          name: "badgeLabel",
          type: "string",
          description: "What the badge means, added to the trigger name: \"Account: Noor Haddad, Pro\"."
        },
        {
          name: "signOutLabel",
          type: "string",
          default: "\"Sign out\"",
          description: "Text of the sign out row."
        },
        {
          name: "showName",
          type: "boolean",
          default: "false",
          description: "Name and chevron next to the avatar from 640px up."
        },
        {
          name: "compact",
          type: "boolean",
          default: "false",
          description: "A 24px avatar in a 32px hit area, the size of the icon buttons beside it in a header."
        },
        {
          name: "align",
          type: "\"start\" | \"end\"",
          default: "\"end\"",
          description: "Panel edge lined up with the trigger. The panel is 272px and stays 8px inside the viewport."
        },
        {
          name: "sheet",
          type: "\"auto\" | \"never\"",
          default: "\"auto\"",
          description: "Below 640px the panel opens as a bottom sheet (drag down to close; no drag with reduced motion)."
        },
        {
          name: "open / onOpenChange",
          type: "boolean",
          description: "Controlled open state."
        },
        {
          name: "aria-label",
          type: "string",
          default: "\"Account: <name>\"",
          description: "Name of the trigger; the status is added to it."
        }
      ]
    }
  ],
  handles: [
    "Shows an avatar trigger with the name, email and a plan Badge in the panel header, and an accessible name built from the user, badge label and status.",
    "Lists account rows from one array or from several arrays that become sections, with links, shortcut hints and disabled rows.",
    "Adds a Light, Dark and System switch when you pass onThemeChange, and a Available, Busy and Away switch with a presence dot on the trigger when you pass onStatusChange.",
    "Runs a Sign out row from onSignOut, and when it returns a promise keeps the menu open with a Spinner until the promise settles.",
    "Opens as a bottom sheet below 640px that you can drag down to close, unless sheet is never, and stays a popover aligned to the end elsewhere.",
    "Moves by arrow keys across rows, whole switches and Sign out, switches options with the left and right arrows, and matches typed text to row labels."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The panel is closed",
      timing: "none"
    },
    {
      state: "Popover open",
      moves: "The panel fades in under the avatar",
      timing: "120ms, opacity only"
    },
    {
      state: "Sheet open",
      moves: "The sheet rises from the bottom edge while the backdrop fades in",
      timing: "280ms, ease out"
    },
    {
      state: "Switch change",
      moves: "The thumb behind the chosen theme or status slides across",
      timing: "120ms, ease out"
    },
    {
      state: "Signing out",
      moves: "A Spinner replaces the label and the status is announced; the menu stays open",
      timing: "none"
    },
    {
      state: "Sheet drag",
      moves: "The sheet follows the pointer with no transition, and closes past a distance or speed",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The sheet appears in place and the drag handle is hidden",
      timing: "0ms"
    }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
