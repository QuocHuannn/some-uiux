import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "card-index",
  title: "Card Index",
  description: "A box of cards standing behind each other, each with a tab cut in steps so every name shows. Pick a tab and the cards in between fall forward one after another until yours stands in front. Any content fits on a card: recipes, answers, notes, customers' words.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "Recipes, plants, tools: a small collection people come back to",
    "Answers at a front desk, by topic",
    "Customers' words next to the job they are about"
  ],
  examples: [
    {
      title: "Card Index",
      controls: [],
      registry: [
        "card-index"
      ]
    },
    {
      title: "Before your first lesson",
      controls: [],
      registry: [
        "card-index"
      ]
    },
    {
      title: "Said at the counter",
      controls: [],
      registry: [
        "card-index"
      ]
    }
  ],
  registry: [
    "card-index"
  ],
  props: [
    {
      rows: [
        {
          name: "cards",
          type: "{ id, tab, content }[]",
          default: "required",
          description: "In order. tab is one or two short words; content is anything."
        },
        {
          name: "label",
          type: "string",
          default: "required",
          description: "Names the box for screen readers."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string / string / (id) => void",
          default: "first card",
          description: "The card in front."
        },
        {
          name: "cuts",
          type: "number",
          default: "4",
          description: "Tabs side by side. More cards than this make further rows of tabs behind. A box narrower than 520px gets three at most."
        },
        {
          name: "controls",
          type: "boolean",
          default: "true",
          description: "Previous, next and the count under the box."
        },
        {
          name: "cardClassName",
          type: "string",
          default: "\"p-4 sm:p-6\"",
          description: "Classes for the paper of every card."
        },
        {
          name: "className",
          type: "string",
          description: "Classes for the root. Set --su-ci-tint to a colour for tinted paper."
        }
      ]
    }
  ],
  handles: [
    "Stands the cards just far enough apart that every tab can be read, however many rows there are.",
    "Goes round the short way: from the last card, next is the first.",
    "Turns through every card on the way when you jump, and changes course when you pick another in between.",
    "Sizes the box for the longest card, so nothing under it moves.",
    "Follows a finger sideways on touch, and leaves text on the front card free to select with a mouse."
  ],
  states: [
    {
      state: "Previous, next",
      moves: "The front card falls forward over the edge and comes up at the back",
      timing: "about 600ms"
    },
    {
      state: "Tab picked",
      moves: "The cards in between fall one after another",
      timing: "about 700ms"
    },
    {
      state: "Swipe",
      moves: "The card follows the finger, then falls or comes back",
      timing: "about 600ms"
    },
    {
      state: "Reduced motion",
      moves: "The card stands in front at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "tabs",
      title: "Tabs",
      note: "Views of one page, where the names matter and the paper does not."
    },
    {
      slug: "testimonials",
      title: "Testimonials",
      note: "A whole section of customers' words."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The ARIA tabs pattern: the tabs are one Tab stop, Left, Right, Home and End move between them and bring the card forward, and Tab goes on into the card. Cards behind the front one are out of the Tab order and not read."
      ]
    }
  ],
  whenToUse: [
    "Four to a dozen short pieces of the same kind, read one at a time."
  ],
  whenNotToUse: [
    "Text people should be able to scan or search in the page: use [Accordion](/docs/accordion) or plain headings.",
    "Switching views in an app: use [Tabs](/docs/tabs)."
  ]
};

export default meta;
