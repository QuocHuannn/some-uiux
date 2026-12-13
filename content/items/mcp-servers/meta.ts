import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mcp-servers",
  title: "MCP Servers",
  description: "The MCP servers an agent can use, and what each one may do: status in words with the full reason when it breaks, tool counts, and Off, Ask or Auto for each tool. Add, test, reconnect and remove are callbacks to your backend.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "MCP Servers",
      controls: [
        "Data",
        "Five servers Empty"
      ],
      registry: [
        "mcp-servers"
      ],
    }
  ],
  registry: [
    "mcp-servers"
  ],
  props: [
    {
      rows: [
        {
          name: "servers",
          type: "McpServer[]",
          description: "id, name, transport (\"http\" | \"stdio\"), target (URL or command), status, reason?, tools, lastUsedAt?, icon?. The logo defaults to a brand mark matched by name, else initials."
        },
        {
          name: "status",
          type: "\"connected\" | \"connecting\" | \"needs-auth\" | \"error\" | \"disabled\"",
          description: "Spelled out next to a coloured dot. needs-auth and error show their full reason under it (it wraps, never cut off) and an Authorize or Reconnect button in its own column."
        },
        {
          name: "tools",
          type: "{ name, description?, access, enabled, requiresApproval }[]",
          description: "Shown when the row is expanded, as flat rows: name, Read or Write, the full description and one Off / Ask / Auto control (toolMode). Ask is the Autonomy ask level for that tool; new write tools should start at Ask (defaultToolMode)."
        },
        {
          name: "onToolChange",
          type: "(serverId, tool, { enabled?, requiresApproval? }) => void",
          description: "A tool's mode changed: Off sends { enabled: false }, Ask and Auto send { enabled: true, requiresApproval } (modePatch). Without it the controls are read-only."
        },
        {
          name: "onServerEnabledChange",
          type: "(id, enabled) => void",
          description: "The server switch. Off means status \"disabled\": its tools are greyed out."
        },
        {
          name: "onReconnect / onRemove",
          type: "(id) => void",
          description: "Reconnect shows for needs-auth (\"Authorize\") and error, and in the row's menu. Remove sits in the menu and asks to confirm first."
        },
        {
          name: "onTestServer",
          type: "(id) => void | Promise<McpTestResult | void>",
          description: "Adds Test connection to the row's menu. A resolved result shows under the status, in green or red."
        },
        {
          name: "onAdd",
          type: "(draft) => void | Promise",
          description: "Shows Add server. The dialog asks for a name, transport, URL or command and headers or env vars, and refuses pasted secrets: values must be placeholders like ${FORGE_TOKEN}."
        },
        {
          name: "onTest",
          type: "(draft, signal?) => Promise<McpTestResult>",
          default: "simulateTest",
          description: "Test connection in the dialog. The default is a believable simulation for demos."
        },
        {
          name: "defaultExpanded / now",
          type: "string[] / number",
          description: "Rows open at first. now fixes the clock for \"Last used\"."
        },
        {
          name: "a11y",
          type: "region, buttons, radios, menu",
          description: "The card is a region named by its title. Rows are buttons with aria-expanded; each tool's mode is a radio group, and every switch, button and menu names its server or tool."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A settings page where users connect the MCP servers an agent may use and see which are healthy.",
    "Narrowing what an agent can do per tool: Off, Ask first or Auto for each one."
  ],
  whenNotToUse: [
    "One global autonomy level or a single permission request: use [Autonomy & Permissions](/docs/autonomy).",
    "Showing one tool call and its result inside a run: use [Tool Call Card](/docs/tool-call-card)."
  ]
};

export default meta;
