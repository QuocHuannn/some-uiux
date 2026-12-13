import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "toast",
  title: "Toast",
  description: "Short notifications in the corner. Several stack up with the newest in front and spread out on hover or focus. A swipe sideways dismisses one; they pause while hovered, can carry one action, and are read out politely.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Saved confirmation",
    "Undo a delete",
    "Run finished",
    "Copy done"
  ],
  examples: [
    {
      title: "Toast",
      controls: [],
      registry: [
        "toast"
      ],
    }
  ],
  registry: [
    "toast"
  ],
  props: [
    {
      rows: [
        {
          name: "title",
          type: "ReactNode",
          description: "Main line."
        },
        {
          name: "description",
          type: "ReactNode",
          description: "Muted second line."
        },
        {
          name: "tone",
          type: "\"neutral\" | \"success\" | \"warning\" | \"danger\"",
          default: "\"neutral\"",
          description: "Colour of the leading dot."
        },
        {
          name: "action",
          type: "{ label, onClick }",
          description: "One button; clicking it also dismisses the toast."
        },
        {
          name: "duration",
          type: "number",
          default: "4500",
          description: "ms before it hides; hovering pauses."
        }
      ]
    }
  ],
  handles: [
    "Mounts one ToastProvider and gives every component a toast function through useToast, which throws if the provider is missing.",
    "Takes a title, a description, a tone of neutral, success, warning or danger, and one action such as Undo that runs and then removes the toast.",
    "Hides each toast after duration (4.5 seconds by default), and pauses the timer while the pointer is over it, then re-arms it for a short grace after leaving.",
    "Keeps at most four on screen in a stack at the bottom right, dropping the oldest when a new one arrives.",
    "Announces through an aria-live polite list, with a Dismiss button on each toast.",
    "Plays an exit before removing a toast, so it leaves the stack instead of vanishing."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The stack is empty until a toast is raised",
      timing: "none"
    },
    {
      state: "Toast arrives",
      moves: "It fades in rising from 4px below",
      timing: "180ms, ease out"
    },
    {
      state: "Toast leaves",
      moves: "It fades and sinks 4px, then leaves the list",
      timing: "120ms, ease out"
    },
    {
      state: "Hover",
      moves: "The hide timer pauses and nothing moves",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "It appears and leaves at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "alert",
      title: "Alert",
      note: "Pairs with it: Alert holds a message that stays in the page, Toast one that fades by itself."
    },
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: a Button handler calls toast after the work is done."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Pairs with it: both float above the page and share one surface style, so a tip and a toast look alike."
    }
  ],
  notes: [],
  whenToUse: [
    "Brief confirmations and background results such as Saved or Run finished, with an optional action."
  ],
  whenNotToUse: [
    "Errors the user must fix in a form: show them by the field: use [Input](/docs/input).",
    "Decisions: use [Dialog](/docs/dialog)."
  ]
};

export default meta;
