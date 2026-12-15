import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "toast",
  title: "Toast",
  description: "Short notifications in the corner. Several stack up with the newest in front and spread out on hover or focus. A swipe sideways dismisses one; a loading toast turns into its result in place, one call dismisses them all, timers pause while you read, and every change is read out politely.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Saved confirmation",
    "Undo a delete",
    "Run finished",
    "Copy done",
    "A deploy or export that reports progress, then its result"
  ],
  examples: [
    {
      title: "Toast",
      controls: [],
      registry: [
        "toast"
      ],
    },
    {
      title: "Loading, updates and many at once",
      controls: ["Deploy", "Succeeds Fails", "Position", "Left Center Right"],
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
      title: "toast(options)",
      rows: [
        { name: "title", type: "ReactNode", description: "Main line." },
        { name: "description", type: "ReactNode", description: "Muted second line." },
        { name: "tone", type: "\"neutral\" | \"success\" | \"warning\" | \"danger\" | \"loading\"", default: "\"neutral\"", description: "Colour of the leading dot, and a word read before the title (\"Error:\"). loading shows a spinner and has no timer until it is updated." },
        { name: "action", type: "{ label, onClick(id) }", description: "One button; clicking it also dismisses the toast." },
        { name: "duration", type: "number", default: "4500", description: "ms before it hides. Hover, focus, a drag or a hidden tab pause every timer; each resumes with what it had left (1.5s at least)." },
        { name: "id", type: "string", description: "Reuse an id that is still on screen to update that toast instead of adding another, e.g. one Archive toast that counts up." },
        { name: "returns", type: "string", description: "The toast's id, for toast.update and toast.dismiss." },
      ],
    },
    {
      title: "useToast()",
      rows: [
        { name: "toast(options)", type: "(options) => string", description: "Shows a toast. Needs a ToastProvider above; throws without one." },
        { name: "toast.update", type: "(id, patch) => void", description: "Changes a toast in place and restarts its timer: the new copy settles in, the height follows. Pass action: undefined to remove the action." },
        { name: "toast.dismiss", type: "(id?) => void", description: "Closes one toast, or all of them without an id." },
      ],
    },
    {
      title: "ToastProvider",
      rows: [
        { name: "position", type: "\"bottom-right\" | \"bottom-center\" | \"bottom-left\"", default: "\"bottom-right\"", description: "Corner of the window. On a phone the stack spans the width either way." },
        { name: "limit", type: "number", default: "4", description: "Most toasts kept at once; the oldest leaves when another arrives." },
        { name: "hotkey", type: "boolean", default: "true", description: "Alt+T moves focus to the front toast and spreads the stack." },
      ],
    },
  ],
  handles: [
    "Mounts one ToastProvider and gives every component a toast function through useToast, which throws if the provider is missing.",
    "Takes a title, a description, a tone of neutral, success, warning or danger, and one action such as Undo that runs and then removes the toast.",
    "Hides each toast after duration (4.5 seconds by default) and pauses every timer while the stack is hovered, focused, dragged or the tab is hidden; each resumes with what it had left.",
    "Keeps at most four on screen (limit) in a stack at the bottom right, left or centre; the oldest leaves when a new one arrives.",
    "A loading toast waits with a spinner until toast.update turns it into a success or an error in place, and the live region reads the change.",
    "toast.dismiss() closes every toast at once, each with its exit.",
    "Alt+T jumps into the stack and Escape closes the focused toast; when a focused toast closes, focus moves to the next one or back to where it was.",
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
      state: "Hover or focus",
      moves: "The stack spreads into a list and every timer pauses",
      timing: "glide, 410ms"
    },
    {
      state: "Update",
      moves: "The new copy settles 4px into place; the stack follows the new height",
      timing: "180ms, glide"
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
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The stack is a labelled polite live list, so new toasts and updates are read out; a tone word (\"Error:\", \"In progress:\") is read before the title so the tone never rests on colour alone. Toasts hidden at the back of the stack and leaving ones are inert.",
        "Alt+T moves focus to the front toast; Tab moves between its buttons and the others once the stack spreads; Escape closes the focused toast without closing a dialog around it.",
      ],
    },
  ],
  whenToUse: [
    "Brief confirmations and background results such as Saved or Run finished, with an optional action.",
    "Async work that should report its result where it started: raise a loading toast, then update it."
  ],
  whenNotToUse: [
    "Errors the user must fix in a form: show them by the field: use [Input](/docs/input).",
    "Decisions: use [Dialog](/docs/dialog)."
  ]
};

export default meta;
