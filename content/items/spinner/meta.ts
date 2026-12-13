import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "spinner",
  title: "Spinner",
  description: "An indeterminate spinner that inherits the text colour and size around it.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Pending requests",
    "Button loading",
    "Model thinking",
    "Saving changes"
  ],
  examples: [
    {
      title: "Spinner",
      controls: [],
      registry: [
        "spinner"
      ],
    }
  ],
  registry: [
    "spinner"
  ],
  props: [
    {
      rows: [
        {
          name: "label",
          type: "string",
          default: "\"Loading\"",
          description: "Accessible label; an empty string makes it decorative."
        },
        {
          name: "className",
          type: "string",
          description: "Size it with size-*, colour it with text-*."
        }
      ]
    }
  ],
  handles: [
    "Draws a small SVG ring that turns, sized at 16px and following the text size of its parent.",
    "Inherits the text colour from its parent, so it matches a button, a label or a muted line.",
    "Takes a `label`, which defaults to \"Loading\", and exposes it with the status role.",
    "Hides itself from assistive tech when `label` is an empty string, for a spinner beside text that already says so.",
    "Takes `className` to change its size or colour.",
    "Stops turning under reduced motion and stays as a still ring."
  ],
  states: [
    {
      state: "First render",
      moves: "The ring appears and starts turning",
      timing: "none"
    },
    {
      state: "Loading",
      moves: "The ring turns in a continuous loop",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The ring stays still",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: place the spinner before the label while an action runs."
    },
    {
      slug: "progress",
      title: "Progress",
      note: "Pairs with it: switch to a bar once the amount of work is known."
    }
  ],
  notes: [],
  whenToUse: [
    "Short waits inside a button or next to a label."
  ],
  whenNotToUse: [
    "Loading a whole area: use [Skeleton](/docs/skeleton).",
    "An agent thinking in a chat: use [Thinking State](/docs/thinking-state)."
  ]
};

export default meta;
