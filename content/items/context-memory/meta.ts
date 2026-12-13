import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "context-memory",
  title: "Context Memory",
  description: "A long conversation folds into a few memory notes, and the next run recalls the right one. A 4:3 card for bento grids, a wide scene for heroes, and a quiet mode for dashboards.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "Bento card about agent memory",
    "Dashboard card next to a memory list",
    "Long chats that need a summary story",
    "Hero scene for context and recall"
  ],
  examples: [
    {
      title: "Context Memory",
      controls: [
        "Mode",
        "Loop Play once",
        "Recalled note",
        "Billing Policy Style",
        "Paused",
        "Replay",
        "![Context Memory preview]"
      ],
      registry: [
        "context-memory"
      ],
    },
    {
      title: "Context Memory 2",
      controls: [],
      registry: [
        "context-memory"
      ],
    }
  ],
  registry: [
    "context-memory"
  ],
  props: [
    {
      rows: [
        {
          name: "notes",
          type: "{ id, text, tag? }[]",
          default: "3 billing and style notes",
          description: "What the long conversation is compacted into. Three or four read best; the fifth is not drawn."
        },
        {
          name: "thread",
          type: "{ from: 'user' | 'agent', text }[]",
          default: "6 short lines",
          description: "The conversation that fills first. Up to six lines are drawn; the narrow card shows four."
        },
        {
          name: "messageCount",
          type: "number",
          default: "214",
          description: "The size of the long run, shown as the counter."
        },
        {
          name: "recall",
          type: "string",
          default: "the second note",
          description: "The id of the note the next run pulls in. It lights up, a line is drawn from it, and it is echoed as 'Recalled'. Notes wrap, they are never cut."
        },
        {
          name: "prompt / answer",
          type: "string",
          default: "a refund request and its reply",
          description: "The next run's first message, and the reply that uses the recalled note."
        },
        {
          name: "mode",
          type: "'loop' | 'once'",
          default: "'loop'",
          description: "Loop repeats the story. Once stops on the recalled frame."
        },
        {
          name: "quiet",
          type: "boolean",
          default: "false",
          description: "A compact single card for a dashboard: the memory notes and one recall line, opacity only. No thread, no new run."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Holds the scene. It also stops offscreen and in hidden tabs."
        },
        {
          name: "className",
          type: "string",
          description: "On the root, a size container. Under 560px it is a 4:3 card (the next run takes the thread's place, the memory sits below); from 560px the three parts sit side by side. `quiet` ignores this."
        }
      ]
    }
  ],
  handles: [
    "Plays one story in four beats: a long chat fills, its lines fly into a few memory notes as the counter ticks down, a new run opens, and a line is drawn from the note it needs.",
    "Takes your own `notes` (id, text, optional tag), a `thread` of up to six lines and a `messageCount`, and recalls the note named by `recall`, by default the second. Notes wrap onto two lines, they are never cut.",
    "Writes the next run from `prompt` and `answer`, and echoes the recalled note as a 'Recalled' line so it is clear where the answer came from.",
    "Loops with `mode` set to loop, or plays once and holds the recalled frame with `once`, which suits a dashboard that should not keep moving.",
    "Changes shape with its container: under 560px it is a 4:3 card where the next run takes the thread's place; from 560px the thread, the memory and the next run sit side by side.",
    "Turns into one compact card with `quiet`: the memory notes and a single recall line, opacity only, for a dashboard. Text is fixed at 11 to 12.5px, so it stays readable at 320px."
  ],
  states: [
    {
      state: "First render",
      moves: "The conversation is full and the memory slots are empty",
      timing: "none"
    },
    {
      state: "Compact",
      moves: "Each line travels into its note slot, 40ms apart, and the counter ticks down; the notes land as the lines arrive",
      timing: "none, a half-second flight"
    },
    {
      state: "Recall",
      moves: "The next run opens, the chosen note lights, a line is drawn from it to the Recalled line, then the answer appears",
      timing: "180ms, ease out"
    },
    {
      state: "Loop end",
      moves: "The recalled frame dissolves straight back to the first one, never through an empty scene (loop only)",
      timing: "180ms, ease out"
    },
    {
      state: "Offscreen, hidden tab or paused",
      moves: "The story holds where it is",
      timing: "none"
    },
    {
      state: "Reduced motion and the server render",
      moves: "The finished frame shows: notes kept, one recalled, the answer written",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "agent-memory",
      title: "Agent memory",
      note: "Pairs with it: the illustration tells the story, the component lists the real entries."
    },
    {
      slug: "context-window",
      title: "Context window",
      note: "Pairs with it: the window shows how full it is, this shows what is kept."
    },
    {
      slug: "tab-overload",
      title: "Tab overload",
      note: "Sibling illustration: the same 4:3 card shape and the same pause and reduced motion gate."
    }
  ],
  notes: [],
  whenToUse: [
    "A feature or bento card about memory: a long chat shrinks to a few notes and the next run starts with the right one.",
    "A quiet dashboard card next to an agent's memory list, in `quiet` mode: just the notes and one recall line, playing once."
  ],
  whenNotToUse: [
    "Showing the real memory entries of an agent: use [Agent Memory](/docs/agent-memory).",
    "Showing how full the context window is: use [Context Window](/docs/context-window)."
  ]
};

export default meta;
