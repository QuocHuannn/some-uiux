import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "carousel",
  title: "Carousel",
  description: "Slides in a row that snap into place. A swipe, the arrow buttons, the arrow keys and the dots all move the same scroll position, so they never disagree.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Prompt suggestions",
    "Model cards",
    "Template gallery",
    "Onboarding steps",
    "Result screenshots"
  ],
  examples: [
    {
      title: "Carousel",
      controls: [],
      registry: [
        "carousel"
      ],
    },
    {
      title: "One at a time",
      controls: [],
      registry: [
        "carousel"
      ],
    }
  ],
  registry: [
    "carousel"
  ],
  props: [
    {
      rows: [
        {
          name: "childrenrequired",
          type: "ReactNode",
          default: "required",
          description: "One child per slide."
        },
        {
          name: "labelrequired",
          type: "string",
          default: "required",
          description: "Names the carousel for screen readers."
        },
        {
          name: "perView",
          type: "number, 1 to 4",
          default: "1",
          description: "Slides visible at once. A fraction such as 1.2 lets the next slide peek in."
        },
        {
          name: "perViewWide",
          type: "number",
          default: "perView",
          description: "Slides visible from 640px up, e.g. 3 on a desktop and 1.2 on a phone."
        },
        {
          name: "gap",
          type: "number",
          default: "16",
          description: "Space between slides, px."
        },
        {
          name: "arrows / dots",
          type: "boolean",
          default: "true",
          description: "Show the arrow buttons and the dots."
        },
        {
          name: "onIndexChange",
          type: "(index: number) => void",
          description: "Called with the first slide in view, after a swipe or a button."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Focus the row: Left and Right move one slide, Home and End go to the ends."
        },
        {
          name: "Motion",
          type: "browser smooth scroll",
          description: "Only the scroll position moves. Reduced motion jumps."
        },
        {
          name: "autoplay",
          type: "number",
          description: "Moves to the next slide every this many ms, back to the first after the last, with a pause button by the dots. It holds while the pointer or focus is inside, while the tab is hidden, and never runs with reduced motion."
        },
        {
          name: "controls",
          type: "\"split\" | \"center\"",
          default: "\"split\"",
          description: "Where the dots, pause and arrows sit: dots left and arrows right, or one group in the middle with the dots in a pill."
        }
      ]
    }
  ],
  handles: [
    "Snaps each slide into place with native scroll-snap, so swipe, trackpad and wheel work with no script.",
    "Moves by arrow buttons, the arrow keys, Home and End and the dots, and disables an arrow at its end.",
    "Shows one to four slides at once with a set gap, and sizes them to fill the row exactly.",
    "Tells screen readers it is a carousel, names each slide as n of N, and marks the current dot.",
    "Follows the scroll for its index, so a swipe and a button always agree, and reports it through onIndexChange.",
    "Jumps instead of gliding when reduced motion is on."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The first slide is in place",
      timing: "none"
    },
    {
      state: "Arrow or dot",
      moves: "The row glides to the slide",
      timing: "browser smooth scroll"
    },
    {
      state: "Dot change",
      moves: "The current dot changes colour",
      timing: "120ms, ease out"
    },
    {
      state: "Arrow hover",
      moves: "Background changes",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The row jumps to the slide",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "card",
      title: "Card",
      note: "A slide is usually a Card."
    },
    {
      slug: "segmented-control",
      title: "Segmented control",
      note: "Pair them to filter what the carousel holds."
    }
  ],
  notes: [],
  whenToUse: [
    "A short row of equal cards that does not fit: prompt suggestions, model cards, a template gallery."
  ],
  whenNotToUse: [
    "Content people must all see: lay it out in a grid: use [Card](/docs/card).",
    "Steps of a flow in order: use [Stepper](/docs/stepper)."
  ]
};

export default meta;
