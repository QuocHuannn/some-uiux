import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "marquee",
  title: "Marquee",
  description: "Any row or column of content in an endless loop: quotes, logos, tiles, tweets. Sideways or top to bottom, at a steady speed, with faded edges. It pauses under the pointer, when focus is inside, offscreen and in a hidden tab, and it has a visible Pause button.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Customer quotes",
    "Logo strip",
    "A row of templates",
    "A wall of reviews",
    "A changelog ticker"
  ],
  examples: [
    {
      title: "Marquee",
      controls: [
        "Speed",
        "Slow Normal Fast",
        "Gap",
        "16px16px",
        "16px",
        "Reverse Pause on hover Fade edges"
      ],
      registry: [
        "marquee"
      ],
    },
    {
      title: "Two rows, opposite ways",
      controls: [],
      registry: [
        "marquee"
      ],
    },
    {
      title: "A vertical column",
      controls: [],
      registry: [
        "marquee"
      ],
    },
    {
      title: "A three-column wall",
      controls: [],
      registry: [
        "marquee"
      ],
    }
  ],
  registry: [
    "marquee"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "The items to loop. Each child is one item."
        },
        {
          name: "vertical",
          type: "boolean",
          default: "false",
          description: "Top to bottom instead of sideways. Give it a height with className; it fills it."
        },
        {
          name: "reverse",
          type: "boolean",
          default: "false",
          description: "The other way round."
        },
        {
          name: "speed",
          type: "\"slow\" | \"normal\" | \"fast\" | number",
          default: "\"normal\"",
          description: "A steady 30, 50 or 80 px per second, or your own px per second (e.g. 18 for a slow drift)."
        },
        {
          name: "duration",
          type: "number",
          description: "Seconds for one loop. Wins over speed."
        },
        {
          name: "gap",
          type: "number",
          default: "32",
          description: "Space between items in px."
        },
        {
          name: "pauseOnHover",
          type: "boolean",
          default: "true",
          description: "Hold while the pointer is over it. Focus inside always holds."
        },
        {
          name: "fade",
          type: "boolean",
          default: "true",
          description: "Soft faded edges."
        },
        {
          name: "paused",
          type: "boolean",
          description: "Hold the loop where it is (controlled)."
        },
        {
          name: "still",
          type: "boolean",
          default: "false",
          description: "Show the still wrapping layout instead of the loop. Reduced motion does this on its own."
        },
        {
          name: "controls",
          type: "\"start\" | \"end\" | false",
          default: "\"end\"",
          description: "Where the Pause button sits above the loop, or false for none."
        },
        {
          name: "controlsLabel",
          type: "string",
          default: "\"marquee\"",
          description: "What the button's screen-reader name says is paused: \"Pause marquee\"."
        },
        {
          name: "list",
          type: "boolean",
          default: "false",
          description: "Render the items as ul and li."
        },
        {
          name: "label",
          type: "string",
          description: "Names the region for a screen reader."
        },
        {
          name: "stillClassName",
          type: "string",
          description: "Extra classes for the still layout."
        },
        {
          name: "MarqueeToggle",
          type: "{ playing, onToggle, label? }",
          description: "The Pause / Play button, exported to place your own."
        }
      ]
    }
  ],
  handles: [
    "Loops any row or column of content with no seam: the track holds equal groups and moves by exactly one, so the end meets the start.",
    "Adds groups until the box is covered, whatever its width, and keeps the speed steady in pixels per second, so three items and thirty move at the same pace.",
    "Pauses under the pointer and whenever focus is inside; stops offscreen and in a hidden tab, so nothing runs where nobody looks.",
    "Shows a Pause button by default, because motion that runs longer than 5 seconds needs a way to stop it (WCAG 2.2.2). You can place it or leave it out.",
    "Hides the loop copies from screen readers and from Tab, so each item is read and reached once.",
    "Falls back to a still, wrapping layout under reduced motion, with every item visible."
  ],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The Pause button is a toggle button (aria-pressed) and is on by default; turn it off only if the loop is shorter than 5 seconds or you give another way to stop it.",
        "- The first group is the real content. The other groups are aria-hidden and inert, so a screen reader and Tab meet each item once.",
        "- Focus inside holds the loop, so a link you tabbed to does not slide away.",
        "- Reduced motion shows every item in a still, wrapping layout. Use `label` to name the region and `list` to expose the items as a list."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
