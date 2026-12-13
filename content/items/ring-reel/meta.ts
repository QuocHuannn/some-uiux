import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ring-reel",
  title: "Ring Reel",
  description: "Cards riding an ellipse: one rotation value sets every card's position, size and stacking. It steps one card and holds, drags with a snap, turns with the arrow keys and shrinks to fit any width.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Landing page gallery",
    "Screens of a product",
    "Template showcase",
    "Logo or quote reel"
  ],
  examples: [
    {
      title: "Ring Reel",
      controls: ["Cards", "Back scale", "Spread", "Depth", "Autoplay"],
      registry: [
        "ring-reel"
      ],
    },
    {
      title: "Belt",
      controls: [],
      registry: [
        "ring-reel"
      ],
    }
  ],
  registry: [
    "ring-reel"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "{ id, label, content, caption? }[]",
          description: "The cards. content is anything: an image or live content (scale a real block down with a transform, inert and aria-hidden); it fills the card. label is what a screen reader hears. caption shows under the face on the front card only."
        },
        {
          name: "backOpacity",
          type: "number",
          default: "0.15",
          description: "Opacity of a card at the back of the ring (0 to 1). The back fades, so the centre label never reads over a card."
        },
        {
          name: "centerLabel",
          type: "ReactNode",
          description: "Words in the middle of the ring. Cards that pass in front cover them; on a narrow ring (cards below 60% size) it is hidden."
        },
        {
          name: "cardWidth / cardHeight",
          type: "number",
          default: "280 / 360",
          description: "Card size in px at full scale. The ring shrinks the cards to fit the width it is in."
        },
        {
          name: "minScale",
          type: "number",
          default: "0.55",
          description: "Scale of a card at the back of the ring (0.3 to 1)."
        },
        {
          name: "radiusRatio",
          type: "number",
          default: "0.3",
          description: "The ellipse's vertical radius as a share of the horizontal one: higher is a deeper ring."
        },
        {
          name: "spread",
          type: "number",
          default: "1",
          description: "How far the ring reaches across the stage (0.5 to 1). At 1 the side cards touch the edges."
        },
        {
          name: "centerOffset",
          type: "number",
          default: "0",
          description: "Moves the ring's centre down (positive) or up, as a share of the card height."
        },
        {
          name: "fill",
          type: "number",
          default: "8",
          description: "Fewest cards on the ring (14 for a belt). Items repeat whole until there are this many; the copies are aria-hidden and inert."
        },
        {
          name: "autoplay / hold / stepBy",
          type: "boolean / number / number",
          default: "true / 2400 / 1",
          description: "Step on its own: hold is the time in ms a card stays at the front, stepBy the cards per step."
        },
        {
          name: "drag / keyboard",
          type: "boolean",
          default: "true / true",
          description: "Drag to turn it (snaps to a card on release); left and right arrow keys step it."
        },
        {
          name: "paused / label",
          type: "boolean / string",
          default: "false / \"Gallery\"",
          description: "Hold the ring still; the name of the carousel region."
        },
        {
          name: "shape",
          type: "\"ring\" | \"belt\"",
          default: "\"ring\"",
          description: "A ring (an ellipse, front card low and large) or a belt: a curved conveyor that passes behind the behind object, with the far half of its loop hidden. A belt fills 14 cards by default."
        },
        {
          name: "behind / tilt",
          type: "ReactNode / number",
          default: "- / 34",
          description: "Belt only: the object at the centre the cards pass behind, and how far side cards turn to face the middle, in degrees."
        },
        {
          name: "Motion",
          type: "-",
          description: "One rotation value, one rAF loop that writes transforms straight to the cards and only runs while something moves. A step is 560ms ease in-out, a snap 280ms ease out. Autoplay stops on hover, focus, off screen and in a hidden tab."
        },
        {
          name: "a11y",
          type: "carousel",
          description: "A region with the carousel role description, each real card a slide named \"n of N\"; the Pause button is always visible while it plays; reduced motion leaves a still ring."
        }
      ]
    }
  ],
  handles: [
    "Turns one rotation value into every card's x, y, scale and stacking, so the ring stays one smooth shape at any angle.",
    "Repeats your items until the ring is full, and hides the copies from screen readers so each item is heard once.",
    "Shrinks the cards continuously to fit the width it is given, from a wide hero down to a phone, with no breakpoints.",
    "Steps one card and holds, then steps again; it stops on hover, focus, off screen, in a hidden tab and with the Pause button.",
    "Lets you drag the ring with the card under the pointer following 1:1, and settles on the nearest card when you let go.",
    "Turns with the left and right arrow keys and reads the new card out; under reduced motion it keeps still and the keys step at once."
  ],
  states: [
    {
      state: "Step",
      moves: "Every card travels along the ellipse to the next slot",
      timing: "560ms, ease in-out (canvas travel)"
    },
    {
      state: "Hold",
      moves: "Nothing moves while a card sits at the front",
      timing: "none"
    },
    {
      state: "Drag",
      moves: "The ring follows the pointer, card for card",
      timing: "0ms, follows the pointer"
    },
    {
      state: "Release",
      moves: "The ring settles on the nearest card",
      timing: "280ms, ease out"
    },
    {
      state: "Hover or focus",
      moves: "Autoplay waits; the ring stays where it is",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "A still ring; arrow keys turn it at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "hero",
      title: "Hero",
      note: "Sits under the headline as the product shot: the ring is the proof, the hero is the promise."
    },
    {
      slug: "feature-split",
      title: "Feature split",
      note: "Pairs for a longer page: the ring shows breadth, the split rows explain one thing each."
    },
    {
      slug: "logo-cloud",
      title: "Logo cloud",
      note: "Its marquee has the same pause rules and Pause button, so a page with both stops in the same way."
    }
  ],
  notes: [],
  whenToUse: [
    "A landing page gallery of screens, templates or quotes that should feel like one object instead of a grid.",
    "Showing breadth in a small space: a handful of items repeat to fill the ring."
  ],
  whenNotToUse: [
    "Cards people must read or click one by one: a still grid is easier to scan: use [Feature Grid](/docs/feature-grid).",
    "A row of logos that only needs to drift: use [Logo Cloud](/docs/logo-cloud).",
    "Product UI: the ring is a marketing piece, nothing in an app needs to orbit."
  ]
};

export default meta;
