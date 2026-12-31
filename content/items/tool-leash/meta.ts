import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tool-leash",
  title: "Tool Leash",
  description:
    "The tools an AI agent may use, each hanging from it on a cord. Press a tool and its cord is cut: it drops out of the agent’s reach and stays on the shelf until you press it again or undo. Every tool is a switch, and on a narrow screen the same thing is a list.",
  section: "Blocks",
  category: "Trust & safety",
  usedFor: ["What an assistant may touch, on its settings page", "Taking a tool away while the agent works", "Showing people that they hold the cords"],
  examples: [
    { title: "Tool Leash", controls: ["In use now"], registry: ["tool-leash"] },
    { title: "Saved as you cut", controls: ["Server"], registry: ["tool-leash"] },
    { title: "As a list", controls: [], registry: ["tool-leash"] },
  ],
  registry: ["tool-leash"],
  props: [
    {
      title: "ToolLeash",
      rows: [
        { name: "agent", type: "{ name, avatar? }", default: "required", description: "Who holds the tools. Without an avatar its first letter stands there." },
        { name: "tools", type: "{ id, name, icon, note? }[]", default: "required", description: "Up to seven hang side by side, more are a list. note says what a tool allows; it is written in the list and always read with the name." },
        { name: "value / defaultValue", type: "string[] / string[]", default: "- / all of them", description: "Ids of the tools within reach." },
        { name: "onValueChange", type: "(ids, { id, on }) => void | Promise", description: "After every cut, return and undo. Return the promise of saving it: the tool shows that it waits, and goes back with a message if it fails. With value, put it back yourself." },
        { name: "using", type: "string | null", default: "null", description: "Id of the tool the agent is using now. Its cord lights up and a bead runs down it once." },
        { name: "look", type: "\"auto\" | \"list\"", default: "\"auto\"", description: "Cords from 460px of width, a list below that; or always a list." },
        { name: "labels", type: "Partial<ToolLeashLabels>", description: "Every word it says: shelf, undo, count, changed, failed, empty." },
      ],
    },
  ],
  handles: [
    "Cut one tool while another still falls; every cord moves on its own and can turn back midway.",
    "Undo takes back the last change, then the one before.",
    "Once something was cut, a tool that is added later starts out of reach until someone gives it to the agent.",
    "A cut that could not be saved is not left looking cut: the tool climbs back and the line under it says so.",
    "Nothing sways or blinks on its own. Cords move when someone pulls at them or the agent starts to use a tool.",
  ],
  states: [
    { state: "Cut", moves: "The cord parts and flies back; the tool falls, knocks on the shelf and lies tilted", timing: "about 700ms" },
    { state: "Given back", moves: "The cord is let down to the tool, then lifts it", timing: "about 800ms" },
    { state: "In use", moves: "One bead runs down the lit cord", timing: "550ms" },
    { state: "Saving", moves: "A spinner on the tool", timing: "until answered" },
    { state: "List", moves: "The branch comes loose and the icon slips", timing: "410ms" },
    { state: "Reduced motion", moves: "Tools hang or lie at once, no bead", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-badge", title: "Agent Badge", note: "Who the agent is, its scopes and its spend cap." },
    { slug: "permission-request", title: "Permission Request", note: "When the agent asks for a tool it does not have." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["Every tool is a button with the role of a switch, in the same order in both looks. What was cut or given back and how many are left is read out. When Undo has nothing left to take back, focus goes to the tool it was about."] },
  ],
  whenToUse: ["A handful of tools, and the point is that a person decides."],
  whenNotToUse: ["Many permissions or several roles: use [Permission Matrix](/docs/permission-matrix).", "Rules such as limits and approvals: use [Agent Policy](/docs/agent-policy)."],
};

export default meta;
