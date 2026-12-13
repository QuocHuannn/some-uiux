import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-morning-brief",
  title: "Morning brief flow",
  description: "Open the brief after a night of agent work, see the team and its spend, make the calls only you can make, check the gaps it is closing, and get on with the day. Steps: Brief, Decide, Gap ladder, Done.",
  section: "Flows",
  category: "Agent flows",
  usedFor: ["A daily digest of agent work", "Decide what only a person can", "Show what an agent team spent", "Track what the team cannot do yet", "Switch a team's autonomy"],
  examples: [
    { title: "Brief", controls: ["Restart"], registry: ["flow-morning-brief"] },
    { title: "Decide", controls: ["Restart"], registry: ["flow-morning-brief"] },
    { title: "Gap ladder", controls: ["Restart"], registry: ["flow-morning-brief"] },
    { title: "Done", controls: ["Restart"], registry: ["flow-morning-brief"] },
  ],
  registry: ["flow-morning-brief", "bot-roster", "decision-stack", "capability-ladder"],
  props: [
    {
      title: "MorningBriefFlow",
      rows: [
        { name: "bots", type: "TeamBot[]", description: "The team: what each bot did and spent, and the bots on trial with their limits." },
        { name: "autonomy / defaultAutonomy / onAutonomyChange", type: "boolean / (on) => void", default: "true", description: "The autonomy switch, on the roster and the strip over the decisions. Leave `autonomy` out and the flow keeps its own." },
        { name: "autonomyNote", type: "ReactNode", default: "the limits line", description: "The line under \"Autonomy on\"." },
        { name: "period", type: "string", default: "\"overnight\"", description: "Appended to the spend in the tally and the roster." },
        { name: "formatMoney", type: "(n) => string", default: "US dollars", description: "How spend is written." },
        { name: "onBotClick", type: "(bot) => void", description: "Makes each bot a button: open its page." },
        { name: "date", type: "ReactNode", description: "A small line over the headline: \"Wednesday, 7:40\"." },
        { name: "headline", type: "ReactNode", default: "\"Morning. N calls for you.\"", description: "The brief's headline. The last step says All caught up." },
        { name: "decisions", type: "Decision[]", description: "The calls waiting on the person, first on top. Remove each one as it is decided (`applyDecision`)." },
        { name: "total", type: "number", default: "the first length", description: "How many decisions the morning started with, so the tally reads 2 of 4 while the queue shrinks." },
        { name: "onDecide", type: "(decision, choice) => void | string | Promise", description: "A yes, no or later on the top card. Answering the last one moves the flow to the gaps." },
        { name: "gaps", type: "Gap[]", description: "What the team cannot do yet, each on the reuse, install, build, hire ladder." },
        { name: "gapNote", type: "(gap) => ReactNode", description: "A line under an open gap's rungs, e.g. why a rung was skipped." },
        { name: "defaultOpenGaps", type: "string[]", default: "the first gap", description: "The gaps open when the ladder shows." },
        { name: "stage / defaultStage / onStageChange", type: "\"brief\" | \"decide\" | \"gaps\" | \"done\"", default: "\"brief\"", description: "Controlled or uncontrolled stage. Leave `stage` out and the flow keeps its own." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Brief", moves: "The headline and one tally line (decided, gaps closed, spend), then the roster: each bot with what it did and spent, the bots on trial and the autonomy switch. Review N decisions moves on.", timing: "until the person opens the decisions" },
    { state: "Decide", moves: "The autonomy strip and the Decision Stack, one card at a time with its proof; Y, N or S answer while the stack has focus. The last answer moves to the gaps; Gaps first skips ahead.", timing: "until the queue is empty" },
    { state: "Gap ladder", moves: "Each gap on the four rungs with its state, the first one open with its steps. N still waiting goes back to the decisions; Done finishes.", timing: "until Done" },
    { state: "Done", moves: "All caught up: the tally, what still needs you, and the roster with the autonomy switch. Back to the brief starts over.", timing: "stays" },
  ],
  worksWith: [
    { slug: "bot-roster", title: "Bot Roster", note: "The team, its spend and the autonomy switch: the brief and the last step, and the strip over the decisions." },
    { slug: "decision-stack", title: "Decision Stack", note: "The calls only you can make, with the proof and Y, N, S." },
    { slug: "capability-ladder", title: "Capability Ladder", note: "The gaps on reuse, install, build, hire." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-morning-brief.json`. The flow file is yours to edit; it only moves between the blocks and writes the tally.",
        "Send each answer to the agent that asked from `onDecide`, then remove the decision from `decisions` with `applyDecision` (later moves it to the back). Connect `onAutonomyChange` to the team's policy, and feed `bots` and `gaps` from the night's run.",
      ],
    },
  ],
  whenToUse: ["A team of agents works while the person is away and a few calls must wait for them.", "You want spend, trials and open gaps in one short read before the day starts."],
  whenNotToUse: [
    "One agent run needs one answer now: use the [Approve a tool call flow](/docs/flow-approve-a-tool-call).",
    "The person watches agents live all day: use [Agent Fleet](/docs/agent-fleet).",
  ],
};

export default meta;

export const flow: FlowSpec = {
  order: 7,
  domain: "agents",
  blocks: ["bot-roster", "decision-stack", "capability-ladder"],
  states: ["empty", "approval", "ready", "done"],
  phone: true,
  steps: [
    {
      id: "brief",
      label: "Brief",
      hint: "The team overnight",
      caption: "The headline and one tally line, then each agent with what it did and spent, the agents on trial and the autonomy switch.",
      state: "ready",
      data: ["bots", "autonomy?", "period?"],
      callbacks: ["onAutonomyChange(on)", "onBotClick(bot)"],
    },
    {
      id: "decide",
      label: "Decide",
      hint: "Y, N or S",
      caption: "One call at a time with its proof, under the autonomy strip. Y keeps, N declines, S puts it last; the last answer opens the gaps.",
      state: "approval",
      data: ["decisions", "total?"],
      callbacks: ["onDecide(decision, choice)"],
    },
    {
      id: "gap-ladder",
      label: "Gap ladder",
      hint: "Reuse, install, build, hire",
      caption: "Each gap on the same four rungs, the first open with what the team tried. One call still waits; Done finishes the brief.",
      state: "ready",
      data: ["gaps", "gapNote?"],
      callbacks: [],
    },
    {
      id: "done",
      label: "Done",
      hint: "All caught up",
      caption: "Every call is made: the tally, the gaps that still need you, and the team with its autonomy switch.",
      state: "done",
      data: ["bots"],
      callbacks: ["onAutonomyChange(on)"],
    },
  ],
};
