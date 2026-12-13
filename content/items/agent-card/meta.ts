import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-card",
  title: "Agent Card",
  description: "A remote agent you can connect to, read from its agent card: name, provider and version, its skills with tags and an example prompt, capabilities, auth and modes, the endpoint to copy, and Connect with connecting, connected and failed states.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show an agent another agent can delegate to", "Browse a directory of agents", "Connect to a remote agent", "Check what an agent can do before using it"],
  examples: [
    { title: "Agent Card", controls: ["Connect", "Succeeds Fails"], registry: ["agent-card"] },
    { title: "A directory of agents", controls: [], registry: ["agent-card"] },
  ],
  registry: ["agent-card"],
  props: [
    {
      rows: [
        { name: "agent", type: "AgentCardData", description: "{ name, description?, provider?, version?, url?, model?, skills?, capabilities?, auth?, inputModes?, outputModes? }, the fields of an agent-to-agent agent card." },
        { name: "skills", type: "{ id?, name, description?, tags?, examples? }[]", description: "Each skill as a tile with its tags and its first example prompt. Past skillsShown they fold behind Show all." },
        { name: "capabilities", type: "{ streaming?, pushNotifications?, stateHistory? }", description: "Listed with a check or a dash and read out as supported or not supported. Leave one out to hide it." },
        { name: "status", type: "\"disconnected\" | \"connecting\" | \"connected\" | \"error\"", default: "\"disconnected\"", description: "A dot and a word under the name, and the footer button: Connect, Connecting… (spinner), Disconnect, Retry." },
        { name: "error", type: "string", description: "Why connecting failed, shown above Retry as an alert." },
        { name: "onConnect / onDisconnect", type: "() => void", description: "Leave both out for a read-only card." },
        { name: "icon", type: "ReactNode", default: "monogram", description: "Avatar content instead of the two-letter monogram." },
        { name: "skillsShown", type: "number", default: "3", description: "Skills shown before Show all N skills." },
      ],
    },
  ],
  handles: [
    "Shows the agent's name with its version, provider and connection status in words next to a dot.",
    "Lists skills as tiles with tags and a quoted example prompt, and folds extra skills behind Show all.",
    "Lays capabilities, auth, model and input and output modes out as a definition list in one or two columns.",
    "Copies the endpoint and announces it.",
    "Runs the connect flow: Connect, a spinner while connecting, Disconnect once connected, and the error with Retry when it fails, each announced politely.",
  ],
  states: [
    { state: "Connecting", moves: "Status dot pulses, button spins", timing: "loops; still with reduced motion" },
    { state: "Connected / failed", moves: "Status word and colour change, announced", timing: "instant" },
  ],
  worksWith: [
    { slug: "agent-handoff", title: "Agent Handoff", note: "Pass a task to the agent once connected." },
    { slug: "mcp-servers", title: "MCP Servers", note: "Tools rather than agents." },
  ],
  notes: [],
  whenToUse: ["An agent the reader or another agent can connect to, where its skills and requirements decide whether to use it.", "A grid of available agents."],
  whenNotToUse: ["An agent that is running a task: use [Agent Monitor](/docs/agent-monitor).", "Tool servers: use [MCP Servers](/docs/mcp-servers)."],
};

export default meta;
