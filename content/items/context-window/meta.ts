import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "context-window",
  title: "Context Window",
  description: "How full a model's context is, and what's filling it - with the thresholds spelled out, a compact action, a ring for tight spots and a sparkline per turn.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Show context left",
    "Warn before a limit",
    "Compact a long chat",
    "Break down token use",
    "Header usage ring"
  ],
  examples: [
    {
      title: "Context Window",
      controls: [
        "View",
        "Cells Bar",
        "Add a turn Attach a file"
      ],
      registry: [
        "context-window"
      ],
    }
  ],
  registry: [
    "context-window"
  ],
  props: [
    {
      rows: [
        {
          name: "segments",
          type: "{ id, label, tokens, kind?, color?, reserve? }[]",
          description: "What fills the window, in order. kind (\"system\" | \"tools\" | \"history\" | \"files\" | \"output\" | \"other\") picks a colour; \"output\" is a reserve: hatched after what is used, not counted as used. Custom segments get their own colour."
        },
        {
          name: "limit",
          type: "number",
          description: "Window size in tokens."
        },
        {
          name: "model / limits",
          type: "string / Record<string, number>",
          description: "Look the size up in your own table when limit isn't given (exact name, then ignoring case and spaces). No vendor numbers are built in. Unknown: the breakdown shows without a percentage."
        },
        {
          name: "warnAt / fullAt",
          type: "number",
          default: "0.8 / 0.95",
          description: "Shares of the window (used + reserved). Stated in words (\"Warns at 80% · full at 95%\"), drawn as hairlines on the bar and the sparkline. States: \"60k free\", \"Filling up · 24k left, compact soon\", \"Almost full · the next turn may not fit\", \"Over the limit by 12k\"."
        },
        {
          name: "history",
          type: "number[]",
          description: "Tokens after each turn: a sparkline with the thresholds; drops of a fifth or more are marked as compactions. Hover for a turn's value."
        },
        {
          name: "view / cellTokens",
          type: "\"bar\" | \"cells\" / number",
          default: "\"bar\" / auto",
          description: "Cells: the window as equal cells, each worth cellTokens (default a round number for about 240 cells). Free cells turn amber past warnAt and red past fullAt. Hover a cell or a legend row to light that segment; while compacting the conversation's cells shimmer, then change colour together."
        },
        {
          name: "segments[].parts",
          type: "{ id, label, tokens, detail? }[]",
          description: "What a segment is made of (files, turns). Its legend row opens to list them; tokens: 0 on the segment sums them."
        },
        {
          name: "onRemove",
          type: "(segmentId, partId) => void",
          description: "Shows an x on each part in the open list (remove a file from the context)."
        },
        {
          name: "onNewChat / newChatLabel",
          type: "() => void / string",
          default: "- / \"New chat\"",
          description: "A footer with what's left and a New chat button (primary once it's almost full)."
        },
        {
          name: "onCompact / compactLabel / compacting",
          type: "() => void / string / boolean",
          default: "- / \"Compact\"",
          description: "A Compact button: quiet while ok, primary from warn on; compacting shows a spinner."
        },
        {
          name: "action",
          type: "ReactNode",
          description: "Your own element in the action slot instead of the button."
        },
        {
          name: "variant / size",
          type: "\"bar\" | \"ring\" / number",
          default: "\"bar\" / 32",
          description: "Ring: a donut for headers with the share in the middle, a dot when it warns, and the full breakdown in its tooltip."
        },
        {
          name: "title / formatTokens",
          type: "ReactNode / (n) => string",
          default: "\"Context window\" / 124k",
          description: "Heading (names the region and the meter) and token format."
        },
        {
          name: "a11y",
          type: "role=meter",
          description: "aria-valuetext like \"62% used, 124k of 200k tokens, 16k reserved. 60k free\". Legend items are focusable; focus or hover highlights the segment."
        }
      ]
    }
  ],
  handles: [
    "Totals the segments you pass, system prompt, tools, history, files and an output reserve, against a limit or a model looked up in your own limits table.",
    "Words the state as ok, warn, full or over, with warnAt at 0.8 and fullAt at 0.95 by default, and prints those thresholds under the bar.",
    "Hatches the output reserve and highlights a segment when you hover or focus its legend row, with a per-file list under it.",
    "Shows an x on each file part when you pass onRemove, so a single file can be dropped from the context.",
    "Offers a Compact button through onCompact that stays quiet while ok and turns primary from warn, and spins while compacting is true.",
    "Switches view to a field of cells worth cellTokens each, or variant=\"ring\" for a small donut with the breakdown in a tooltip."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Cells change",
      moves: "A cell's colour changes, staggered across the field",
      timing: "280ms, ease out"
    },
    {
      state: "Ring fills",
      moves: "The arc grows or shrinks to the new share",
      timing: "280ms, ease in-out"
    },
    {
      state: "Legend hover",
      moves: "Other segments dim in the bar",
      timing: "180ms, ease out"
    },
    {
      state: "Legend row hover",
      moves: "The row dims or lights",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Cells, ring and bar change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Installed with it. The ring variant shows its breakdown in one."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Compact, New chat and the remove buttons are its buttons."
    },
    {
      slug: "chat-composer",
      title: "Chat composer",
      note: "Pairs with it: the ring sits in the composer header and shows what the next message costs."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
