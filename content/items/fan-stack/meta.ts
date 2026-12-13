import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "fan-stack",
  title: "Fan Stack",
  description: "A stack of cards that fans out like a hand of playing cards when you hover or focus it, and folds back when you leave. A tap toggles it on touch. Each card is a slot, so it holds an image or any node. Transform-only, and it stays put on first render and with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Recent runs",
    "Template picker",
    "Document pile",
    "Model cards"
  ],
  examples: [
    {
      title: "Fan Stack",
      controls: [
        "Cards",
        "3 4 5",
        "Spread",
        "36deg36deg",
        "36deg",
        "Gap",
        "48px48px",
        "48px"
      ],
      registry: [
        "fan-stack"
      ],
    }
  ],
  registry: [
    "fan-stack"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "One child per card, up to 5. The count comes from the children."
        },
        {
          name: "spread",
          type: "number",
          default: "36",
          description: "Total angle of the fan in degrees, first card to last."
        },
        {
          name: "gap",
          type: "number",
          default: "48",
          description: "Sideways shift between neighbouring cards when fanned, in px."
        },
        {
          name: "open / onOpenChange",
          type: "boolean / (open) => void",
          description: "Control it yourself. Leave open out to let hover, focus and tap decide."
        },
        {
          name: "label",
          type: "string",
          default: "\"Card stack\"",
          description: "Accessible name of the group. It is focusable, so keyboard focus fans it too."
        },
        {
          name: "className",
          type: "string",
          default: "\"h-56 w-40\"",
          description: "Size of the stack and of every card."
        },
        {
          name: "cardClassName",
          type: "string",
          description: "Classes for each card wrapper: radius, border, shadow."
        },
        {
          name: "Motion",
          type: "-",
          description: "Transform only. Fans in 180ms with a 40ms stagger on the first 4 cards, restacks in 120ms with none, both on the out easing. Nothing plays on first render; reduced motion shows the final state at once."
        }
      ]
    }
  ],
  handles: [
    "Stacks up to five children as cards with a slight offset and tilt, the middle card straight and on top.",
    "Fans the cards on hover or keyboard focus, rotating each around a point below the stack and shifting it sideways.",
    "Sets the size of the fan with `spread` in degrees and `gap` in pixels, and restyles each card wrapper with `cardClassName`.",
    "Toggles on a tap for touch pointers, and restacks on leave or when focus leaves the group.",
    "Takes `open` and `onOpenChange` for a controlled stack, and reports a change only when the open state really flips.",
    "Exposes the stack as a focusable group named by `label`, which defaults to \"Card stack\"."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The cards paint in their rest pose",
      timing: "none"
    },
    {
      state: "Fan out",
      moves: "Each card rotates and shifts, one after another",
      timing: "180ms, ease out, up to 4 steps of 40ms"
    },
    {
      state: "Restack",
      moves: "All cards return together with no stagger",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The cards change pose at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "card",
      title: "Card",
      note: "Pairs with it: each child of the stack can be the content of a card."
    },
    {
      slug: "parallax-card",
      title: "Parallax card",
      note: "Pairs with it: a stack of these is a pile of tiles that lean one at a time."
    }
  ],
  notes: [],
  whenToUse: [
    "A few related images or cards in a small space, such as a gallery teaser, a set of templates or a hand of options, where hovering reveals them all.",
    "A launch or portfolio section that wants one playful, tactile moment without a carousel."
  ],
  whenNotToUse: [
    "Content people must read or compare side by side: a fanned card is partly covered, so lay those out in a grid.",
    "A single card that should react to the pointer: use [Parallax Card](/docs/parallax-card)."
  ]
};

export default meta;
