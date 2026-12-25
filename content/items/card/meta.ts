import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "card",
  title: "Card",
  description: "A bordered surface with header, content and footer parts.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Run summaries",
    "Settings groups",
    "Plan tiles",
    "Agent profiles"
  ],
  examples: [
    {
      title: "Card",
      controls: [],
      registry: [
        "card"
      ],
    },
    {
      title: "Products",
      controls: [],
      registry: [
        "card",
        "badge",
        "button"
      ],
    },
    {
      title: "Events",
      controls: [],
      registry: [
        "card",
        "button"
      ],
    },
    {
      title: "An article you can open",
      controls: [],
      registry: [
        "card",
        "button"
      ],
    }
  ],
  registry: [
    "card"
  ],
  props: [
    {
      rows: [
        {
          name: "Card",
          type: "div attributes",
          description: "Rounded surface with a hairline border."
        },
        {
          name: "CardHeader / CardContent / CardFooter",
          type: "div attributes",
          description: "Padded parts; the footer sits on a muted strip."
        },
        {
          name: "CardTitle / CardDescription",
          type: "heading / paragraph attributes",
          description: "Title and muted supporting text."
        }
      ]
    }
  ],
  handles: [
    "Draws a bordered surface with a 16px radius, the card colours and a light shadow.",
    "Splits the surface into CardHeader, CardContent and CardFooter, each with its own padding.",
    "Sets a CardTitle as an h3 and a CardDescription as a muted paragraph inside the header.",
    "Tints the footer with a muted background and a top border so actions read as a separate row.",
    "Passes every div attribute and `className` through, so a part can carry a handler, an id or a layout class.",
    "Stays plain markup with no state and no script, so it renders on the server."
  ],
  states: [
    {
      state: "Any change",
      moves: "It updates at once",
      timing: "none"
    },
    {
      state: "Hover or focus",
      moves: "Nothing moves; the card is not interactive",
      timing: "none"
    },
    {
      state: "Theme change",
      moves: "The card colours follow the theme tokens",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: actions sit in CardFooter."
    },
    {
      slug: "separator",
      title: "Separator",
      note: "Pairs with it: a divider splits two groups inside CardContent."
    },
    {
      slug: "badge",
      title: "Badge",
      note: "Pairs with it: a status badge sits beside the CardTitle."
    }
  ],
  notes: [
    {
      title: "A card you can click",
      paragraphs: [
        "Card itself is not interactive. To open something from the whole card, put a link in CardTitle, make the card relative and give the link after:absolute after:inset-0. Other buttons in the card need relative and z-10 to sit above it.",
        "For a photo at the top, add overflow-hidden to the Card so the corners stay round. In a row of cards, h-full flex flex-col on the Card and mt-auto or flex-1 on CardContent line the footers up."
      ]
    }
  ],
  whenToUse: [
    "Grouping related content on a bordered surface with header, content and footer."
  ],
  whenNotToUse: [
    "Rows of comparable data: use [Data Table](/docs/data-table)."
  ]
};

export default meta;
