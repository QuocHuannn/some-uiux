import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-policy",
  title: "Agent Policy",
  description: "The permission rules for an agent: Allow, Ask or Deny per tool and arguments, file and network scopes as patterns, a spend and a step cap, and a panel that tries a tool call and shows which rule decides it.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Agent settings page",
    "Workspace security defaults",
    "Reviewing what a scheduled agent may touch",
    "Explaining why a call was blocked"
  ],
  examples: [
    {
      title: "Agent Policy",
      controls: [
        "Policy",
        "Repo helper Locked down",
        "Run so far",
        "12 steps, $0.40 199 steps, $4.90"
      ],
      registry: [
        "agent-policy"
      ],
    },
    {
      title: "Try a case",
      controls: [],
      registry: [
        "agent-policy"
      ],
    },
    {
      title: "Read-only summary",
      controls: [],
      registry: [
        "agent-policy"
      ],
    }
  ],
  registry: [
    "agent-policy"
  ],
  props: [
    {
      rows: [
        {
          name: "value",
          type: "Policy",
          description: "The rules: fallback, tools, files, hosts and caps."
        },
        {
          name: "onChange",
          type: "(policy: Policy) => void",
          description: "Every edit, with the whole new policy. Without it the editor is read-only."
        },
        {
          name: "title",
          type: "ReactNode",
          default: "\"Agent policy\"",
          description: "Heading."
        },
        {
          name: "description",
          type: "ReactNode | null",
          default: "a summary",
          description: "Line under the heading. Default counts the rules and caps (\"6 tool rules, 2 file scopes, 3 hosts, $5.00 and 200 steps\"). null hides it."
        },
        {
          name: "showTester",
          type: "boolean",
          default: "true",
          description: "Show the Try a case panel and the row highlight."
        },
        {
          name: "testCase",
          type: "PolicyCase",
          description: "The call in the tester, controlled: { tool, args?, paths?, hosts?, costUsd? }."
        },
        {
          name: "defaultTestCase",
          type: "PolicyCase",
          default: "shell, git push origin main",
          description: "Starting call when the tester is not controlled."
        },
        {
          name: "onTestCaseChange",
          type: "(call: PolicyCase) => void",
          description: "Called as the tool or arguments are typed."
        },
        {
          name: "usage",
          type: "{ spentUsd?, steps? }",
          description: "What the run has used so far. The caps count from here."
        },
        {
          name: "onDecision",
          type: "(decision: PolicyDecision) => void",
          description: "Called when the tester's outcome, reason or deciding rule changes."
        },
        {
          name: "className",
          type: "string",
          description: "On the card."
        }
      ]
    }
  ],
  handles: [
    "Tool rules as a tool pattern plus an optional arguments pattern, each set to Allow, Ask or Deny.",
    "File scopes as path patterns (`**` crosses folders) and network scopes as host patterns (`*.acme.dev`).",
    "A spend cap and a step cap per run, counted from the usage you pass.",
    "A default for anything no rule matches.",
    "Try a case: type a tool call, see the outcome, the reason and the rule that decided it, highlighted in place.",
    "Paths and hosts named in the arguments are found and checked against the scopes."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing moves. The deciding row is already marked",
      timing: "none"
    },
    {
      state: "Case changes",
      moves: "The highlight moves to the new deciding row; the outcome badge and reason swap",
      timing: "120ms colour, ease out"
    },
    {
      state: "Rule edited",
      moves: "The result updates as you type",
      timing: "120ms colour"
    },
    {
      state: "Rule added",
      moves: "The row appears and its first field takes focus",
      timing: "none"
    },
    {
      state: "Rule removed",
      moves: "The row goes; focus moves to the next row's Remove, or Add",
      timing: "none"
    },
    {
      state: "Over a cap",
      moves: "The Caps group is marked and the case is Blocked",
      timing: "120ms colour"
    },
    {
      state: "Read-only",
      moves: "No Add or Remove; fields cannot be edited",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The highlight changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
