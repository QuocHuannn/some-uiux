import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "reasoning-effort",
  title: "Reasoning Effort",
  description: "Choose how hard the model thinks before it answers: Low, Medium or High, with what each is for and a meter of the thinking budget spent in the current run. As a panel, or as a compact menu for a composer toolbar.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Reasoning models with a thinking budget", "Trading speed and cost for quality", "Composer toolbars"],
  examples: [
    { title: "Reasoning Effort", controls: [], registry: ["reasoning-effort"] },
    { title: "In the composer", controls: [], registry: ["reasoning-effort", "chat-composer"] }
  ],
  registry: ["reasoning-effort"],
  props: [
    {
      rows: [
        { name: "levels", type: "EffortLevel[]", default: "Low 1k · Medium 8k · High 32k", description: "{ value, label, budget?, description? }. Budgets are in thinking tokens; set your provider's." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (v) => void", default: "the middle level", description: "The chosen level." },
        { name: "spent", type: "number", description: "Thinking tokens spent in the current run: a meter against the level's budget, amber near and at the limit." },
        { name: "variant", type: "\"panel\" | \"compact\"", default: "\"panel\"", description: "panel: heading, segmented choice, description, meter. compact: a small button with a radio menu." },
        { name: "label / disabled", type: "string / boolean", default: "\"Thinking\"", description: "Heading and names; disabled shows the level but takes no input (e.g. during a run)." }
      ]
    },
    {
      title: "EffortGlyph",
      rows: [{ name: "level / of", type: "number / number", description: "Signal bars filled to the level, for your own buttons." }]
    }
  ],
  handles: [
    "Shows the levels as a segmented choice with a sliding thumb, and what the chosen one is for.",
    "Shows the budget of the chosen level and, during a run, how much of it is spent, turning amber near the limit and saying so when it runs out.",
    "Collapses into a compact button with signal bars and a radio menu with descriptions and budgets, for a composer toolbar.",
    "Supports controlled and uncontrolled use, and a disabled state that still shows the level."
  ],
  states: [
    { state: "Change level", moves: "The thumb slides to it", timing: "120ms, ease in-out" },
    { state: "Budget spent", moves: "The meter fills", timing: "280ms, ease out" },
    { state: "Reduced motion", moves: "Thumb and meter jump", timing: "0ms" }
  ],
  worksWith: [
    { slug: "chat-composer", title: "Chat Composer", note: "Put the compact variant in its footer; pass the label to its effort prop to show it beside the model." },
    { slug: "thinking-state", title: "Thinking State", note: "Shows what the model thought about with that budget." },
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. The panel's choice is a Segmented Control." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The panel's choice is a radio group: arrow keys move between levels.",
        "- The meter is a progressbar with its value read as \"5,079 of 8,192 tokens\".",
        "- The compact button is named with the current level; its menu rows are radio items with descriptions.",
        "- The amber warning is also written out, not colour alone."
      ]
    }
  ],
  whenToUse: ["Models that let you set how long they think, when people should choose between speed and depth."],
  whenNotToUse: ["Choosing the model itself: use [Model Picker](/docs/model-picker)."]
};

export default meta;
