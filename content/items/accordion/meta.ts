import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "accordion",
  title: "Accordion",
  description: "A stack of collapsible sections. Open one at a time, or several. Full keyboard path.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Settings groups",
    "FAQ lists",
    "Run step details",
    "Model option groups"
  ],
  examples: [
    {
      title: "Accordion",
      controls: [],
      registry: [
        "accordion"
      ],
    },
    {
      title: "Delivery and returns",
      controls: [],
      registry: [
        "accordion",
        "button"
      ],
    },
    {
      title: "Filters with several open",
      controls: [],
      registry: [
        "accordion",
        "badge",
        "button",
        "checkbox"
      ],
    }
  ],
  registry: [
    "accordion"
  ],
  props: [
    {
      rows: [
        {
          name: "type",
          type: "\"single\" | \"multiple\"",
          default: "\"single\"",
          description: "One open, or several."
        },
        {
          name: "collapsible",
          type: "boolean",
          default: "true",
          description: "For type=single, whether the open item can be closed."
        },
        {
          name: "defaultValue / value",
          type: "string | string[]",
          description: "Which items start (or stay) open. A string for single, an array for multiple."
        },
        {
          name: "onValueChange",
          type: "(value) => void",
          description: "Fires with a string (single) or string[] (multiple)."
        }
      ]
    }
  ],
  handles: [
    "Stacks AccordionItem sections, each with an AccordionTrigger and an AccordionContent that carries the region role.",
    "Opens one item at a time with `type=\"single\"`, and `collapsible` decides whether the open item can be closed again.",
    "Opens several at once with `type=\"multiple\"`, and `defaultValue`, `value` and `onValueChange` set or follow the open items.",
    "Toggles with Enter or Space, moves between headers with the up and down arrows, and wraps around at both ends.",
    "Jumps to the first or last header with Home and End.",
    "Marks closed content inert, so its links and fields cannot be focused while it is hidden."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. Each item paints open or closed",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The content grows from 0 to its height and fades in",
      timing: "180ms, ease out"
    },
    {
      state: "Close",
      moves: "The content shrinks to 0 and fades out",
      timing: "180ms, ease out"
    },
    {
      state: "Chevron",
      moves: "The chevron turns half a turn",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The content opens and closes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "separator",
      title: "Separator",
      note: "Pairs with it: a rule can set a group of items apart from the next."
    },
    {
      slug: "badge",
      title: "Badge",
      note: "Pairs with it: a badge in a trigger shows a count or a status without opening it."
    }
  ],
  notes: [
    {
      title: "Controls inside a section",
      paragraphs: [
        "AccordionContent clips its content while it opens and closes. When a section holds checkboxes, fields or links at its edge, give it a little padding (className=\"p-1\") so their focus rings are not cut.",
        "A link elsewhere on the page can open a section: set value yourself, then move focus to that section's trigger."
      ]
    }
  ],
  whenToUse: [
    "Stacks of sections the user opens one or several at a time, such as FAQs or settings groups."
  ],
  whenNotToUse: [
    "Switching between equal panels: use [Tabs](/docs/tabs)."
  ]
};

export default meta;
