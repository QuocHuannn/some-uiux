import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "approval-prompt",
  title: "Approval Prompt",
  description: "Requests an agent cannot carry out without you: who asks, what it wants to do, a preview of the action, and Approve / Deny. Decisions go straight back into the run. A shell command can be read back in plain words first: what it deletes, where it sends things, and which parts could not be understood.",
  section: "Blocks",
  category: "Review",
  usedFor: [
    "Approve a refund",
    "Run a shell command",
    "Merge a change",
    "Spend over budget",
    "Send an email"
  ],
  examples: [
    {
      title: "Approval Prompt",
      controls: [
        "Ask for approval"
      ],
      registry: [
        "approval-prompt"
      ],
    },
    {
      title: "A command in plain words",
      controls: [
        "Clean up Send logs Install Look around",
        "Your own command"
      ],
      registry: [
        "approval-prompt"
      ],
    }
  ],
  registry: [
    "approval-prompt"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "Read approvals from a run and emit decisions to it."
        },
        {
          name: "approvals / actors",
          type: "Approval[] / Actor[]",
          default: "[]",
          description: "Plain data instead of a run."
        },
        {
          name: "onDecision",
          type: "(approval, decision) => void",
          description: "Called on every Approve or Deny."
        },
        {
          name: "history",
          type: "number",
          default: "3",
          description: "Resolved requests kept under the pending ones."
        },
        {
          name: "empty",
          type: "ReactNode",
          default: "nothing",
          description: "Shown when nothing is waiting and there is no history."
        },
        {
          name: "live",
          type: "boolean",
          default: "true",
          description: "Announce new requests to screen readers. Turn it off for demos that ask on a timer."
        },
        {
          name: "detailAs",
          type: "\"code\" | \"text\"",
          default: "\"code\"",
          description: "How detail reads: \"code\" (a command, a diff, JSON) in a code block, or \"text\" (a reason in sentences, such as why a refund) as a paragraph."
        },
        {
          name: "renderUnderDetail",
          type: "(approval) => ReactNode",
          description: "Goes between the detail and the buttons. For a shell command, return <ShellReadback command={approval.detail} />."
        },
        {
          name: "ShellReadback",
          type: "{ command, labels? }",
          description: "From approval-prompt/shell-readback: one line per step of the command, in order. Marks what deletes, sends out or runs unseen code, and every part it does not understand. It never calls a command safe. readShell(command) in shell-reading gives the same as data: { steps, level, complete }."
        },
        {
          name: "labels",
          type: "Partial<ApprovalPromptLabels>",
          description: "The words on the card, for another language or another verb (\"Decline\" instead of \"Deny\")."
        },
        {
          name: "now",
          type: "number",
          description: "The clock the \"ago\" times read against. Leave it out for the wall clock (read after mount, so server and client HTML match); a replay passes its own."
        }
      ]
    }
  ],
  handles: [
    "Lists every request waiting for a person, newest first, with who asks, what it wants and how long ago.",
    "Shows a preview of the action under the title: a command, a diff or your own node through renderDetail.",
    "Reads a shell command back in plain words when you ask it to: pipes, chains, substitutions, redirects and wrapped shells are followed, and a command or option it does not know is named as not understood.",
    "Sends Approve and Deny back into the run as an approval.resolve event, so the agent carries on.",
    "Keeps the last few decisions listed under the pending ones, so you can see what was just resolved.",
    "Announces a new request to screen readers through a polite live region, which you can turn off for demos.",
    "Reads from a run or from plain props, so it works inside an agent view or on its own."
  ],
  states: [
    {
      state: "New request",
      moves: "The card appears at once and the live region announces it",
      timing: "none"
    },
    {
      state: "Press Approve or Deny",
      moves: "The button scales to 0.97",
      timing: "120ms, ease out"
    },
    {
      state: "Decided",
      moves: "The card leaves the pending list and a row joins the history",
      timing: "none"
    },
    {
      state: "Age label",
      moves: "The time since the request updates",
      timing: "every 5s, no animation"
    },
    {
      state: "Reduced motion",
      moves: "The press does not scale",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Approve and Deny are its buttons."
    },
    {
      slug: "code-block",
      title: "Code block",
      note: "Installed with it. Shows the command or diff under the title."
    },
    {
      slug: "agent-monitor",
      title: "Agent monitor",
      note: "Pairs with it: the monitor shows the run, this lists what waits on you."
    }
  ],
  notes: [],
  whenToUse: [
    "Approving a tool call before it runs: several requests wait for a human decision, each with a preview and Approve or Deny.",
    "Commands an agent wants to run, for people who do not read shell fluently.",
    "Review queues across runs, where people work through approvals one by one."
  ],
  whenNotToUse: [
    "One request inline in a chat thread, with risk and scope: use [Autonomy & Permissions](/docs/autonomy).",
    "Deciding by itself whether a command may run: the readback helps a person look, it is not a sandbox or a permission check.",
    "Confirming a destructive action of your own app: use [Dialog](/docs/dialog)."
  ]
};

export default meta;
