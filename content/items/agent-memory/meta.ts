import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-memory",
  title: "Agent Memory",
  description: "What an agent remembers about the user and the project, where each memory came from and which runs used it. Search, filter by scope, edit in place, pin, and forget one or a whole source with undo. A compact variant fits a side panel.",
  section: "Blocks",
  category: "Agents",
  usedFor: [],
  examples: [
    {
      title: "Agent Memory",
      controls: [
        "Layout",
        "Card and side panel Side panel only"
      ],
      registry: [
        "agent-memory"
      ],
    }
  ],
  registry: [
    "agent-memory"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "MemoryItem[]",
          description: "id, text, scope (\"user\" | \"project\" | \"session\"), source? { id, label, href?, kind? }, createdAt, lastUsedAt?, confidence? (0..1), pinned?, uses?, useCount?. Pinned first, then most recently used."
        },
        {
          name: "onEdit",
          type: "(id, text) => void",
          description: "Inline edit: Enter saves, Shift+Enter adds a line, Escape cancels. Text is trimmed."
        },
        {
          name: "onPin",
          type: "(id, pinned) => void",
          description: "Pin toggle (aria-pressed). Pinned memories sort first."
        },
        {
          name: "onForget",
          type: "(ids) => void",
          description: "Forget one memory, or every memory from the same source from the row's menu. They hide at once and an Undo bar shows; onForget runs when it closes (forgetDelayMs), so the app needs no restore logic."
        },
        {
          name: "uses / useCount",
          type: "{ id, label, href?, at }[] / number",
          description: "\"Used 4 times\" opens \"Why was this used?\": the recent runs that read the memory, with links."
        },
        {
          name: "variant",
          type: "\"default\" | \"compact\"",
          default: "\"default\"",
          description: "compact fits a side panel: one menu per row (Pin, Edit, Forget, Forget all from source), less metadata."
        },
        {
          name: "query / scope (+ on…Change)",
          type: "string / ScopeFilter",
          default: "inside",
          description: "Control search and the scope filter from the app, or let the component keep them."
        },
        {
          name: "forgetDelayMs / now",
          type: "number",
          default: "6000 / -",
          description: "Undo window. now fixes the clock for relative times."
        },
        {
          name: "a11y",
          type: "region, list, status",
          description: "Search and scope are labelled; every action names the memory; the undo bar is a polite live region."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Letting users see, correct and forget what an agent remembers about them or a project.",
    "A side panel next to chat that shows the memories in play, with where they came from."
  ],
  whenNotToUse: [
    "The context of a single conversation and how full it is: use [Context Window](/docs/context-window).",
    "A general searchable table of records: use [Data Table](/docs/data-table)."
  ]
};

export default meta;
