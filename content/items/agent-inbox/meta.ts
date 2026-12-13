import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-inbox",
  title: "Agent Inbox",
  description: "One queue of everything agents are waiting on a person for. A list on the left, the open item on the right, keys for the common answers, bulk actions, and an undo before anything is sent. Controlled: you pass the items and answer onResolve.",
  section: "Blocks",
  category: "Review",
  usedFor: [
    "Human in the loop",
    "Approvals queue",
    "Agent questions",
    "Diff review",
    "Failed runs"
  ],
  examples: [
    {
      title: "Agent Inbox",
      controls: [
        "Group",
        "None Agent Kind",
        "Fail the next resolve",
        "An agent asks something Reset"
      ],
      registry: [
        "agent-inbox"
      ],
    },
    {
      title: "Your own kind",
      controls: [],
      registry: [
        "agent-inbox"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "agent-inbox"
      ],
    },
    {
      title: "With an agent run",
      controls: [],
      registry: [
        "agent-inbox"
      ],
    }
  ],
  registry: [
    "agent-inbox"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "InboxItem[]",
          description: "Everything waiting. An item has id, kind, agent, title, createdAt and optionally summary, urgency, unread and task. Remove an item once its resolve went through."
        },
        {
          name: "onResolve",
          type: "(item, { action, answer? }) => Promise | void",
          description: "The person answered. action is approve, deny or done (the words change per kind: Retry and Skip for a failed run, Accept and Request changes for a diff). Called after the undo window; a rejection puts the item back."
        },
        {
          name: "onRead",
          type: "(item) => void",
          description: "The item was opened. Its unread dot clears on screen at once."
        },
        {
          name: "renderItem",
          type: "(item, { resolve }) => ReactNode",
          description: "Draws the detail of a custom item. resolve answers it like the built in buttons."
        },
        {
          name: "defaultGroupBy",
          type: "\"none\" | \"agent\" | \"kind\"",
          default: "\"none\"",
          description: "The first grouping. The person can change it, and filter by agent, kind and urgency."
        },
        {
          name: "undoMs",
          type: "number",
          default: "5000",
          description: "How long a resolve waits for Undo (or Z). 0 calls onResolve at once and shows no undo. Leaving the page sends what is waiting."
        },
        {
          name: "now",
          type: "number",
          description: "Fixes the clock, for tests and screenshots. Without it the ages tick every 30 seconds."
        },
        {
          name: "empty",
          type: "ReactNode",
          description: "Replaces the nothing-waiting state."
        },
        {
          name: "Item kinds",
          type: "approval | question | diff | failure | custom",
          description: "approval: detail. question: prompt, choices?, allowText?. diff: path with before and after, or patch. failure: tool, error, input?. custom: actions?, data?."
        },
        {
          name: "inboxFromApprovals / decisionOf",
          type: "(approvals, actors) => items / (resolution) => decision",
          description: "The adapter side: run approvals as items, and an answer back as approved or denied."
        }
      ]
    }
  ],
  handles: [
    "Puts everything agents wait on a person for in one list: approvals, questions, diffs to review, failed runs, and any kind you draw yourself.",
    "Shows the open item beside the list on a wide block and in a bottom sheet on a narrow one, built from Approval Prompt, Inline Diff and Tool Call Card instead of redrawn.",
    "Takes the keyboard: J and K move, Enter opens, A approves, D denies, E marks done, X selects and Z undoes. Typing in an answer box is never hijacked.",
    "Acts on the selection with a bulk bar, and leaves out what needs more input: a question is skipped, never approved without an answer.",
    "Lets a resolved item leave at once, waits the undo window before it calls onResolve, and brings the item back with a message when the call fails.",
    "Says what changed to a screen reader through one polite live region: the open row, new arrivals, resolved, undone and failed."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The list paints as it is",
      timing: "none"
    },
    {
      state: "An item arrives",
      moves: "Its row rises in at the top. Only items that were not there on first render and not there before a filter was set play it",
      timing: "180ms, ease out"
    },
    {
      state: "An item is resolved",
      moves: "Its row folds shut and the next one becomes the open item",
      timing: "120ms, ease out"
    },
    {
      state: "Undo bar",
      moves: "Fades in with the resolve and out after the undo window or on Undo",
      timing: "120ms, ease out"
    },
    {
      state: "A resolve fails",
      moves: "The row comes back where it was, with an error line",
      timing: "none"
    },
    {
      state: "Open another item",
      moves: "The detail swaps at once",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Rows appear and go at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "Draws the approval items and their decision buttons."
    },
    {
      slug: "inline-diff",
      title: "Inline Diff",
      note: "Draws the review items."
    },
    {
      slug: "tool-call-card",
      title: "Tool Call Card",
      note: "Draws the failed runs."
    },
    {
      slug: "activity-stack",
      title: "Activity Stack",
      note: "A glance at what runs; the inbox is what waits for you."
    }
  ],
  notes: [],
  whenToUse: [
    "One place for everything agents are waiting on a person for: approvals, questions, diffs to review and failed runs.",
    "A review queue where the person works through items from the keyboard, in bulk, with an undo."
  ],
  whenNotToUse: [
    "Glancing at what is running right now: use [Activity Stack](/docs/activity-stack).",
    "One request to approve inside a chat or a run: use [Approval Prompt](/docs/approval-prompt).",
    "Every agent with its detail and history: use [Agent Fleet](/docs/agent-fleet)."
  ]
};

export default meta;
