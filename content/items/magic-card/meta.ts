import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "magic-card",
  title: "Magic Card",
  description: "A card whose border lights up under your pointer, with a soft light behind its content. The light follows with a light ease, fades in on hover and out on leave, and keyboard focus inside the card lights the focused control. Transform and opacity only; off on touch, still with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Feature tiles",
    "Pricing cards",
    "Integration cards",
    "Bento sections"
  ],
  examples: [
    {
      title: "Magic Card",
      controls: [
        "Glow",
        "Border and fill Border Fill",
        "Colours",
        "Accent Neutral"
      ],
      registry: [
        "magic-card"
      ],
    }
  ],
  registry: [
    "magic-card"
  ],
  props: [
    {
      rows: [
        {
          name: "glow",
          type: "\"both\" | \"border\" | \"fill\"",
          default: "\"both\"",
          description: "Light the border ring, the fill behind the content, or both."
        },
        {
          name: "size",
          type: "number",
          default: "320",
          description: "Diameter of the light in px."
        },
        {
          name: "colors",
          type: "[string, string]",
          default: "MAGIC_COLORS",
          description: "The ring's two colours, centre to edge. MAGIC_COLORS is our accent into pink (override with --su-magic-from and --su-magic-to)."
        },
        {
          name: "fillColor",
          type: "string",
          default: "faint accent",
          description: "The fill light's colour; its alpha sets the strength."
        },
        {
          name: "width",
          type: "1 | 2",
          default: "1",
          description: "Ring width in px."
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
          name: "className",
          type: "string",
          default: "\"rounded-2xl border bg-card p-6\"",
          description: "The card: radius, padding, surface."
        },
        {
          name: "Motion",
          type: "-",
          description: "One rAF loop while the light moves or fades writes a transform and an opacity; nothing re-renders. Touch leaves it off. Reduced motion places it once, without a fade, where the pointer entered."
        }
      ]
    }
  ],
  handles: [
    "Lights the card's border ring with a two-colour light under the pointer and adds a soft fill light behind the content.",
    "Chooses the border ring, the fill or both with `glow`, and sets the light's diameter with `size` and ring width with `width`.",
    "Colours the ring with `colors` (accent into pink by default) and the fill with `fillColor`.",
    "Moves the light to a control inside the card that gets keyboard focus, so the effect is not mouse-only.",
    "Eases toward the pointer with `follow`, jumps straight to a new spot after fading out, and fades out on leave or when the window loses focus.",
    "Uses transforms and opacity only, with one frame loop that stops when the light is still, and stays still with reduced motion and off on touch."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The card paints without a light",
      timing: "none"
    },
    {
      state: "Pointer enters",
      moves: "The light fades in where the pointer is",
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
      state: "Keyboard focus inside",
      moves: "The light moves to the focused control",
      timing: "eased"
    },
    {
      state: "Reduced motion",
      moves: "The light appears without a fade and does not follow",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "spotlight",
      title: "Spotlight",
      note: "Shares its light: use Spotlight to add the fill light to any element you already have."
    },
    {
      slug: "shine-border",
      title: "Shine border",
      note: "Pairs with it: Shine Border runs on its own; Magic Card answers the pointer."
    },
    {
      slug: "parallax-card",
      title: "Parallax card",
      note: "Pairs with it: both react to the pointer, so keep one per group."
    }
  ],
  notes: [],
  whenToUse: [
    "A row or bento of feature cards in a launch or landing section, where a light under the pointer invites a closer look.",
    "Cards on a dark marketing page, where the lit border gives depth without shadows."
  ],
  whenNotToUse: [
    "Dense lists, tables or settings: a moving light on every row gets tiring.",
    "Showing a state such as selected or failed: use a real border colour or a badge."
  ]
};

export default meta;
