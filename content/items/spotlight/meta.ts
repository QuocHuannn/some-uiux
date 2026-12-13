import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "spotlight",
  title: "Spotlight",
  description: "A soft light that follows your pointer inside any element: a hero, a card, a stat tile. Drop it inside and it sits behind the content and above the background, fades in on hover and out on leave, and lights the focused control for keyboard users. Exports usePointerLight to drive lights of your own.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Hero panels",
    "Stat tiles",
    "Card hovers",
    "Sign-in panels"
  ],
  examples: [
    {
      title: "Spotlight",
      controls: [
        "Size",
        "Small Medium Large",
        "Colour",
        "Accent Neutral Warm",
        "Follow",
        "Smooth Exact",
        "Light"
      ],
      registry: [
        "spotlight"
      ],
    }
  ],
  registry: [
    "spotlight"
  ],
  props: [
    {
      rows: [
        {
          name: "size",
          type: "number",
          default: "280",
          description: "Diameter of the light in px."
        },
        {
          name: "color",
          type: "string",
          default: "accent (--su-spotlight)",
          description: "The light's colour; its alpha sets the strength."
        },
        {
          name: "follow",
          type: "number",
          default: "0.2",
          description: "Share of the way to the pointer covered per frame, 0 to 1. 1 follows exactly."
        },
        {
          name: "disabled",
          type: "boolean",
          description: "Turn the light off."
        },
        {
          name: "className / style",
          type: "string / CSSProperties",
          description: "Classes and styles for the light's layer, e.g. a blend mode."
        },
        {
          name: "usePointerLight(host, write, options)",
          type: "hook",
          description: "Tracks the pointer and focus-visible over `host` and calls `write({ x, y, o })` once per frame while it changes. Options: follow, disabled."
        },
        {
          name: "Host",
          type: "-",
          description: "The parent element. Spotlight gives it position relative and isolation isolate when they are missing (and removes them on unmount), and clips the light to the parent's radius."
        }
      ]
    }
  ],
  handles: [
    "Places a soft round light under the pointer inside its parent, behind the content and above the parent's background.",
    "Fades the light in on hover and out on leave or when the window loses focus, and moves it straight to a new spot after it has faded out.",
    "Moves the light to a control that gets keyboard focus inside the parent.",
    "Sets the light's diameter with `size`, its colour and strength with `color`, and how closely it follows with `follow`.",
    "Gives the parent a position and a stacking context when it has none, and clips the light to the parent's radius.",
    "Exports `usePointerLight` so other effects can drive their own layers from the same pointer and focus tracking."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The light is out",
      timing: "none"
    },
    {
      state: "Pointer enters",
      moves: "The light fades in under the pointer",
      timing: "about 150ms"
    },
    {
      state: "Pointer moves",
      moves: "The light follows with a light ease",
      timing: "none"
    },
    {
      state: "Pointer leaves",
      moves: "The light fades out",
      timing: "about 150ms"
    },
    {
      state: "Reduced motion",
      moves: "The light appears without a fade where the pointer entered and stays there",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "magic-card",
      title: "Magic card",
      note: "Built on it: a card with the same light on its border and behind its content."
    },
    {
      slug: "dot-spotlight",
      title: "Dot spotlight",
      note: "Pairs with it: Dot Spotlight is a full background; Spotlight lights one element."
    }
  ],
  notes: [],
  whenToUse: [
    "A hero or announcement panel that should feel alive under the pointer without moving its content.",
    "A few stat or feature tiles where a hover light hints that they are interactive."
  ],
  whenNotToUse: [
    "A whole page background: use [Dot Spotlight](/docs/dot-spotlight).",
    "A card that should light its border too: use [Magic Card](/docs/magic-card)."
  ]
};

export default meta;
