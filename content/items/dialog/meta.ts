import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dialog",
  title: "Dialog",
  description: "A modal on the native dialog element: focus stays inside, Escape and a click on the backdrop close it.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Confirm a delete",
    "Rename a project",
    "Approve a tool call",
    "Edit an agent prompt"
  ],
  examples: [
    {
      title: "Dialog",
      controls: [],
      registry: [
        "dialog"
      ],
    }
  ],
  registry: [
    "dialog"
  ],
  props: [
    {
      rows: [
        {
          name: "open / onOpenChange",
          type: "boolean / (open) => void",
          description: "Controlled."
        },
        {
          name: "title / description",
          type: "ReactNode",
          description: "Heading and supporting text; linked with aria-labelledby / aria-describedby."
        },
        {
          name: "footer",
          type: "ReactNode",
          description: "Actions on a muted strip at the bottom."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "Max width."
        },
        {
          name: "data-autofocus",
          type: "on any child",
          description: "Gets focus when the dialog opens instead of the first focusable element."
        },
        {
          name: "actions",
          type: "ReactNode",
          description: "Small buttons in the header before Close, e.g. a Hide that keeps work running. Ghost size=\"sm\" buttons fit."
        }
      ]
    }
  ],
  handles: [
    "Wraps the native dialog element, so showModal gives a focus trap, top-layer stacking and Escape to cancel without extra code.",
    "Takes open and onOpenChange, so Escape, the Close button and a click on the backdrop all report false to you.",
    "Names itself from title and describes itself from description through aria-labelledby and aria-describedby.",
    "Focuses the first control on open, or any element marked data-autofocus, which suits a confirm dialog that should land on Cancel.",
    "Puts the actions in the footer slot on a muted strip, and sets width with size sm, md or lg.",
    "Opens as a bottom sheet below 640px when sheet is set, full width with a rounded top edge."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. A closed dialog costs nothing on screen",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The panel fades in rising 4px while the backdrop fades; it leaves the same way, quicker",
      timing: "180ms, ease out"
    },
    {
      state: "Open as sheet on a phone",
      moves: "The panel slides up from the bottom edge and back down on close",
      timing: "180ms, ease out"
    },
    {
      state: "Close button hover",
      moves: "The ghost button background changes",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The panel and backdrop only fade, with no rise or slide",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. The Close icon and the footer actions are Buttons."
    },
    {
      slug: "sheet",
      title: "Sheet",
      note: "Pairs with it: Sheet takes the same props when the content wants an edge panel instead of a centred one."
    },
    {
      slug: "alert",
      title: "Alert",
      note: "Pairs with it: use Alert for a message inline and Dialog when the user must answer."
    }
  ],
  notes: [],
  whenToUse: [
    "Focused tasks or confirmations that must be finished or dismissed before going on."
  ],
  whenNotToUse: [
    "Small extra details next to a control: use [Popover](/docs/popover).",
    "Status messages: use [Toast](/docs/toast)."
  ]
};

export default meta;
