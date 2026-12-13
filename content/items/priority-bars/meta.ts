import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "priority-bars",
  title: "Priority Bars",
  description: "Priority as three rising bars, with an orange exclamation square for urgent.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Issue and task priority",
    "Row leading slots",
    "Detail headers"
  ],
  examples: [
    {
      title: "Priority Bars",
      controls: [],
      registry: [
        "priority-bars"
      ],
    }
  ],
  registry: [
    "priority-bars"
  ],
  props: [
    {
      rows: [
        {
          name: "priority",
          type: "\"none\" | \"low\" | \"medium\" | \"high\" | \"urgent\"",
          description: "Low fills one bar, medium two, high three; urgent is the orange square."
        },
        {
          name: "label",
          type: "string | false",
          default: "by level",
          description: "The spoken label; false hides it when a word is beside the icon."
        }
      ]
    }
  ],
  handles: [
    "Draws priority as three rising bars: low fills one, medium two, high three.",
    "Shows urgent as an orange exclamation square and none as three faint bars.",
    "Speaks the level as an image label, or hides it when a word sits beside the icon.",
    "Colours low, medium and high by level with --su-priority-low, -medium and -high (light and dark defaults built in); bars not reached stay as faint ghosts."
  ],
  states: [
    {
      state: "Any change",
      moves: "It updates at once",
      timing: "none"
    },
    {
      state: "Hover or focus",
      moves: "Nothing moves; it is not interactive",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "grouped-list",
      title: "Grouped List",
      note: "Uses it in the leading slot of each row."
    },
    {
      slug: "task-detail",
      title: "Task Detail",
      note: "Shows it beside the status."
    }
  ],
  notes: [],
  whenToUse: [
    "Priority in a list row or a task header: low, medium, high, urgent."
  ],
  whenNotToUse: [
    "A state such as done or blocked: use [Status Dot](/docs/status-dot).",
    "A label with a word: use [Badge](/docs/badge)."
  ]
};

export default meta;
