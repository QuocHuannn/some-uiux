import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "memory-chips",
  title: "Memory Chips",
  description: "The memories a reply touched, as a row of chips under it: saved, updated (old and new side by side), used and forgotten. Every chip can be forgotten on the spot, and a forgotten one can be brought back.",
  section: "Blocks",
  category: "Trust & safety",
  usedFor: [],
  examples: [
    {
      title: "Memory Chips",
      controls: ["Reset"],
      registry: ["memory-chips"],
    }
  ],
  registry: ["memory-chips"],
  props: [
    {
      rows: [
        { name: "chips", type: "MemoryChip[]", description: "{ id, text, change, previous? }. change is \"saved\", \"updated\", \"used\" or \"forgotten\"; previous is what an updated memory said before." },
        { name: "onForget", type: "(id) => void", description: "Adds a forget button to every chip that is not forgotten. Mark the chip \"forgotten\" in response (or drop it)." },
        { name: "onUndo", type: "(id) => void", description: "Adds Undo to a forgotten chip. Give it back its old change in response." },
        { name: "onManage", type: "() => void", description: "Adds Manage to the header, e.g. to open the Agent Memory panel." },
        { name: "title", type: "ReactNode", default: "\"Memory\"", description: "Header label, followed by a count per change." }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- Each chip reads as a sentence (“Updated from “Deploys on Fridays” to “Deploys on Thursdays””); the glyphs and colours are decoration.",
        "- Forget moves focus to that chip's Undo and Undo moves it back to Forget, so the keyboard never loses its place; both are announced.",
        "- The small buttons grow to a 44px touch target on coarse pointers. Reduced motion drops the chip pop."
      ]
    }
  ],
  whenToUse: [
    "Under a reply that saved or relied on what the assistant remembers, so people can correct it right there.",
    "Making memory visible without sending people to a settings page."
  ],
  whenNotToUse: [
    "Browsing, searching and editing everything remembered: use [Agent Memory](/docs/agent-memory).",
    "Context the model is holding for this conversation only: use [Context window](/docs/context-window)."
  ]
};

export default meta;
