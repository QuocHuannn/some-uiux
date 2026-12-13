import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "progressive-blur",
  title: "Progressive Blur",
  description: "A blur that grows toward one edge of a scroll area, an image or a panel, so content fades out under a header, a caption or the end of a list instead of being cut off. Stacked blur layers ramp up without visible steps, with an optional tint into the surface colour. No motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Scroll edges",
    "Image captions",
    "Under sticky headers",
    "Bottom of feeds"
  ],
  examples: [
    {
      title: "Progressive Blur",
      controls: [
        "Side",
        "Bottom Top",
        "Strength",
        "Soft Medium Strong",
        "Tint"
      ],
      registry: [
        "progressive-blur"
      ],
    },
    {
      title: "Image caption",
      controls: [],
      registry: [
        "progressive-blur"
      ],
    }
  ],
  registry: [
    "progressive-blur"
  ],
  props: [
    {
      rows: [
        {
          name: "side",
          type: "\"top\" | \"bottom\" | \"left\" | \"right\"",
          default: "\"bottom\"",
          description: "The edge the blur grows toward."
        },
        {
          name: "size",
          type: "string",
          default: "\"33%\"",
          description: "Depth of the blurred band, any CSS length."
        },
        {
          name: "strength",
          type: "number",
          default: "12",
          description: "Blur at the edge in px; each layer before it blurs half as much."
        },
        {
          name: "layers",
          type: "number",
          default: "5",
          description: "Stacked layers, 2 to 10. More is smoother and costs more to paint."
        },
        {
          name: "tint",
          type: "boolean | string",
          default: "false",
          description: "A gradient into a colour on top: true for the surface colour (--background), or any CSS colour. It also keeps text over the blur readable."
        },
        {
          name: "className / style",
          type: "string / CSSProperties",
          description: "Placement and size overrides. Place it inside a relative element, over the content."
        }
      ]
    }
  ],
  handles: [
    "Blurs what is under it more and more toward one edge, so content fades out instead of being cut.",
    "Grows toward the `top`, `bottom`, `left` or `right` edge, `size` deep, with up to `strength` px of blur.",
    "Stacks `layers` backdrop blurs, each twice the one before, with overlapping masks so there are no visible steps.",
    "Adds an eased `tint` into the surface colour or any colour on top, which keeps a caption over a photo readable.",
    "Ignores the pointer and is hidden from assistive technology, so the content under it stays usable.",
    "Keeps the tint alone where backdrop-filter is not supported."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The blur is static",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Nothing changes: there is no motion",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "scroll-progress",
      title: "Scroll progress",
      note: "Pairs with it: blur the end of a scroll area and show how far along the reader is."
    },
    {
      slug: "marquee",
      title: "Marquee",
      note: "Pairs with it: Marquee has its own fade; use this for a softer, blurred edge."
    }
  ],
  notes: [],
  whenToUse: [
    "The end of a scrolling list or feed, where a blur says there is more below.",
    "A caption over a photo, where the blur and a dark tint keep the text readable."
  ],
  whenNotToUse: [
    "Hiding content people need to read: the blurred band is decoration, so leave room to scroll the last item clear.",
    "Long lists of cards on low-powered devices: each layer is a backdrop blur, so keep layers and size modest."
  ]
};

export default meta;
