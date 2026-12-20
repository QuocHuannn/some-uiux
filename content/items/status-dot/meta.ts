import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "status-dot",
  title: "Status Dot",
  description: "A small status mark for an agent or a person. The plain dot is colour only; the shaped variant gives every state its own outline (filled, hollow, minus, crescent, diamond) that morphs in place, and an optional label that rolls to the new word without the width jumping. Live states pulse; every state has a spoken label.",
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
    },
    {
      title: "Shapes and labels",
      controls: ["Your status", "Size"],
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
          description: "Accessible label; false makes it decorative. Shown beside the mark with showLabel."
        },
        {
          name: "pulse",
          type: "boolean",
          default: "true",
          description: "Lets live states ping (busy and blocked; online in the shaped variant)."
        },
        {
          name: "tone",
          type: "\"neutral\" | \"accent\" | \"success\" | \"warning\" | \"danger\"",
          description: "A colour role in place of the state's colour."
        },
        {
          name: "status",
          type: "\"online\" | \"busy\" | \"away\" | \"degraded\" | \"offline\"",
          description: "Shaped variant: a presence preset with its own label, colour, shape and pulse. Busy here is red with a minus (do not disturb)."
        },
        {
          name: "shape",
          type: "\"dot\" | \"ring\" | \"bar\" | \"moon\" | \"diamond\"",
          default: "preset's shape, else \"dot\"",
          description: "Shaped variant: the outline. Setting it on a plain state turns the shaped mark on."
        },
        {
          name: "showLabel",
          type: "boolean",
          default: "false",
          description: "Shaped variant: shows the label beside the mark; a change rolls the word over and springs the width."
        },
        {
          name: "announce",
          type: "boolean",
          default: "false",
          description: "Shaped variant: role status with polite live updates, for the one status that matters."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "Shaped variant: an 8, 10 or 12px mark with matching label size."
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
    "Exports `statusDotVariants` so your own state or tone colour can be added to the same map.",
    "Turns into the shaped variant with `status`, `shape` or `showLabel`: online is a filled dot, busy a dot with a minus, away a crescent, degraded a diamond and offline a hollow ring, so the state does not rest on colour alone.",
    "Morphs one box between shapes (the fill drains to a ring, the corners turn to a diamond, a minus or crescent is cut in), so a change reads as the same mark changing.",
    "Rolls a visible label to the new word, the old one leaving upward, while the slot springs to the new width instead of jumping.",
    "Cuts the minus and crescent as holes in a mask, so the surface behind shows through on any background, hover row or card."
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
      state: "Shaped: state change",
      moves: "The outline morphs in place: fill, corners, cut-ins",
      timing: "180ms colour and corners; 410ms glide for turns and cut-ins"
    },
    {
      state: "Shaped: label change",
      moves: "The new word rises in with a slight blur, the old one leaves upward, the width springs",
      timing: "180ms in, 120ms out, glide spring for the width"
    },
    {
      state: "Shaped: online",
      moves: "A soft halo grows and fades, then rests",
      timing: "2800ms loop"
    },
    {
      state: "Reduced motion",
      moves: "The ring and halo do not play; shapes and labels change at once",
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
    "A compact state for an agent or item: idle, busy, blocked, failed or finished.",
    "A person's presence or a service's health where colour alone is not enough: use the shaped variant with `status`."
  ],
  whenNotToUse: [
    "A status that needs a word: use [Badge](/docs/badge)."
  ]
};

export default meta;
