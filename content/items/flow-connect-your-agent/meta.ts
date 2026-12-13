import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-connect-your-agent",
  title: "Connect your agent flow",
  description: "Make an API key for the agent, add the MCP server it should use, and watch its first tool call land. Steps: Create a key, Add the server, First call.",
  section: "Flows",
  category: "Account flows",
  usedFor: ["First-run setup for an agent", "Hand an agent its own API key", "Connect and test an MCP server", "Set what each tool may do", "Prove the connection with a real call"],
  examples: [
    { title: "Create a key", controls: ["Restart"], registry: ["flow-connect-your-agent"] },
    { title: "Add the server", controls: ["Restart"], registry: ["flow-connect-your-agent"] },
    { title: "First call", controls: ["Restart"], registry: ["flow-connect-your-agent"] },
  ],
  registry: ["flow-connect-your-agent", "settings-api-keys", "mcp-servers", "tool-call-card"],
  props: [
    {
      title: "ConnectYourAgentFlow",
      rows: [
        { name: "keys", type: "ApiKey[]", description: "The account's API keys. Add the new one from onCreateKey; Next waits until there is at least one." },
        { name: "scopes", type: "ApiKeyScope[]", description: "What a key may do, offered in the create form." },
        { name: "environments", type: "KeyEnv[]", description: "Environments the create form offers, e.g. [\"live\", \"test\"]." },
        { name: "keysLoading", type: "boolean", default: "false", description: "Keys are still loading: skeleton rows, and Create waits." },
        { name: "onCreateKey", type: "(input, signal) => Promise<CreateKeyResult>", description: "Makes the key. Resolve with the key and its secret, shown once with Copy. The signal aborts on cancel." },
        { name: "onRevokeKey", type: "(id, signal) => Promise<SettingsResult>", description: "Revokes a key once Revoke is held." },
        { name: "servers", type: "McpServer[]", description: "The agent's MCP servers. Add the saved one from onAddServer; Next waits until there is at least one." },
        { name: "onAddServer", type: "(draft) => void | Promise", description: "Saves the server the person added and tested." },
        { name: "onTestServer", type: "(draft, signal) => Promise<McpTestResult>", default: "a simulated test", description: "Test connection in the Add server dialog. The signal aborts when the dialog closes." },
        { name: "onToolChange", type: "(serverId, tool, patch) => void", description: "Off, Ask first or Auto on one tool. Without it the tool modes are read-only." },
        { name: "call", type: "Span", description: "The agent's first call through the new server. Leave it out while the flow waits; a call with no outcome is running." },
        { name: "actors", type: "Actor[]", description: "The agent and its tools, for names and icons on the call." },
        { name: "now", type: "number", description: "Fixes the clock for screenshots and tests." },
        { name: "onRetryCall", type: "(span) => void", description: "Shows Retry when the first call failed." },
        { name: "waiting", type: "ReactNode", default: "\"Start the agent with the new key…\"", description: "What the call screen says while no call has landed." },
        { name: "stage / defaultStage / onStageChange", type: "\"key\" | \"server\" | \"call\"", default: "\"key\"", description: "Controlled or uncontrolled stage. Leave `stage` out and the flow keeps its own." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Create a key", moves: "API keys with Create key; the secret shows once with Copy. Next: add a server stays off until a key exists.", timing: "until a key exists" },
    { state: "Add the server", moves: "MCP Servers, empty at first; Add server opens a dialog to test the connection, then save. Next: first call waits for a server.", timing: "until a server is saved" },
    { state: "Waiting", moves: "A quiet line with a spinner until the host passes the agent's first call.", timing: "until `call` arrives" },
    { state: "First call", moves: "The call as a card: who called which tool, its arguments, then its result or the error with Retry.", timing: "as the call runs" },
  ],
  worksWith: [
    { slug: "mcp-servers", title: "MCP Servers", note: "The servers the agent can reach, with Off, Ask first or Auto per tool." },
    { slug: "tool-call-card", title: "Tool Call Card", note: "The first call as a standalone card." },
    { slug: "settings-layout", title: "Settings Layout", note: "Where the API keys section lives in a settings page." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-connect-your-agent.json`. The flow file is yours to edit; it only moves between the blocks and gates Next on a key and a server.",
        "Connect `onCreateKey` and `onRevokeKey` to your key store and add the new key to `keys`. Connect `onTestServer` and `onAddServer` to your MCP registry and `onToolChange` to the agent's tool policy. When the agent makes its first call with the new key, pass it as `call` and update it as it settles.",
      ],
    },
  ],
  whenToUse: ["A new agent needs credentials and tools before it can work, and you want people to see it work once before they leave setup."],
  whenNotToUse: ["Managing keys or servers later: use the API keys section and [MCP Servers](/docs/mcp-servers) on their own settings pages."],
};

export default meta;

export const flow: FlowSpec = {
  order: 11,
  domain: "account",
  blocks: ["settings-api-keys", "mcp-servers", "tool-call-card"],
  states: ["empty", "loading", "ready", "error", "done"],
  phone: true,
  steps: [
    { id: "create-a-key", label: "Create a key", hint: "Shown once", caption: "Name the key and pick its permissions; the secret shows once with Copy, and Next waits until a key exists.", state: "empty", data: ["keys", "scopes", "environments?", "keysLoading?"], callbacks: ["onCreateKey(input, signal)", "onRevokeKey(id, signal)"] },
    { id: "add-the-server", label: "Add the server", hint: "Test, then save", caption: "No servers yet: Add server opens a dialog that tests the connection before it saves, then each tool gets Off, Ask first or Auto.", state: "empty", data: ["servers"], callbacks: ["onAddServer(draft)", "onTestServer(draft, signal)", "onToolChange(serverId, tool, patch)"] },
    { id: "first-call", label: "First call", hint: "Proof it works", caption: "The agent's first call through the new server, running with its arguments, then settling with the result or an error and Retry.", state: "loading", data: ["call?", "actors?", "now?"], callbacks: ["onRetryCall(span)"] },
  ],
};
