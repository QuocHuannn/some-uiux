import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "autonomy",
  title: "Autonomy & Permissions",
  description: "Decide how much an agent may do on its own, per tool, and answer its requests with the exact command, the risk and how long your answer holds.",
  section: "Blocks",
  category: "Review",
  variants: [
    {
      title: "Autonomy dial",
      description: "How much an agent may do on its own - ask every time, ask for risky, or auto - globally and per tool."
    },
    {
      title: "Permission request",
      description: "An agent asks to run something: the exact command, risk, and a once/session/always scope with Allow and Deny from the keyboard."
    }
  ],
  usedFor: [],
  examples: [
    {
      title: "Autonomy & Permissions",
      controls: [
        "Ask again"
      ],
      registry: [
        "autonomy-dial"
      ],
    }
  ],
  registry: [
    "autonomy-dial"
  ],
  props: [
    {
      rows: [
        {
          name: "AutonomyDial · value / defaultValue / onValueChange",
          type: "\"ask\" | \"risky\" | \"auto\"",
          default: "\"risky\"",
          description: "Ask every time · Ask for risky · Auto, with what the level means right under the dial (and a little gauge)."
        },
        {
          name: "AutonomyDial · tools / onToolChange",
          type: "{ id, label, icon?, risk?, autonomy?, description? }[] / (id, autonomy) => void",
          description: "Per-tool overrides: Default (follow the dial), Always ask, Auto; each row says whether it \"Asks first\" or \"Runs freely\". At Ask for risky, low-risk tools run freely; medium and high ask. The header counts how many ask."
        },
        {
          name: "AutonomyDial · copy",
          type: "Partial<Record<level, { label?, explain? }>>",
          description: "Your own wording per level."
        },
        {
          name: "PermissionRequest · agent / tool",
          type: "{ name, model?, icon? } / { name, icon? }",
          description: "\"Coder wants to use Shell\", with the model logo and the tool's icon."
        },
        {
          name: "PermissionRequest · command / cwd / reason",
          type: "string / string / ReactNode",
          description: "The exact command as is (monospace, wraps, scrolls past ~8 lines), where it runs, and why."
        },
        {
          name: "PermissionRequest · risk / riskNote",
          type: "\"low\" | \"medium\" | \"high\" / ReactNode",
          description: "A risk badge and what makes it risky."
        },
        {
          name: "PermissionRequest · scopes / defaultScope",
          type: "(\"once\" | \"session\" | \"always\")[]",
          default: "all three / first",
          description: "How long to allow, explained in words; Always is flagged."
        },
        {
          name: "PermissionRequest · onDecide / decision",
          type: "(decision, scope) => void / { decision, scope }",
          description: "Allow / Deny. Pass decision to show a receipt (\"Allowed for this session\", \"Denied\") instead of the buttons."
        },
        {
          name: "PermissionRequest · hotkeys / autoFocus",
          type: "\"card\" | \"window\" | false / boolean",
          default: "\"card\" / false",
          description: "Enter allows, Esc denies, 1–3 pick the scope, shown as Kbd hints. \"window\" listens page-wide (one prompt at a time)."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Letting users set how much an agent may do alone, per tool, from always ask to fully automatic.",
    "Answering an agent's permission request with the exact command, its risk and how long the answer holds.",
    "An agent that stops mid run to ask the user a question, and carries on with the answer."
  ],
  whenNotToUse: [
    "A queue of pending decisions across many runs: use [Approval Prompt](/docs/approval-prompt).",
    "A simple on/off setting with no risk levels: use [Switch](/docs/switch)."
  ]
};

export default meta;
