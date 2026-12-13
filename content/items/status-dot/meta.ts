import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "status-dot",
  title: "Status Dot",
  description: "A small coloured dot for an agent or a person's state. Live states pulse; every state has a spoken label.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Agent state",
    "Run status",
    "Connection state",
    "Task board columns"
  ],
  examples: [
    {
      title: "Status Dot",
      controls: [],
      registry: [
        "status-dot"
      ],
    }
  ],
  registry: [
    "status-dot"
  ],
  props: [
    {
      rows: [
        {
          name: "state",
          type: "\"idle\" | \"busy\" | \"blocked\" | \"failed\" | \"finished\"",
          default: "\"idle\"",
          description: "busy and blocked pulse (not under reduced motion)."
        },
        {
          name: "label",
          type: "string | false",
          default: "state name",
          description: "Accessible label; false makes it decorative."
        }
      ]
    }
  ],
  handles: [
    "Draws a 8px dot coloured by `state`: idle, busy, blocked, failed or finished.",
    "Takes a `tone` that replaces the state colour, and the pulse still follows `state`.",
    "Pulses an outer ring only for busy and blocked, the two live states.",
    "Announces the state through `label`, which defaults to a word for the state, and shows it with the img role.",
    "Hides the dot from assistive tech with `label={false}` when text beside it already names the state.",
    "Exports `statusDotVariants` so your own state or tone colour can be added to the same map."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The dot paints as it is",
      timing: "none"
    },
    {
      state: "Busy or blocked",
      moves: "A ring around the dot pings in a loop",
      timing: "none"
    },
    {
      state: "State change",
      moves: "The dot colour changes at once",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The ring does not play",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "badge",
      title: "Badge",
      note: "Pairs with it: a badge with `dot` is the labelled version of the same state."
    },
    {
      slug: "avatar",
      title: "Avatar",
      note: "Pairs with it: Avatar draws its own presence dot, use this one beside a name."
    },
    {
      slug: "uptime-bar",
      title: "Uptime bar",
      note: "Pairs with it: the dot shows the state now, the bar shows the days before."
    }
  ],
  notes: [],
  whenToUse: [
    "A compact state for an agent or item: idle, busy, blocked, failed or finished."
  ],
  whenNotToUse: [
    "A status that needs a word: use [Badge](/docs/badge)."
  ]
};

export default meta;
