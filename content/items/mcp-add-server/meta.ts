import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mcp-add-server",
  title: "MCP Add Server",
  description: "Add a tool server in three steps. Connect: a remote URL with a header or sign-in, a local command with its variables, or a pasted client config. Check: a live log while the client connects, signs in and lists tools. Tools: Off, Ask or Auto for each one, with its arguments one click away, and a trust confirmation before it is added.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["The Add server page behind an MCP servers list", "Onboarding a team's internal tool server", "Importing a server from a config snippet", "Reviewing what a new server can do before agents get it"],
  examples: [
    { title: "MCP Add Server", controls: ["Check", "Connects, Fails", "Add", "Works, Fails"], registry: ["mcp-add-server"] },
    { title: "Local command, empty", controls: [], registry: ["mcp-add-server"] },
  ],
  registry: ["mcp-add-server"],
  props: [
    {
      rows: [
        { name: "onAddrequired", type: "(server: McpNewServer) => void | Promise<unknown>", default: "required", description: "{ draft, tools, serverInfo? }. tools are McpTool rows with the chosen mode, ready for MCP Servers. A rejection shows its message on the last step." },
        { name: "onConnect", type: "McpConnect", default: "simulateConnect", description: "(draft, { signal, log }) => Promise<{ tools, serverInfo? }>. Call log(level, text) for each step; level is \"info\" | \"ok\" | \"warn\" | \"error\". Stop and Back abort the signal. Reject with a readable message." },
        { name: "onCancel", type: "() => void", description: "Shows Cancel on the first step." },
        { name: "defaultDraft", type: "Partial<McpServerDraft>", description: "{ name, transport, target, entries, auth }. auth is \"none\" | \"header\" | \"oauth\". Pre-fill from a catalogue entry." },
        { name: "title", type: "ReactNode", default: "\"Add an MCP server\"", description: "The heading; focus returns to it on every step change." },
        { name: "helpers", type: "parseConfig, cleanDraft, shellArg, serverDraftProblems, withDefaults, simulateConnect", description: "Read a pasted config (arguments with spaces stay quoted), clean a draft the way onConnect and onAdd get it (headers are dropped unless sign-in is Header), check a draft, and give new tools their starting mode." },
      ],
    },
  ],
  handles: [
    "Refuses pasted secrets in headers and variables (the same rule as MCP Servers): values must be placeholders like ${TRACKER_TOKEN}.",
    "Reads a pasted mcpServers config into the form, with a clear reason when the JSON is broken or has no url or command.",
    "Streams the check as a log with times and a glyph and word per line; Stop aborts it and Try again reruns it.",
    "Starts write tools at Ask and read tools at Auto, with one-click presets for Ask for writes and Read only.",
    "Shows each tool's arguments on demand, and will not add the server until the person confirms they trust it.",
  ],
  states: [
    { state: "Checking", moves: "Log lines appear; Choose tools spins", timing: "Until onConnect settles" },
    { state: "Check failed", moves: "The step turns red; the reason shows under the log", timing: "Instant" },
    { state: "Adding", moves: "Add server spins", timing: "Until onAdd settles" },
    { state: "Added", moves: "A confirmation with Add another", timing: "Instant" },
  ],
  worksWith: [
    { slug: "mcp-servers", title: "MCP Servers", note: "The list the new server joins; its tool rows take the same modes." },
    { slug: "elicitation-form", title: "Elicitation Form", note: "When a connected server asks the person for values." },
    { slug: "agent-policy", title: "Agent Policy", note: "Rules on top of per-tool modes." },
  ],
  notes: [{ title: "Accessibility", paragraphs: ["Focus moves to the heading on every step change, and the stepper marks the current step. Fields have labels and their hint or error tied by aria-describedby; header and variable rows name their position.", "The check is a role=log region: new lines are read as they arrive, each with a word for its level. Every tool's mode is a radio group named for the tool; the trust checkbox reports its error in text."] }, { title: "Next to MCP Servers", paragraphs: ["MCP Servers keeps its own quick Add server dialog for name and URL; use this block when people should review tools before an agent gets them."] }],
  whenToUse: ["Adding a tool server where the person should see and limit what it can do before it is live."],
  whenNotToUse: ["Managing servers that are already connected: use [MCP Servers](/docs/mcp-servers)."],
};

export default meta;
