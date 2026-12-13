import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "context-treemap",
  title: "Context Treemap",
  description: "What fills an agent's context, as a map: the system prompt, tools, memory, every file, every turn and tool result is a tile sized by its tokens, with free room as a dashed tile. Tiles glide as the session grows, and a compaction squeezes the old turns into their summary.",
  section: "Blocks",
  category: "Agents",
  usedFor: [],
  examples: [
    {
      title: "Context Treemap",
      controls: [
        "Add a turn Read a file Reset"
      ],
      registry: [
        "context-treemap"
      ],
    },
    {
      title: "Near the limit",
      controls: [],
      registry: [
        "context-treemap"
      ],
    }
  ],
  registry: [
    "context-treemap"
  ],
  props: [
    {
      rows: [
        {
          name: "segments",
          type: "ContextSegment[]",
          description: "The same shape as Context Window: { id, label, tokens, kind?, reserve?, parts?, detail?, summaryOf? }. Each part (a file, a turn, a tool result) gets its own tile inside its segment. tokens: 0 sums the parts."
        },
        {
          name: "limit / model / limits",
          type: "number / string / Record<string, number>",
          description: "Window size, or a lookup in your own table. Free room is the dashed tile; over the limit there is none and the numbers turn red."
        },
        {
          name: "warnAt / fullAt",
          type: "number",
          default: "0.8 / 0.95",
          description: "Thresholds for the state line: \"60k free\", \"Filling up\", \"Almost full\"."
        },
        {
          name: "onCompact / compacting / compactLabel",
          type: "() => void / boolean / string",
          default: "- / - / \"Compact\"",
          description: "The Compact button. While compacting the conversation tiles pulse. Replace the old turns with a part whose summaryOf lists their ids: they fly into it."
        },
        {
          name: "before",
          type: "ContextSegment[]",
          description: "The window before a compaction: a Before / After switch glides between the two, and the line says how much it freed."
        },
        {
          name: "onOpen",
          type: "(tile) => void",
          description: "Click or Enter on a tile. The tile has segmentId, partId, label, tokens and detail."
        },
        {
          name: "height / title / freeLabel / formatTokens",
          type: "number / ReactNode / string / (n) => string",
          default: "300 / \"Context\" / \"Free\" / 124k",
          description: "Map height in px, heading, the free tile's name and the token format."
        },
        {
          name: "a11y",
          type: "role=meter, focusable tiles",
          description: "The header is a meter with the share in words. Every tile is focusable (a button with onOpen) and named like \"session.ts, Files: 11.8k tokens, 6%\"; focus shows the same line as hover. Motion stops under reduced motion."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Showing what fills an agent's context file by file and turn by turn, so people see what to drop.",
    "Making a compaction visible: the old turns squeeze into their summary, with a before and after.",
    "A debug or inspector panel next to a run, where clicking a tile opens that file or turn."
  ],
  whenNotToUse: [
    "A small how-full indicator in a header or composer: use [Context Window](/docs/context-window).",
    "Billing, credits or spend against a plan: use [Usage Meter](/docs/usage-meter)."
  ]
};

export default meta;
