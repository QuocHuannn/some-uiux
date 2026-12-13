import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "activity-stack",
  title: "Activity Stack",
  description: "Several live agent activities in one place: a stack of capsules with the newest on top, one open at a time, a +N chip past the first few, and a finished capsule that dims and leaves.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Many agents at once",
    "Corner of the screen",
    "Background runs",
    "Approvals waiting",
    "Live status wall"
  ],
  examples: [
    {
      title: "Activity Stack",
      controls: [
        "Items",
        "1 2 4 5",
        "Finish the top run"
      ],
      registry: [
        "activity-stack"
      ],
    },
    {
      title: "Operation",
      controls: [
        "State",
        "Queued Running Cancelling Done Failed Cancelled",
        "Progress",
        "Known Unknown"
      ],
      registry: [
        "activity-stack"
      ],
    }
  ],
  registry: [
    "activity-stack"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "ActivityItem[]",
          description: "Newest first. Each has an id, a kind (run, eta, budget, ring, voice, handoff, operation) and that capsule's own props. An operation takes title, message, state (queued, running, cancelling, done, failed, cancelled), progress ({ done, total } or null), error, actions, onDismiss, finished, startedAt and finishedAt. Its onDismiss(reason) gets \"timeout\" when the finished capsule leaves and \"user\" from the Dismiss button, never the click event; finished overrides whether it counts as finished (a cancelled operation with actions, such as Run again, does not: it stays undimmed and does not leave until you act)."
        },
        {
          name: "max",
          type: "number",
          default: "3",
          description: "How many show before the +N chip."
        },
        {
          name: "expandedId / defaultExpandedId / onExpandedChange",
          type: "string | null",
          default: "null",
          description: "The one open capsule. Opening another closes it."
        },
        {
          name: "tone",
          type: "\"auto\" | \"inverse\" | \"surface\"",
          default: "\"auto\"",
          description: "The surface of every capsule: inverse is the opposite of the page, surface is the page's own card, auto is inverse for pills and surface for cards."
        },
        {
          name: "dismissAfterMs / onDismiss",
          type: "number / (id) => void",
          default: "4000",
          description: "A finished item (done, a finished run, an ETA of 0, a cancelled operation with no actions) dims, then onDismiss(id) fires. Remove it from items to make it leave. 0 turns it off. An open capsule whose item is gone holds nothing."
        },
        {
          name: "label",
          type: "string",
          default: "\"Agent activities\"",
          description: "The accessible name of the list."
        },
        {
          name: "pauseOnInteract",
          type: "boolean",
          default: "true",
          description: "Hold every dismiss timer while a capsule is open, hovered or has keyboard focus, and go on with the time it had left when released (WCAG 2.2.1). Hover is ignored on touch."
        },
        {
          name: "announce",
          type: "boolean",
          default: "false",
          description: "Adds a visually hidden live region that says \"title: state\" when an item arrives or changes state: polite, and assertive for a failed one. Silent on first render and when nothing changed. Off by default so an app with its own region is not read twice."
        }
      ]
    }
  ],
  handles: [
    "Stacks capsules with the newest on top, each one a run, an ETA, a budget, a ring, a voice call, a handoff or a plain background operation.",
    "Keeps one capsule open at a time: opening another closes the first, so the stack never grows tall.",
    "Folds everything past the first few behind a +N chip, and opens them all on demand.",
    "Lets a new capsule rise in and a finished one dim, then leave, with the rows below closing the gap.",
    "Leaves every capsule's own state to its data: change an item and only that capsule moves.",
    "Holds the dismiss timers while a capsule is open, hovered or focused and goes on with the time left, so nothing leaves while someone is reading it."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The stack paints as it is",
      timing: "none"
    },
    {
      state: "A capsule arrives",
      moves: "It rises in; if several arrive together they follow 40ms apart, four at most",
      timing: "180ms, ease out"
    },
    {
      state: "Open one",
      moves: "The one that was open folds shut as the new one folds open",
      timing: "180ms, ease in and out"
    },
    {
      state: "A capsule finishes",
      moves: "It dims; after the wait the stack calls onDismiss",
      timing: "180ms, then your call"
    },
    {
      state: "Open, hovered or focused",
      moves: "The dismiss waits stop and keep the time they had left; they go on when you let go",
      timing: "none"
    },
    {
      state: "A capsule leaves",
      moves: "Its row folds shut and the rows below slide up",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Rows appear and go at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "agent-activities",
      title: "Agent Activities",
      note: "The six capsules the items pick from."
    },
    {
      slug: "live-activity",
      title: "Live Activity",
      note: "The shell they share."
    },
    {
      slug: "agent-fleet",
      title: "Agent Fleet",
      note: "When you need every agent with detail, not a glance."
    }
  ],
  notes: [],
  whenToUse: [
    "The corner of your app showing every agent that is running right now, as capsules.",
    "A glanceable list of background runs, approvals and handoffs that updates as they change."
  ],
  whenNotToUse: [
    "Every agent with its detail and history: use [Agent Fleet](/docs/agent-fleet).",
    "A single capsule: use [Agent Activities](/docs/agent-activities)."
  ]
};

export default meta;
