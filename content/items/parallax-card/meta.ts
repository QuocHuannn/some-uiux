import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "parallax-card",
  title: "Parallax Card",
  description: "A card that leans away from your pointer: the surface shifts a few pixels and grows a touch, while its content and media move a little further, so the layers read as depth. It springs back on leave, and holds still on touch screens and with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Feature tiles",
    "Pricing highlights",
    "Product shots",
    "Landing cards"
  ],
  examples: [
    {
      title: "Parallax Card",
      controls: [
        "Tone",
        "Accent Muted Plain",
        "Depth",
        "Subtle Default Deep",
        "Grain"
      ],
      registry: [
        "parallax-card"
      ],
    }
  ],
  registry: [
    "parallax-card"
  ],
  props: [
    {
      rows: [
        {
          name: "tone",
          type: "\"plain\" | \"muted\" | \"accent\"",
          default: "\"plain\"",
          description: "The ground: the card colour, a quiet muted fill, or a light tint of `tint` with a matching hairline."
        },
        {
          name: "tint",
          type: "string",
          default: "indigo",
          description: "The accent tint for tone accent: any CSS colour or a token such as var(--primary)."
        },
        {
          name: "grain",
          type: "boolean | number",
          default: "false",
          description: "A soft film grain over the ground; a number sets its opacity, 0 to 0.3."
        },
        {
          name: "depth",
          type: "number",
          default: "10",
          description: "How far the content travels at the card's edge, in px. The surface moves half as much, media about twice the surface."
        },
        {
          name: "scale",
          type: "number",
          default: "1.02",
          description: "Hover scale of the surface."
        },
        {
          name: "media / mediaSide",
          type: "ReactNode / \"right\" | \"bottom\"",
          default: "- / \"right\"",
          description: "A screenshot or illustration placed on an edge and bleeding off it. Right moves to the bottom on small screens."
        },
        {
          name: "contentClassName",
          type: "string",
          default: "\"p-6 sm:p-8\"",
          description: "Classes for the content layer, e.g. a max width that leaves room for the media."
        },
        {
          name: "Motion",
          type: "-",
          description: "Transforms only, so no layout shift. One rAF loop runs while hovered or settling and writes transforms directly (no re-renders). Off on touch and coarse pointers and with reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Leans the surface a few pixels away from the pointer and grows it to 102% while the pointer is over it.",
    "Moves the content layer and an optional `media` slot further than the surface, so the layers read as depth.",
    "Sets how far things travel with `depth` in pixels and how much the surface grows with `scale`.",
    "Lets `media` bleed off the `right` or `bottom` edge, with the right edge moving to the bottom on small screens.",
    "Picks a ground with `tone` plain, muted or accent, tinted by `tint`, with a static noise tile from `grain`.",
    "Uses transforms only and one frame loop that runs while the pointer is over the card or the spring is settling, and stays still for touch and reduced motion."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The card paints at rest",
      timing: "none"
    },
    {
      state: "Pointer over the card",
      moves: "The layers follow the pointer with a spring",
      timing: "none"
    },
    {
      state: "Pointer leaves",
      moves: "The layers spring back to rest",
      timing: "none"
    },
    {
      state: "Reduced motion or touch",
      moves: "The card stays still",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "card",
      title: "Card",
      note: "Pairs with it: use Card for a flat surface and this one for a hero tile."
    },
    {
      slug: "shine-border",
      title: "Shine border",
      note: "Pairs with it: a lap of light around the edge as the card leans."
    },
    {
      slug: "fan-stack",
      title: "Fan stack",
      note: "Pairs with it: both react to a pointer, so keep one per group."
    }
  ],
  notes: [],
  whenToUse: [
    "A few feature cards in a bento or a launch section, where a little depth on hover invites a closer look.",
    "A card with a product screenshot bleeding off its edge, so the screenshot feels like a window into the app."
  ],
  whenNotToUse: [
    "Dense grids, lists or anything people click through quickly: motion on every card gets tiring.",
    "Pointing at the one option to choose: use [Shine Border](/docs/shine-border)."
  ]
};

export default meta;
