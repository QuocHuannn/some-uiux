import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "display-heading",
  title: "Display Heading",
  description: "A display headline at 72 to 96px with tight tracking, and one accent device: a marker highlight, one coloured word, or a coloured full stop. The intro layout puts the headline on the left and a short paragraph with the buttons on the right, stacked on a phone.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Landing page hero headline",
    "Headline with a marker highlight",
    "Headline with one coloured word",
    "Headline with a coloured full stop",
    "Asymmetric intro row"
  ],
  examples: [
    {
      title: "Display Heading",
      controls: [
        "Accent",
        "Marker Word Stop None",
        "Size",
        "72 88 96"
      ],
      registry: [
        "display-heading"
      ],
    }
  ],
  registry: [
    "display-heading"
  ],
  props: [
    {
      rows: [
        {
          name: "DisplayHeading children",
          type: "string",
          description: "The headline. Two short lines."
        },
        {
          name: "accent",
          type: "\"marker\" | \"word\" | \"stop\" | \"none\"",
          default: "\"none\"",
          description: "Marker: a highlighter band behind the word. Word: the word in the accent colour. Stop: the closing full stop in the accent colour. Pick one per page."
        },
        {
          name: "highlight",
          type: "string",
          description: "The word the marker or the colour goes on, the first match, case sensitive."
        },
        {
          name: "size",
          type: "\"md\" | \"lg\" | \"xl\"",
          default: "\"lg\"",
          description: "Tops out at 72, 88 or 96px. 44 to 52px on a phone."
        },
        {
          name: "as",
          type: "ElementType",
          default: "\"h1\"",
          description: "The heading element."
        },
        {
          name: "DisplayIntro lead",
          type: "ReactNode",
          description: "The paragraph on the right, 15 to 16px, muted."
        },
        {
          name: "DisplayIntro actions",
          type: "ReactNode",
          description: "Buttons under the paragraph."
        },
        {
          name: "DisplayIntro eyebrow",
          type: "ReactNode",
          description: "A small line above the headline."
        }
      ]
    }
  ],
  handles: [
    "Sets a headline at up to 72, 88 or 96px with tight tracking, and 44 to 52px on a phone.",
    "Marks one word with a highlighter band, or colours it, or ends the headline with a coloured full stop; the accent is the theme primary.",
    "Puts the headline left and a short paragraph with the buttons right from 1024px, bottom aligned, and stacks them on a phone.",
    "Takes the page's display font from the --su-display-font variable, else the theme's --font-heading, and inherits it otherwise.",
    "Renders any heading level through the as prop, h1 by default.",
    "Keeps the accent maths in a utils file with tests."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing plays. It is type only",
      timing: "none"
    },
    {
      state: "Narrow screen",
      moves: "The paragraph and buttons stack under the headline",
      timing: "none"
    },
    {
      state: "Right to left",
      moves: "The intro columns swap sides and the marker follows the text",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "frame",
      title: "Frame",
      note: "Installed with it: the intro row of a framed page."
    },
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: the actions under the paragraph are buttons."
    }
  ],
  notes: [],
  whenToUse: [
    "The hero headline of a landing page at 72 to 96px, with the paragraph and buttons beside it.",
    "A section headline that carries the page's one accent device."
  ],
  whenNotToUse: [
    "A heading inside a product screen: use [Page Header](/docs/page-header).",
    "A full hero with media: use [Hero](/docs/hero)."
  ]
};

export default meta;
