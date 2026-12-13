import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "faq-section",
  title: "FAQ Section",
  description: "Questions in an accordion with topic chips and a search box, plus a card for people who still need help. Every question has a link: #question-id opens it. The company and its answers are fictional.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Pricing questions",
    "Model and limits FAQ",
    "Deep-linked answers",
    "Help center index"
  ],
  examples: [
    {
      title: "FAQ Section",
      controls: [
        "Layout",
        "Stacked Split Columns"
      ],
      registry: [
        "faq-section"
      ],
    }
  ],
  registry: [
    "faq-section"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "{ id?, question, answer, answerText?, category? }[]",
          description: "id is the link anchor (default: a slug of the question). Give answerText when the answer is not plain text, so search can read it."
        },
        {
          name: "categories",
          type: "string[]",
          default: "from items",
          description: "Chip order. [] hides the chips."
        },
        {
          name: "search",
          type: "boolean",
          default: "true",
          description: "Search box. Matches every word in the question or answer, ignoring accents."
        },
        {
          name: "idPrefix",
          type: "string",
          default: "\"\"",
          description: "Anchor prefix, e.g. \"faq-\" for #faq-refunds."
        },
        {
          name: "defaultOpen",
          type: "string[]",
          default: "[]",
          description: "Questions open at first."
        },
        {
          name: "contact",
          type: "{ title?, text?, action? } | false",
          default: "{}",
          description: "The \"Still have questions?\" card."
        },
        {
          name: "layout",
          type: "\"stacked\" | \"split\" | \"columns\"",
          default: "\"stacked\"",
          description: "Split puts the heading and card on the left from 820px. Columns shows every answer in two columns, without search or chips; use it for six or fewer questions."
        }
      ]
    }
  ],
  handles: [
    "Lists questions in a multiple-open accordion, from items of question, answer, category and an optional id.",
    "Filters by topic chips built from the categories in items, or from the categories prop, and by a search box that ignores accents.",
    "Opens the question named in the URL hash on load and on hashchange, clears the filters so it is visible, and scrolls to it.",
    "Adds a copy-link button to each question that copies the URL with its id, shows a check for a moment and keeps idPrefix in the anchor.",
    "Shows an empty state with a Show all button when nothing matches, and announces the number of questions shown for screen readers.",
    "Offers stacked, split and columns layouts, and a Still have questions card whose title, text and action you can change or turn off with contact={false}."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The questions in defaultOpen are open and the rest closed",
      timing: "none"
    },
    {
      state: "Question opens or closes",
      moves: "The answer height and opacity change",
      timing: "180ms, ease out"
    },
    {
      state: "Topic chip hover or select",
      moves: "The chip colour changes",
      timing: "120ms, ease out"
    },
    {
      state: "Copy-link button",
      moves: "The button fades in on row hover or focus, and always on touch",
      timing: "120ms, ease out"
    },
    {
      state: "Deep link",
      moves: "The page scrolls to the question",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The accordion opens at once and the scroll jumps",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "accordion",
      title: "Accordion",
      note: "Installed with it. Every question is an AccordionItem driven by the open ids."
    },
    {
      slug: "input",
      title: "Input",
      note: "Installed with it. The search box is an Input with a leading icon."
    },
    {
      slug: "contact-section",
      title: "Contact section",
      note: "Pairs with it: the default contact card links to #contact, where this form can sit."
    }
  ],
  notes: [],
  whenToUse: [
    "Answers to the questions sales and support hear most, under pricing or on a help page.",
    "Linking to one answer from an email or a support reply with #question-id."
  ],
  whenNotToUse: [
    "A few collapsible panels inside an app: use [Accordion](/docs/accordion)."
  ]
};

export default meta;
