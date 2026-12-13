import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "drawer",
  title: "Drawer",
  description: "A bottom sheet with its own trigger. It slides up over a dimmed page, follows your finger when you pull it down, and returns focus to the button that opened it.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Pick a model on a phone",
    "Run details",
    "Filters on mobile",
    "Approve a tool call",
    "Share sheet"
  ],
  examples: [
    {
      title: "Drawer",
      controls: [],
      registry: [
        "drawer"
      ],
    }
  ],
  registry: [
    "drawer"
  ],
  props: [
    {
      rows: [
        {
          name: "trigger",
          type: "ReactElement",
          description: "Opens the drawer. Cloned with onClick, aria-haspopup and aria-expanded."
        },
        {
          name: "open / defaultOpen / onOpenChange",
          type: "boolean / boolean / (open) => void",
          description: "Controlled or uncontrolled."
        },
        {
          name: "title / description",
          type: "ReactNode",
          description: "The header. Give a label instead when there is no title."
        },
        {
          name: "height",
          type: "\"auto\" | \"half\" | \"full\"",
          default: "\"auto\"",
          description: "Fit the content up to 85% of the screen, or fix the height."
        },
        {
          name: "children / footer",
          type: "ReactNode | (close) => ReactNode",
          description: "Content and a muted action strip. A function gets close."
        },
        {
          name: "dragToDismiss",
          type: "boolean",
          default: "true",
          description: "Pull the handle or header down to close."
        },
        {
          name: "Motion",
          type: "280ms ease-out",
          description: "Transform and opacity only, the same slide as Sheet. Reduced motion fades."
        }
      ]
    }
  ],
  handles: [
    "Slides up from the bottom edge over a dimmed backdrop and slides back down on close.",
    "Dismisses by pulling the handle or the header down, past 30% of its height or with a quick flick, and follows the finger while you drag.",
    "Traps focus while open, closes on Escape or the backdrop, locks the page scroll and returns focus to the trigger.",
    "Takes a trigger, so it opens itself, or stays controlled with open and onOpenChange.",
    "Fits its content up to 85% of the screen, or fixes the height at half or full.",
    "Hands your content a close function, so a row or a button inside can dismiss it."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It is closed and takes no space",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The panel slides up and the backdrop fades in",
      timing: "280ms, ease out"
    },
    {
      state: "Close",
      moves: "The panel slides down and the backdrop fades out",
      timing: "about 190ms, ease out"
    },
    {
      state: "Drag",
      moves: "The panel follows the pointer with no easing",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The panel fades instead of sliding",
      timing: "opacity only"
    }
  ],
  worksWith: [
    {
      slug: "sheet",
      title: "Sheet",
      note: "Built on it: a Drawer is a Sheet from the bottom with its own trigger."
    },
    {
      slug: "dialog",
      title: "Dialog",
      note: "Use a Dialog on desktop and a Drawer under 640px."
    }
  ],
  notes: [],
  whenToUse: [
    "A short task on a phone: pick a model, set filters, approve a call, from a bottom edge."
  ],
  whenNotToUse: [
    "A tall panel from the side: use [Sheet](/docs/sheet).",
    "A confirmation on desktop: use [Dialog](/docs/dialog)."
  ]
};

export default meta;
