import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tool-call-card",
  title: "Tool Call Card",
  description: "Tool calls as quiet lines: the tool, what it did in plain words, a live timer and the status. Fold one open for the arguments and the result, copy either, and retry a failure in place. Calls waiting on a person hold in their row with Deny and Approve. A group sums up a turn's calls in one line.",
  section: "Blocks",
  category: "Review",
  usedFor: [
    "Show one tool call",
    "Debug a failed call",
    "Retry a call",
    "Group calls in a reply",
    "Inspect arguments and result",
    "Approve or deny a call before it runs"
  ],
  examples: [
    {
      title: "Tool Call Card",
      controls: [
        "One line per call",
        "Replay the turn"
      ],
      registry: [
        "tool-call-card"
      ],
    },
    {
      title: "States",
      controls: [],
      registry: [
        "tool-call-card"
      ],
    },
    {
      title: "Standalone card",
      controls: [
        "Show",
        "Latest successful call Latest failed call Latest running call"
      ],
      registry: [
        "tool-call-card"
      ],
    },
    {
      title: "Approve in place",
      controls: [
        "Start over"
      ],
      registry: [
        "tool-call-card",
        "button"
      ],
    },
    {
      title: "Find and replace",
      controls: [
        "Find and replace"
      ],
      registry: [
        "tool-call-card"
      ],
    }
  ],
  registry: [
    "tool-call-card"
  ],
  props: [
    {
      rows: [
        {
          name: "span",
          type: "Span",
          description: "The call: from, to, startedAt, endedAt?, outcome?, summary?, input?, output?, error?. No outcome means it is running."
        },
        {
          name: "run + spanId",
          type: "AgentRun + string",
          description: "Follow a call in a run; updates as it finishes."
        },
        {
          name: "actors",
          type: "Actor[]",
          default: "[]",
          description: "Names and icons when no run is given. The called tool's label is the mono name and picks the logo."
        },
        {
          name: "variant",
          type: "\"line\" | \"card\"",
          default: "\"line\"",
          description: "line: one row that folds open, for chat threads and lists. card: standalone, with who called whom on top and the details open."
        },
        {
          name: "name / icon",
          type: "string / ReactNode",
          default: "tool label / logo",
          description: "Override the mono tool name or the 16px icon (a wrench when nothing matches)."
        },
        {
          name: "open / defaultOpen / onOpenChange",
          type: "boolean",
          default: "open on failure",
          description: "Fold state. Uncontrolled lines open by themselves when the call fails; cards are open."
        },
        {
          name: "onRetry",
          type: "(span) => void",
          description: "Shows Retry next to the error on failed calls."
        },
        {
          name: "maxHeight",
          type: "number",
          default: "220",
          description: "Arguments and result taller than this (px) are capped with a fade and Show more."
        },
        {
          name: "now",
          type: "number",
          default: "ticks",
          description: "Fixes the clock (tests, screenshots). By default the timer ticks while the call runs."
        },
        {
          name: "approval",
          type: "{ state: \"pending\" | \"denied\"; note? }",
          description: "Opt-in. pending: the call has not run; the row says Needs approval, shows the note and Deny / Approve under the title, and has no timer. denied: the call never ran, and the row says so."
        },
        {
          name: "onDecision",
          type: "(span, \"approved\" | \"denied\") => void",
          description: "Approved: start the call and drop its approval. Denied: set the approval to { state: \"denied\" }. Focus moves to the row before the buttons fold away, and the choice is announced."
        },
        {
          name: "sedEdits",
          type: "boolean",
          default: "false",
          description: "Opt-in. An in-place sed in the arguments (the input string, or its command or cmd field), such as sed -i 's/old/new/g' src/a.ts, also shows as find → replace per file above the Arguments, which stay as run. Only plain s commands are read (several -e scripts and ; are fine); anything else, a sed that only prints, and failed or denied calls show no edits. A pending call reads \"Would find and replace\"."
        }
      ]
    },
    {
      rows: [
        {
          name: "ToolCallGroup · spans / run + spanIds",
          type: "Span[] / AgentRun",
          description: "The calls of one turn, in order. With a run, all its spans unless spanIds picks some."
        },
        {
          name: "ToolCallGroup · label",
          type: "ReactNode",
          default: "Used N tools · …",
          description: "Header once nothing runs. The default sums up count, failures and wall time (\"Used 3 tools · 1 failed · 2.6s\"); while running it reads \"Using 3 tools · 1 of 3 done\"."
        },
        {
          name: "ToolCallGroup · open / defaultOpen / onOpenChange",
          type: "boolean",
          default: "open on failure",
          description: "Folds the rows. A failure opens the group and the failed row."
        },
        {
          name: "ToolCallGroup · onRetry / maxHeight / now / sedEdits",
          type: "-",
          description: "Passed to every row."
        },
        {
          name: "ToolCallGroup · approvals / onDecision",
          type: "Record<spanId, ToolCallApproval> / (span, decision) => void",
          description: "Approvals by span id. A pending call opens the group, the header reads \"Waiting for approval · 2 of 3 done\" with a shield, and denied calls add \"1 denied\" without counting toward the time."
        },
        {
          name: "a11y",
          type: "buttons, alert",
          description: "Every line is a button with aria-expanded and aria-controls; status is named (Running, Done, Failed); errors are role=alert; the group's summary is announced politely when the turn ends."
        }
      ]
    }
  ],
  handles: [
    "Reads one call from a span prop, or from a run by spanId, and shows the tool name, a timer and a status of running, success or failure.",
    "Folds open to the arguments and result as highlighted JSON, each with copy, and caps long values at maxHeight with a Show more button.",
    "Opens a failed call by itself, shows its error text, and puts a Retry link beside it when you pass onRetry.",
    "Counts whole seconds while a call runs and shows the exact time, such as 2.7s or 420ms, once it ends.",
    "Switches to variant=\"card\" for a standalone view that is always open and names who called whom.",
    "Sums several calls in ToolCallGroup as one line like \"Used 3 tools, 1 failed, 2.7s\" that folds open to the calls.",
    "Keeps a call that waits on a person in its own row with a shield, a note on what it will do and Deny / Approve, and marks a denied call as never run.",
    "Reads in-place sed commands in a shell call, with bash quoting, -i suffixes and several scripts, and shows each substitution as find → replace with its flags spelled out for screen readers (opt-in sedEdits)."
  ],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Credits",
      paragraphs: ["Reading sed commands for the find and replace view is adapted from an open-source agent transcript viewer (MIT; see THIRD_PARTY_NOTICES.md)."],
    },
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
