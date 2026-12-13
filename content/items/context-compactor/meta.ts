import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "context-compactor",
  title: "Context Compactor",
  description: "A context window you can compact and watch. Press Compact and the old turns squeeze into one Summary segment, the farthest first, while the total rolls down and the saving is called out. Your backend decides what is folded; the component animates whatever parts come back.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Fold old turns into a summary",
    "Show an auto-compaction",
    "Free room in a long session"
  ],
  examples: [
    {
      title: "Context Compactor",
      controls: [
        "Reset"
      ],
      registry: [
        "context-compactor"
      ],
    }
  ],
  registry: [
    "context-compactor"
  ],
  props: [
    {
      rows: [
        {
          name: "partsrequired",
          type: "CompactPart[]",
          default: "required",
          description: "What fills the context, in order: id, label, tokens, kind (system, tools, files, history, summary, other) and keep for a pinned part."
        },
        {
          name: "limitrequired",
          type: "number",
          default: "required",
          description: "The model's context window in tokens."
        },
        {
          name: "onCompact",
          type: "() => void",
          description: "Press Compact. Set compacting while it works and pass the new parts when done. No callback, no button."
        },
        {
          name: "compacting",
          type: "boolean",
          default: "false",
          description: "Shows a spinner on the button and is announced."
        },
        {
          name: "actionLabel",
          type: "string",
          default: "\"Compact\"",
          description: "The button's words."
        },
        {
          name: "planCompaction / applyCompaction",
          type: "helpers",
          description: "A default fold: history parts not kept, except the two newest, into one summary of a tenth of their size (400 tokens at least)."
        },
        {
          name: "Motion",
          type: "-",
          description: "Leaving parts squeeze to nothing on the slow token, ease in-out, the farthest from the summary first (55ms a step, 240ms in all); the summary grows from nothing; the total rolls on the Odometer; Saved pops with usePlay confirm. Reduced motion: the new parts at once."
        }
      ]
    }
  ],
  handles: [
    "Diffs the parts it is given: the ones that left squeeze to nothing and new ones grow from nothing, in place.",
    "Squeezes the leaving parts from the far end toward where the summary lands, so the eye follows the fold.",
    "Calls a compaction out once, with the tokens saved, when a summary part arrives as others leave.",
    "Rolls the total down like an odometer and keeps the share of the window, amber from 80% and red past it.",
    "Offers planCompaction and applyCompaction: old unpinned history, except the two newest turns, into a tenth of its size.",
    "Lists every part with its size under the bar, so the fold reads without colour."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing",
      timing: "none"
    },
    {
      state: "Compacting",
      moves: "A spinner on the button",
      timing: "none on the bar: it waits for the new parts"
    },
    {
      state: "Parts leave",
      moves: "They squeeze farthest first, then the summary grows",
      timing: "280ms, ease in-out, farthest first"
    },
    {
      state: "Total changes",
      moves: "The changed places roll down",
      timing: "420ms, ease out, roll"
    },
    {
      state: "Saved",
      moves: "The check pops once",
      timing: "420ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The new parts at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "context-window",
      title: "Context Window",
      note: "The same fill as a ring or a bar, read-only."
    },
    {
      slug: "context-treemap",
      title: "Context Treemap",
      note: "Exploring what fills the context, part by part."
    }
  ],
  notes: [],
  whenToUse: [
    "A long agent session where people choose when to fold old turns into a summary.",
    "Showing what an automatic compaction just did and how much room it bought."
  ],
  whenNotToUse: [
    "Reading how full the context is, with no action: use [Context Window](/docs/context-window).",
    "Exploring what fills the context, part by part: use [Context Treemap](/docs/context-treemap)."
  ]
};

export default meta;
