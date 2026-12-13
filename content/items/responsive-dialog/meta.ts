import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "responsive-dialog",
  title: "Responsive Dialog",
  description: "One dialog that is a centred modal on wide screens and a bottom drawer you pull down to dismiss on phones. Switching keeps the content and what was typed.",
  section: "Components",
  category: "Overlays",
  usedFor: ["Create and edit forms that open from a list", "Confirmations that must work one-handed on a phone", "Share, invite and export panels", "Filters on a mobile layout"],
  examples: [{ title: "Responsive Dialog", controls: ["Layout", "Auto · Dialog · Drawer"], registry: ["responsive-dialog"] }],
  registry: ["responsive-dialog"],
  props: [
    {
      rows: [
        { name: "trigger", type: "ReactElement", description: "Opens it; cloned with onClick, aria-haspopup, aria-expanded and aria-controls." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean", default: "false", description: "Controlled or uncontrolled." },
        { name: "title / description", type: "ReactNode", description: "Heading and a muted line; they name and describe the dialog." },
        { name: "children", type: "ReactNode | (close, mode) => ReactNode", description: "The body. The function form can adapt to \"dialog\" or \"drawer\"." },
        { name: "footer", type: "ReactNode | (close, mode) => ReactNode", description: "Actions, primary last: a row on the right in the dialog, stacked full width with the primary on top in the drawer." },
        { name: "breakpoint", type: "number", default: "640", description: "Below this viewport width (px) it is a drawer." },
        { name: "mode", type: "\"auto\" | \"dialog\" | \"drawer\"", default: "\"auto\"", description: "Force one layout." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "Width of the centred dialog." },
        { name: "dragToDismiss", type: "boolean", default: "true", description: "Pull the drawer's handle or header down to close it." },
        { name: "bodyClassName / className", type: "string", description: "Body padding (default px-5 py-2) and the dialog element." }
      ]
    }
  ],
  handles: [
    "Keeps one native <dialog> and changes its layout, so turning a phone or resizing a window never remounts the content or loses a half-typed form.",
    "Traps focus and closes on Escape for free (native modal), focuses an element marked data-autofocus, and returns focus to what opened it.",
    "Closes on a click on the backdrop and locks the page scroll while open, shared with other open dialogs.",
    "As a drawer: a handle, full width on the bottom edge with the safe area kept clear, and a pull-down that closes past 30% of its height or on a flick.",
    "Stacks the footer actions full width in the drawer, primary on top within reach of a thumb."
  ],
  states: [
    { state: "First render", moves: "Closed; the server assumes the dialog layout", timing: "none" },
    { state: "Open as dialog", moves: "Fades in and rises 4px over a fading backdrop", timing: "180ms, ease out" },
    { state: "Open as drawer", moves: "Slides up from the bottom edge", timing: "280ms, ease out" },
    { state: "Dragging", moves: "Follows the finger; released short of the threshold, slides back", timing: "280ms, ease out" },
    { state: "Close", moves: "The same way out, two thirds as long", timing: "120ms or 187ms" },
    { state: "Reduced motion", moves: "Fades only", timing: "180ms" }
  ],
  worksWith: [
    { slug: "dialog", title: "Dialog", note: "Alternative: Dialog's `sheet` prop restyles it for phones without the drag or the stacked footer." },
    { slug: "drawer", title: "Drawer", note: "Alternative: a bottom sheet at every width." },
    { slug: "input", title: "Input", note: "Pairs with it: the fields of a create form." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is a native modal <dialog>, named by its title (aria-labelledby) and described by its description: focus is trapped, the page behind is inert and Escape closes it. Dragging is an extra: the close button, Escape and the backdrop always work, and the handle is decorative."
      ]
    }
  ],
  whenToUse: ["A short task that interrupts the page and must be comfortable on phones and desktops."],
  whenNotToUse: ["Long multi-step flows: give them a page.", "Side content people keep open while working: use a [Sheet](/docs/sheet)."]
};

export default meta;
