import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "heading-mark",
  title: "Heading Mark",
  description: "Marks that stand in for words inside a heading: Works with, then the logos instead of the names. Each sits at the cap height of the heading as the bare mark and keeps its name for screen readers and in a tooltip. A group stays on one line as a row, an overlapping stack or a hand of cards.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Landing headlines",
    "Works with lines",
    "Section headings",
    "Card titles",
    "Integration copy"
  ],
  examples: [
    {
      title: "Heading Mark",
      controls: [
        "Variant",
        "Row Stack Hand",
        "Marks",
        "2 3 4 5",
        "Join",
        "Or And None",
        "Size",
        "48 72 96"
      ],
      registry: [
        "heading-mark"
      ],
    },
    {
      title: "Row, stack and hand",
      controls: [],
      registry: [
        "heading-mark"
      ],
    },
    {
      title: "In a section heading",
      controls: [],
      registry: [
        "heading-mark"
      ],
    },
    {
      title: "Before a card title",
      controls: [],
      registry: [
        "heading-mark"
      ],
    },
    {
      title: "One slot that cycles",
      controls: [],
      registry: [
        "heading-mark"
      ],
    },
    {
      title: "Monochrome icons on a plate",
      controls: [],
      registry: [
        "heading-mark"
      ],
    },
    {
      title: "In running text",
      controls: [],
      registry: [
        "heading-mark"
      ],
    }
  ],
  registry: [
    "heading-mark"
  ],
  props: [
    {
      rows: [
        {
          name: "marks",
          type: "{ icon, label }[]",
          description: "HeadingMarkGroup takes these rows (HeadingMark and HeadingMarkCycle are below). icon: an emoji string, your icon node, your logo image { src, fit? } or a filled tile { icon, tone }. label: the name the mark stands for."
        },
        {
          name: "variant",
          type: "\"row\" | \"stack\" | \"hand\"",
          default: "\"stack\" from 3 marks, else \"row\"",
          description: "Small gaps, overlapping marks edged in the page colour, or a fan like cards held in a hand."
        },
        {
          name: "tile",
          type: "\"none\" | \"soft\" | \"glass\" | \"outline\"",
          default: "\"none\"",
          description: "The plate behind each mark. None draws the bare mark: a logo or an emoji carries its own shape. A plate is for monochrome glyphs, and images on a plate are clipped to its rounded square."
        },
        {
          name: "join",
          type: "\"or\" | \"and\"",
          description: "A real word before the last mark, which then sits on its own."
        },
        {
          name: "reveal",
          type: "boolean",
          default: "false",
          description: "Pop the marks in one by one when the group scrolls into view after load. Never on a group that is on screen at load."
        },
        {
          name: "tooltip",
          type: "boolean",
          default: "true",
          description: "The name on hover and keyboard focus. It makes each mark a tab stop; turn it off where the names are written out next to the marks."
        },
        {
          name: "ringColor",
          type: "string",
          default: "\"var(--background)\"",
          description: "The edge between overlapping marks: a halo that follows a bare mark's shape, a ring around a plate. Use var(--card) on a card."
        },
        {
          name: "HeadingMark",
          type: "{ icon, label, tooltip?, tile? }",
          description: "One mark."
        },
        {
          name: "HeadingMarkCycle",
          type: "{ marks, join?, interval?, tile? }",
          default: "join \"or\", 2200",
          description: "One slot that rolls through the marks. Screen readers hear the whole list once."
        },
        {
          name: "Size",
          type: "CSS",
          default: "1cap + 0.14em",
          description: "From the font around it, so set the heading's font size and the marks follow. A bare glyph fills 0.92 of it; a plate's radius is 0.22."
        }
      ]
    }
  ],
  handles: [
    "Puts marks in place of words inside a heading's sentence, sized from the cap height of its font, so one mark fits a 20px line and a 96px headline.",
    "Draws the bare mark by default, so a logo or an emoji keeps its own shape, and puts a plate behind monochrome glyphs only when you ask.",
    "Keeps a group on one line as a row, an overlapping stack or a hand of cards, each edged by a halo that follows its shape, with a real or or and before the last mark.",
    "Reads the sentence to screen readers with each name in place, and shows the name in a tooltip on hover and keyboard focus.",
    "Lifts the hovered mark to the front on a spring; a stack nudges its neighbours aside and a hand opens its fan so every mark shows.",
    "Rolls one slot through several marks, pausing on hover, focus, off screen and under reduced motion."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
