import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-agent-home",
  title: "Agent Home",
  description: "The start page of an AI workspace on the App Shell: one tab per agent, a greeting with what needs you this week, the composer, quick asks, previous chats and suggested apps, and the chat where the agent asks which customer you meant, reads the records and hands back a PDF.",
  section: "Templates",
  category: "AI apps",
  usedFor: ["AI workspace start page", "Agent picker with a composer", "Chat that asks back before it answers", "Agent that hands back a file", "Part of the AI Workspace suite"],
  examples: [{ title: "Agent Home", controls: [], registry: ["template-agent-home"] }],
  registry: ["template-agent-home"],
  props: [
    {
      rows: [
        { name: "defaultView", type: "\"home\" | \"chat\"", default: "\"home\"", description: "The screen to open on: the home, or the chat about the brief." },
        { name: "defaultStage", type: "\"clarify\" | \"thinking\" | \"answer\" | \"file\"", default: "\"clarify\"", description: "With the chat: the step it opens on, from the agent's question to the finished PDF." },
        { name: "defaultAgent", type: "\"ada\" | \"basil\" | \"cleo\" | \"rook\"", default: "\"ada\"", description: "The agent tab selected first." },
        { name: "installed", type: "Screen[]", default: "[\"agents\"]", description: "Screens that exist in your app. The other sidebar rows are dimmed and marked not installed; sources that point to them are plain text." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
        { name: "scriptRun", type: "(question, links) => ChatScript", description: "Exported. Works out the run from the shared dataset: the clarify question, the steps, the answer with sources and the file. Replace it with your agent." },
        { name: "Data", type: "ai-workspace-data", description: "Larchmere Supply Co., a made-up company: people, four agents, customers, contracts, leads, invoices and workspaces, dated to November 21, 2026. Every suite template reads it, so installed screens agree." },
      ],
    },
  ],
  handles: [
    "Lays out the agents screen on the App Shell with every module in the sidebar; only installed screens are links, the rest are dimmed and marked.",
    "Shows one tab per agent with its mark, a greeting that counts renewals and late invoices from the shared data, and the composer with an agent picker, a model and a mic.",
    "Lists quick asks, previous chats with their agents and suggested apps on cards that reflow from one to four columns.",
    "Opens the chat on a question: when two customers match, the agent asks which one with Clarify Choice, then reads the records in Thinking State.",
    "Answers with sources in an AI Answer and hands back the brief it wrote as a File Result that turns ready a moment later.",
    "Puts Quick chat in the topbar: a sheet named after the agent, with the screen's context as its description.",
  ],
  states: [
    { state: "First render", moves: "Home or the chat at the step you asked for; nothing moves", timing: "none" },
    { state: "Pick a customer", moves: "The steps arrive one by one, then the answer streams and the file starts", timing: "650ms per step" },
    { state: "File generating", moves: "A thin bar runs along the card until it is ready", timing: "~2s" },
    { state: "Reduced motion", moves: "The answer shows at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "clarify-choice", title: "Clarify Choice", note: "The agent's question when two customers match." },
    { slug: "thinking-state", title: "Thinking State", note: "The steps the agent takes." },
    { slug: "file-result", title: "File Result", note: "The PDF the agent wrote." },
    { slug: "template-ai-workspace", title: "AI Workspace", note: "All five screens together, linked." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The sidebar is the App Shell's: a navigation landmark with groups. A module that is not installed is a disabled row, so it is announced but cannot be followed.",
        "Quick chat opens a dialog sheet named after the agent, with the screen's context as its description; focus moves into it and returns on close. The agents are a tab list. In the chat, Clarify Choice is a radio group with number keys, Thinking State announces its steps, and File Result is a group named by the file.",
      ],
    },
  ],
  whenToUse: ["The first screen of an AI workspace: pick an agent, ask, and pick up previous chats.", "A chat where the agent asks back, shows its steps, answers with sources and hands back a file."],
  whenNotToUse: ["A chat app with threads and projects: use the chat blocks or [LLM Playground](/docs/template-llm-playground)."],
};

export default meta;
