import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tooltip",
  title: "Tooltip",
  description: "A short hint on hover or focus, on any side. Rendered above everything, including dialogs.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Icon button label",
    "Shortcut hint",
    "Truncated name",
    "Disabled reason"
  ],
  examples: [
    {
      title: "Tooltip",
      controls: [],
      registry: [
        "tooltip"
      ],
    }
  ],
  registry: [
    "tooltip"
  ],
  props: [
    {
      rows: [
        {
          name: "content",
          type: "ReactNode",
          description: "Tooltip text. Read as the trigger's description (aria-describedby on the child)."
        },
        {
          name: "description",
          type: "ReactNode",
          description: "Second, muted line."
        },
        {
          name: "side / align",
          type: "\"top\" | \"bottom\" | \"left\" | \"right\" / \"start\" | \"center\" | \"end\"",
          default: "\"top\" / \"center\"",
          description: "Preferred placement. Flips to the opposite side when there is no room and stays 8px inside the viewport."
        },
        {
          name: "delay / closeDelay",
          type: "number",
          default: "300 / 80",
          description: "Hover delays in ms. Keyboard focus shows it at once; Escape hides it."
        },
        {
          name: "TooltipGroup",
          type: "delay?: number, closeDelay?: number",
          default: "- / 140",
          description: "Wrap a row of triggers. They share one tooltip: the first opens after its delay, moving to the next glides the same tooltip over and morphs its size to the new text, with no delay. Jumps instead of gliding under reduced motion."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: "Never show. It also hides itself while the trigger's popup is open (aria-expanded)."
        },
        {
          name: "Popover side / align",
          type: "\"top\" | \"bottom\" / \"start\" | \"center\" | \"end\"",
          default: "\"bottom\" / \"start\"",
          description: "Same floating engine. Focus moves into the panel; Tab continues after the trigger."
        },
        {
          name: "arrow",
          type: "boolean",
          default: "false",
          description: "Draws a small arrow toward the trigger."
        }
      ]
    }
  ],
  handles: [
    "Wraps one child, usually a button or link, and shows content on hover after delay (about a third of a second) or on keyboard focus at once.",
    "Adds an optional muted description line under the hint, and describes the child itself through aria-describedby while it shows.",
    "Opens in a portal with side and align, flips when there is no room, and keeps pointer events off the bubble.",
    "Hides on Escape, on pointer down and on blur, and hides itself while the trigger has aria-expanded true, so it never covers an open menu.",
    "Warms up: a second tooltip opened within a moment of the last close appears with no fade, which suits a sweep along a toolbar.",
    "Skips touch pointers, and disabled keeps the trigger working while never showing the hint."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The bubble is not mounted until it opens",
      timing: "none"
    },
    {
      state: "Hover or focus",
      moves: "The bubble fades in after the delay",
      timing: "120ms, opacity only"
    },
    {
      state: "Next tooltip in a sweep",
      moves: "It appears with no fade at all",
      timing: "none"
    },
    {
      state: "Pointer leaves",
      moves: "After a short close delay the bubble fades out a little quicker",
      timing: "120ms, opacity only"
    },
    {
      state: "Reduced motion",
      moves: "It appears and unmounts at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: an icon-only Button gets its name hint from a Tooltip."
    },
    {
      slug: "kbd",
      title: "Kbd",
      note: "Pairs with it: put a Kbd in the content to show the shortcut."
    },
    {
      slug: "menu",
      title: "Menu",
      note: "Pairs with it: the Tooltip on a Menu trigger steps aside while the menu is open."
    }
  ],
  notes: [],
  whenToUse: [
    "A short hint for an icon button or a truncated label, on hover and focus."
  ],
  whenNotToUse: [
    "Content with links or controls: use [Popover](/docs/popover).",
    "Information the user needs on touch screens: there is no hover there."
  ]
};

export default meta;
