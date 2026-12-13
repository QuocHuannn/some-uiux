import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sheet",
  title: "Sheet",
  description: "A panel that slides in from any edge, on the native dialog element. Focus stays inside, Escape and the backdrop close it, the page behind does not scroll. The bottom edge is a drawer you pull down.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Run details panel",
    "Filters drawer",
    "Mobile menu",
    "Agent settings"
  ],
  examples: [
    {
      title: "Sheet",
      controls: [],
      registry: [
        "sheet"
      ],
    }
  ],
  registry: [
    "sheet"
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
          name: "side",
          type: "\"left\" | \"right\" | \"top\" | \"bottom\"",
          default: "\"right\"",
          description: "The edge it slides in from."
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
          description: "Width of a left or right sheet: 320, 400 or 512px, never wider than the screen minus 48px."
        },
        {
          name: "dragToDismiss",
          type: "boolean",
          default: "true",
          description: "Bottom sheet only: pull the handle or header down past 30% of its height, or flick it, to close."
        },
        {
          name: "bodyClassName",
          type: "string",
          description: "Replaces the body padding, e.g. for a list that scrolls edge to edge."
        },
        {
          name: "bare",
          type: "boolean",
          default: "false",
          description: "No header, handle or close button: only your children, with your own chrome. The Sidebar's mobile menu is a bare left sheet."
        },
        {
          name: "closeOnLink",
          type: "boolean",
          default: "false",
          description: "A click on a link inside closes it, for navigation."
        },
        {
          name: "onOpen",
          type: "(dialog) => void",
          description: "Runs right after it opens, for custom focus."
        },
        {
          name: "data-autofocus",
          type: "on any child",
          description: "Gets focus when the sheet opens instead of the first focusable element."
        }
      ]
    }
  ],
  handles: [
    "Slides a panel in from the left, right, top or bottom edge through side, on the native dialog element with focus trap and Escape.",
    "Locks page scroll while open, counting open sheets together so the page unlocks only when the last one closes.",
    "Returns focus to whatever opened it, and honours data-autofocus for the control that should take focus first.",
    "Turns the bottom edge into a drawer with a handle: a pull past 30 percent of its height, or a fast flick down, closes it.",
    "Follows the pointer while dragging and settles back when released short of the threshold; a drag upward never closes it.",
    "Can drop its chrome with bare, close when a link inside is clicked with closeOnLink, and call onOpen with the dialog element for custom focus."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. A closed sheet stays off screen",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The panel slides in from its edge over a fading backdrop; it leaves the same way, quicker",
      timing: "280ms, ease out"
    },
    {
      state: "Dragging the drawer",
      moves: "The panel follows the pointer one to one",
      timing: "none"
    },
    {
      state: "Released short",
      moves: "The drawer settles back to its resting place",
      timing: "280ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The slide is dropped and the panel only fades",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "dialog",
      title: "Dialog",
      note: "Pairs with it: the API follows Dialog, so a centred modal can become an edge panel by swapping the component."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. The Close control and footer actions are Buttons."
    },
    {
      slug: "tabs",
      title: "Tabs",
      note: "Pairs with it: a right sheet with Tabs splits a run's logs, input and output."
    }
  ],
  notes: [],
  whenToUse: [
    "A side panel for details or settings that sit beside the page, from the right or left.",
    "A bottom drawer on phones for actions and filters, closed by dragging it down."
  ],
  whenNotToUse: [
    "A short confirmation the user must answer: use [Dialog](/docs/dialog).",
    "A small form anchored to a control: use [Popover](/docs/popover)."
  ]
};

export default meta;
