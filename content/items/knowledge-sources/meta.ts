import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "knowledge-sources",
  title: "Knowledge Sources",
  description: "Where people manage what an agent can search: uploads and connectors, how far indexing has got, how many chunks each source holds, when it last synced, and why one failed. Each row shows one status signal, so a red badge always means a source needs you.",
  section: "Blocks",
  category: "Agents",
  usedFor: [],
  examples: [
    {
      title: "Knowledge Sources",
      controls: [
        "Simulate indexing Start empty"
      ],
      registry: [
        "knowledge-sources"
      ],
    }
  ],
  registry: [
    "knowledge-sources"
  ],
  props: [
    {
      rows: [
        {
          name: "sources",
          type: "KnowledgeSource[]",
          description: "id, name, kind (upload or connector), connector (a name with a logo in the icon set), detail, status, progress (0 to 1), chunks, lastSyncAt, error."
        },
        {
          name: "status",
          type: "\"ready\" | \"queued\" | \"indexing\" | \"failed\" | \"paused\"",
          description: "Re-sync is disabled while queued or indexing. Indexing without a progress value shows an indeterminate bar."
        },
        {
          name: "connectors",
          type: "string[]",
          default: "[]",
          description: "Names in the Add source menu. Logos come from the icon set (such as Drive or S3); unknown names get a plain glyph."
        },
        {
          name: "onUpload / accept",
          type: "(files: File[]) => void / string",
          description: "Adds Upload files to the menu and opens the file picker. Omit it to hide Upload."
        },
        {
          name: "onConnect",
          type: "(connector: string) => void",
          description: "A connector was picked. Start your own auth flow."
        },
        {
          name: "onResync / onRetry",
          type: "(id: string) => void",
          description: "Re-sync icon on every row; failed rows swap it for Retry."
        },
        {
          name: "onRemove",
          type: "(source) => void",
          description: "Adds Remove source to the row menu. Confirm in your own dialog."
        },
        {
          name: "history",
          type: "number[]",
          description: "Total chunks per day, oldest first, drawn as a sparkline in the header."
        },
        {
          name: "now",
          type: "Date | number | string",
          default: "now",
          description: "Fix the clock so 'synced 2 h ago' is stable in tests and docs. The default is read after mount; server HTML shows the day until then."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Where people manage what an agent can search: uploads, connectors, indexing progress and failures.",
    "A settings page for a RAG product that needs re-sync and retry per source."
  ],
  whenNotToUse: [
    "Edits an agent made to files in a run: use [Inline Diff](/docs/diff).",
    "Memory the agent wrote itself: use [Agent Memory](/docs/agent-memory).",
    "Spend and quota against a plan: use [Usage Meter](/docs/usage-meter)."
  ]
};

export default meta;
