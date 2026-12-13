import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-terminal",
  title: "Agent Terminal",
  description: "Shell commands an agent runs, in one list: streaming output, commands waiting for your approval, exit codes, long output folded, and Re-run.",
  section: "Blocks",
  category: "Review",
  usedFor: [],
  examples: [
    {
      title: "Agent Terminal",
      controls: [],
      registry: [
        "agent-terminal"
      ],
    },
    {
      title: "Waiting for approval",
      controls: [],
      registry: [
        "agent-terminal"
      ],
    },
    {
      title: "Empty",
      controls: [],
      registry: [
        "agent-terminal"
      ],
    }
  ],
  registry: [
    "agent-terminal"
  ],
  props: [
    {
      rows: [
        {
          name: "commands",
          type: "TerminalCommand[]",
          description: "The session, oldest first. { id, command, status, reason?, cwd?, output?, exitCode?, startedAt?, endedAt? }."
        },
        {
          name: "status",
          type: "\"pending\" | \"running\" | \"done\" | \"failed\" | \"denied\" | \"cancelled\"",
          description: "pending waits for a person; denied never ran. The status is shown as an icon and a word, never by colour alone."
        },
        {
          name: "output",
          type: "string",
          description: "Everything printed so far. Append to it while the command runs; the block follows the newest line until the reader scrolls up."
        },
        {
          name: "exitCode / startedAt / endedAt",
          type: "number | null / ms / ms",
          description: "Shown as an exit badge and the run time. A running command's time ticks."
        },
        {
          name: "reason",
          type: "string",
          description: "Why the agent wants to run it, shown above Approve and Deny."
        },
        {
          name: "onApprove / onDeny",
          type: "(command) => void",
          description: "Buttons appear on pending commands. Approve should start the command and set it to running."
        },
        {
          name: "onStop / onRerun",
          type: "(command) => void",
          description: "Stop shows on running commands, Re-run on finished ones. Leave one out to hide its button."
        },
        {
          name: "collapseAfter",
          type: "number",
          default: "12",
          description: "Folds finished output longer than this behind \"Show N more lines\"."
        },
        {
          name: "streamHeight",
          type: "number",
          default: "220",
          description: "How tall a running command's output grows before it scrolls."
        },
        {
          name: "title / host / empty",
          type: "string / string / ReactNode",
          default: "\"Terminal\"",
          description: "Panel heading, the host and directory in the header, and the empty state."
        },
        {
          name: "Screen readers",
          type: "-",
          description: "A polite live region announces a command that needs approval and one that ends, with its exit code. Output is not announced; each output region is labelled and focusable."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "An agent that runs shell commands, where a person follows the output and approves the risky ones.",
    "A session log of commands with their exit codes, where a failed one can be run again."
  ],
  whenNotToUse: [
    "One tool call with its arguments and result: use [Tool Call Card](/docs/tool-call-card).",
    "A single request to approve, not tied to a shell: use [Approval Prompt](/docs/approval-prompt).",
    "Code or a command to copy, not run: use [Code Block](/docs/code-block)."
  ]
};

export default meta;
