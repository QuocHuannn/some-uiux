import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "menu-board",
  title: "Menu Board",
  description: "A menu to read from across the counter: dishes in groups, dotted leaders, and every price on one edge. One price or one per size, dietary marks with a key, notes and allergens. A dish that runs out is struck through where it stands. Painted on tin, chalked on slate, or on plain paper that follows your theme.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "The menu page of a café, a restaurant or a food stall",
    "A screen above the counter",
    "Price lists: a hairdresser, a repair shop, a market"
  ],
  examples: [
    {
      title: "Menu Board",
      controls: [
        "In the kitchen: what has run out",
        "The dishes"
      ],
      registry: [
        "menu-board"
      ]
    },
    {
      title: "Chalkboard with two sizes",
      controls: [],
      registry: [
        "menu-board"
      ]
    },
    {
      title: "Sunday lunch on paper",
      controls: [],
      registry: [
        "menu-board"
      ]
    }
  ],
  registry: [
    "menu-board"
  ],
  props: [
    {
      title: "MenuBoard",
      rows: [
        {
          name: "title / groups / currency",
          type: "string / MenuBoardGroup[] / string",
          default: "required",
          description: "The heading, the dishes in groups, and an ISO 4217 code."
        },
        {
          name: "look",
          type: "\"paper\" | \"painted\" | \"chalk\"",
          default: "\"paper\"",
          description: "Paper follows the theme. The two boards are objects and look the same in light and dark."
        },
        {
          name: "subtitle / footer",
          type: "string / ReactNode",
          description: "The date or the hours; service, water, who to ask about allergies."
        },
        {
          name: "columns",
          type: "boolean",
          default: "false",
          description: "Groups in two columns when the container is wide enough."
        },
        {
          name: "marks",
          type: "Record<string, { short, label }>",
          default: "vegetarian, vegan, glutenFree, spicy",
          description: "Dietary marks. Only the ones in use appear in the key."
        },
        {
          name: "locale / formatPrice",
          type: "string / (n) => string",
          default: "\"en-US\" / Intl",
          description: "Whole prices drop their decimals; one 4.50 gives them to every line."
        },
        {
          name: "soldOutLabel / containsLabel / notMadeLabel",
          type: "string",
          default: "\"sold out\" / \"Contains\" / \"not made in this size\"",
          description: "The words on the board, and what a screen reader hears for a size without a price."
        },
        {
          name: "style",
          type: "CSSProperties",
          description: "--su-menu-board, --su-menu-ink, --su-menu-soft and --su-menu-accent recolour a board."
        }
      ]
    },
    {
      title: "MenuBoardGroup and MenuBoardItem",
      rows: [
        {
          name: "group",
          type: "{ id, title?, note?, sizes?, items }",
          description: "sizes are column heads for dishes with a price per size."
        },
        {
          name: "item",
          type: "{ id?, name, description?, price, marks?, contains?, soldOut? }",
          description: "price is a number, or one per size with null where a size is not made."
        }
      ]
    }
  ],
  handles: [
    "A long name wraps, the leader runs on from its last word, and the price stays on the last line at the same edge.",
    "Prices are set in even digits, so they line up down the page.",
    "Sold out while the board is up: the stroke is drawn through the line and the word appears beside the name.",
    "A size that is not made shows a dash, and screen readers hear which size each price is for.",
    "The painted and chalk lettering is your page's own font roughened by a filter, so it stays selectable text in any language."
  ],
  states: [
    {
      state: "Sold out",
      moves: "A stroke is drawn across the line and the tag appears",
      timing: "slow (280ms)"
    },
    {
      state: "Reduced motion",
      moves: "The stroke is there at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "opening-hours",
      title: "Opening Hours",
      note: "When the kitchen is open."
    },
    {
      slug: "add-to-calendar",
      title: "Add to Calendar",
      note: "For the evening with the set menu."
    }
  ],
  notes: [
    {
      title: "Allergens",
      paragraphs: [
        "Write them in words. A letter in a circle is quick to scan but nobody should have to look up what makes them ill."
      ]
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The dishes are lists under their headings. Marks, sizes and sold out are read as words, and the leaders and the stroke are hidden. The boards keep their contrast at 4.5:1 or more in both colour schemes."
      ]
    }
  ],
  whenToUse: [
    "Things with a name and a price that people read standing up."
  ],
  whenNotToUse: [
    "Ordering: use product cards with a button.",
    "Plans to compare: use a pricing table."
  ]
};

export default meta;
