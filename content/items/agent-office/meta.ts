import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-office",
  title: "Agent Office",
  description: "An isometric office floor where AI agents work as blocky figures. Each one shows its state by what it does, says what it is doing in a bubble, and a blocked agent opens its approval when you click it.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["Landing hero", "Agent team overview", "Approvals at a glance", "Launch videos", "Status pages"],
  examples: [
    { title: "Agent Office", controls: ["Variant", "Floor Hero", "Bubbles"], registry: ["agent-office"] },
    { title: "As a hero", controls: [], registry: ["agent-office"] },
    { title: "Two rooms", controls: [], registry: ["agent-office"] },
    { title: "Six rooms, a desk for everyone", controls: [], registry: ["agent-office"] },
    { title: "Figures your way", controls: [], registry: ["agent-office"] },
    { title: "Your own approval panel", controls: [], registry: ["agent-office"] },
    { title: "On a phone", controls: [], registry: ["agent-office"] },
  ],
  registry: ["agent-office"],
  props: [
    {
      rows: [
        { name: "rooms", type: "OfficeRoom[]", default: "four demo rooms", description: "One to six rooms: id, label, optional colour and kind (office, meeting, servers, lounge). Four rooms with no kind and room for their agents give the classic floor; anything else is laid out on a grid, the first half along the front and up to three along the back wall, with the Approval desk in the aisle between. Rooms past the sixth are left out." },
        { name: "agents", type: "OfficeAgent[]", default: "five demo agents", description: "id, name, room, state (working, thinking, blocked, done, idle) and optionally tool, say, handoffTo, approval, color, hair (cap, long, tall, bun, fringe) and accessory (headset, scarf, backpack, badge). Agents fill their room's desks in order, and a grid room gets as many desks or table seats as it has agents." },
        { name: "events", type: "OfficeEvent[]", description: "What agents report: { id, agent, text, tool?, at? }. The latest event of an agent is what its bubble says." },
        { name: "onApprove", type: "(agent) => void", description: "The person approved a blocked agent's request. Set the agent's new state; the figure walks back." },
        { name: "onDecline", type: "(agent) => void", description: "The person declined it." },
        { name: "renderApproval", type: "(agent, { approve, decline, close }) => ReactNode", description: "Your own panel for a blocked agent. By default it is the Approval Prompt with the agent's approval title and detail." },
        { name: "variant", type: "\"floor\" | \"hero\"", default: "\"floor\"", description: "hero adds the headline above the floor and keeps the first waiting approval open under it." },
        { name: "headline", type: "ReactNode", default: "\"Five agents. One floor you can watch.\"", description: "The hero headline." },
        { name: "bubbles", type: "boolean | string[]", default: "true", description: "Speech bubbles over the figures. Under 640px of width they become a list under the floor. A list of agent ids shows only theirs." },
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the page's dark class. Light has a wooden floor; dark uses the kit's card and foreground tokens." },
        { name: "labels", type: "Partial<AgentOfficeLabels>", description: "review, approvalDesk, close, floor and the state words, for other languages." },
        { name: "className", type: "string", description: "On the outer element." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of rooms, agents or events is given. Pass one, and what is missing is left out. Rooms then come from the agents." },
      ],
    },
  ],
  handles: [
    "Lays out one floor from your rooms: departments, a glass meeting corner, a lounge and the Approval desk in the middle, all drawn from isometric boxes that follow the light and dark theme.",
    "Shows each agent's state by what its figure does: typing at its desk, standing at the board, waiting at the Approval desk with a hand up, or carrying a document to the agent it hands to.",
    "Puts what every agent says in a speech bubble with its state and tool, and places the bubbles so none covers a figure, another bubble or the handoff path. Under 640px the bubbles move into a list.",
    "Turns a blocked agent into a button that opens its approval: the Approval Prompt by default, or your own panel through renderApproval. The decision goes out through onApprove and onDecline.",
    "Walks a figure along the aisles, round the desks and the Approval desk when its state changes, on its own animation frames with no animation library.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves. Every figure is where its state puts it", timing: "none" },
    { state: "State changes", moves: "The figure turns to face its way, walks one rounded path at a steady pace with its arms and legs swinging, then takes its pose; its bubble rides along", timing: "120ms turn, then 140px/s with a 240ms ramp at each end" },
    { state: "New words", moves: "The bubble's text settles in place", timing: "120ms, ease out" },
    { state: "Open an approval", moves: "The panel rises in over the floor", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "Figures and bubbles jump to where they end", timing: "0ms" },
  ],
  worksWith: [
    { slug: "approval-prompt", title: "Approval Prompt", note: "Opens when you click a blocked agent." },
    { slug: "agent-inbox", title: "Agent Inbox", note: "Everything agents wait on, as a list you work through." },
    { slug: "bot-roster", title: "Bot Roster", note: "The same team as a table of agents and their jobs." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The floor is one image with a title that names every agent and its state, for example \"Ledger, blocked\".",
        "Each blocked agent is a button over its figure and bubble, named \"Review: Ledger, Refund over the limit, need a yes\", with aria-haspopup=\"dialog\" and aria-expanded.",
        "The approval opens as a dialog that takes focus; Escape or the close button shuts it and focus goes back to the agent.",
        "State is a word in every bubble and list row, never only the colour of the dot.",
        "Under reduced motion nobody walks: figures and bubbles are where they end at once.",
      ],
    },
  ],
  whenToUse: [
    "A landing hero or launch video that shows a team of agents at work, with the approval a person has to give.",
    "An overview of a small agent team where each agent's state reads at a glance and a blocked one is one click from its approval.",
  ],
  whenNotToUse: [
    "Many agents with health, history and filters: use [Agent Fleet](/docs/agent-fleet).",
    "Working through a queue of approvals: use [Agent Inbox](/docs/agent-inbox).",
  ],
};

export default meta;
