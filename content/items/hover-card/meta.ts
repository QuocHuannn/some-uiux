import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "hover-card",
  title: "Hover Card",
  description: "A preview that opens when the pointer rests on a link or focus lands on it. It stays open while you move into it. On a touch screen the first tap shows the card and the second follows the link.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Agent profile preview",
    "Run link preview",
    "Mention details",
    "Model info on hover"
  ],
  examples: [
    {
      title: "Hover Card",
      controls: [],
      registry: [
        "hover-card"
      ],
    }
  ],
  registry: [
    "hover-card"
  ],
  props: [
    {
      rows: [
        {
          name: "trigger",
          type: "ReactElement",
          description: "One element, usually a link. It gets aria-describedby while the card is open."
        },
        {
          name: "children",
          type: "ReactNode",
          description: "The card. Without `interactive` it cannot be reached with Tab, so keep it informational: nothing here may be the only way to something."
        },
        {
          name: "interactive",
          type: "boolean",
          default: "false",
          description: "The card holds buttons or links. Tab from the focused trigger moves into the card; Tab past its last control or Shift+Tab from its first returns to the page order and closes it. No focus trap. The trigger gets aria-haspopup=\"dialog\" and aria-controls instead of aria-describedby, and the card is a labelled, non-modal dialog."
        },
        {
          name: "label",
          type: "string",
          description: "Accessible name of an interactive card. Default: the trigger's own text."
        },
        {
          name: "openDelay / closeDelay",
          type: "number (ms)",
          default: "500 / 200",
          description: "Rest time before opening. Time to cross the gap into the card before it closes. Focus opens it at once."
        },
        {
          name: "side / align",
          type: "\"top\" | \"bottom\" | \"left\" | \"right\" / \"start\" | \"center\" | \"end\"",
          default: "\"bottom\" / \"center\"",
          description: "Placement; it flips when there is no room."
        },
        {
          name: "open / onOpenChange",
          type: "boolean / (open) => void",
          description: "Optional control."
        },
        {
          name: "width",
          type: "number",
          default: "288",
          description: "Card width in px, never wider than the screen."
        },
        {
          name: "inline",
          type: "boolean",
          default: "false",
          description: "For a term inside running text: the wrapper is a plain inline span, so a trigger of several words wraps with the line. Leave it off for a button or an avatar."
        },
        {
          name: "touch",
          type: "behaviour",
          description: "No hover on touch: the first tap opens the card and holds the link back, a tap while open follows it, a tap outside closes it."
        },
        {
          name: "keys",
          type: "Escape / Tab / Shift+Tab",
          description: "Escape closes the card and, from inside an interactive card, returns focus to the trigger. Tab and Shift+Tab move through an interactive card as above."
        }
      ]
    }
  ],
  handles: [
    "Opens a preview card after the pointer rests on the trigger for openDelay, half a second by default, and opens at once on keyboard focus.",
    "Stays open while the pointer is over the trigger or the card, and closes closeDelay after it leaves, a fifth of a second by default.",
    "Closes on Escape or a press outside. Read-only, the trigger is described by the card while it is open; interactive, it announces a labelled non-modal dialog (aria-haspopup, aria-controls).",
    "With interactive, Tab from the trigger enters the card, and Tab past its last control or Shift+Tab from its first leaves it and closes it, with no focus trap.",
    "Treats the first touch tap as the open, so a link trigger does not navigate until the second tap.",
    "Renders in a portal with side, align and a width in pixels, and flips when the card would run off screen."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The card is not mounted until it opens",
      timing: "none"
    },
    {
      state: "Pointer rests",
      moves: "After the open delay the card fades in",
      timing: "120ms, opacity only"
    },
    {
      state: "Pointer leaves",
      moves: "After the close delay the card fades out a little quicker",
      timing: "120ms, opacity only"
    },
    {
      state: "Keyboard focus",
      moves: "The card opens at once with the same fade",
      timing: "120ms, opacity only"
    },
    {
      state: "Tab into the card",
      moves: "Interactive only: focus moves to its first control, nothing animates",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "It appears and unmounts at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Pairs with it: Tooltip is for one short line, HoverCard for a richer preview."
    },
    {
      slug: "avatar",
      title: "Avatar",
      note: "Pairs with it: an avatar or a mention is the usual trigger."
    },
    {
      slug: "popover",
      title: "Popover",
      note: "Pairs with it: use Popover when the content is needed or opens on a click; a HoverCard with interactive is for extras that appear on hover."
    }
  ],
  notes: [],
  whenToUse: [
    "A preview of the thing a link points to: a profile, a run, a repository, shown when the pointer rests on it."
  ],
  whenNotToUse: [
    "A short label for an icon button: use [Tooltip](/docs/tooltip).",
    "Information people must have, or content that opens on a click: use [Popover](/docs/popover)."
  ]
};

export default meta;
