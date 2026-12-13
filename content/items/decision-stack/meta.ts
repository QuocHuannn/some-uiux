import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "decision-stack",
  title: "Decision Stack",
  description: "The calls only a person can make for an agent team, one card at a time: who asks and why, the proof, and answers in the agent's own words. Y, N and S decide while the stack has focus, and the next card rises into place.",
  section: "Blocks",
  category: "Review",
  usedFor: [
    "Morning brief for an agent team",
    "Approvals an agent cannot make alone",
    "Keeping or retiring a new agent",
    "Install and spend requests",
    "Posts that need a human yes"
  ],
  examples: [
    {
      title: "Decision Stack",
      controls: [
        "Hide Later",
        "Reset the queue"
      ],
      registry: [
        "decision-stack"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "decision-stack"
      ],
    }
    ,{ title: "Options with consequences", controls: ["Agent replies", "Reset the queue"], registry: ["decision-stack"] }
    ,{ title: "People, links and a save in flight", controls: ["Fail the save", "Reset the queue"], registry: ["decision-stack"] }
  ],
  registry: [
    "decision-stack"
  ],
  props: [
    {
      rows: [
        {
          name: "decisions",
          type: "Decision[]",
          description: "The queue, first on top. A decision has id, agent (name, hue), title, yes and no, and optionally tag, from (agent and note), message, proof and later."
        },
        {
          name: "agent.kind",
          type: "\"agent\" | \"human\"",
          default: "\"agent\"",
          description: "Who asks (also on from.agent). An agent is drawn as its bot face; a person as an avatar, with agent.src for a photo and agent.initials (default from the name)."
        },
        {
          name: "decision.href",
          type: "string",
          description: "Makes the title a link, same type, with a focus ring."
        },
        {
          name: "decision.options",
          type: "DecisionOption[]",
          description: "Two to four answers drawn as branches: id, label, effects (a line, or { text, note } for a flagged one) and recommended (true, or the agent's reason). Fewer than two and the card keeps yes and no; yes and no are not used when options are set."
        },
        {
          name: "decision.other",
          type: "boolean | { label, placeholder }",
          default: "false",
          description: "A last branch for a typed instruction. onDecide gets { other: text }."
        },
        {
          name: "decision.risk",
          type: "\"high\" | \"medium\"",
          description: "A risk tag in the card's header."
        },
        {
          name: "decision.pending",
          type: "boolean",
          default: "false",
          description: "Busy while your save is on its way: the card stays on top, its answers are aria-disabled and their keys do nothing, the pressed answer spins and screen readers hear Approving…, Denying… or Moving it to later…. Clear it if the save fails."
        },
        {
          name: "onDecide",
          type: "(decision, choice) => void",
          description: "A click or a key on the top card. choice is yes, no or later, or { option: id } or { other: text } on a decision with options. Update decisions: applyDecision(queue, id, choice) removes it on every answer but later, which moves it to the back. On a decision with options, return the agent's short reply (or a promise of it) to hold the card with the reply under the picked branch until Next or Enter."
        },
        {
          name: "total",
          type: "number",
          default: "decisions.length",
          description: "How many decisions the session started with, so the counter reads 2 of 4 while the queue shrinks."
        },
        {
          name: "title",
          type: "ReactNode | false",
          default: "\"Waiting on you\"",
          description: "The heading over the stack. false hides the header row with the key legend."
        },
        {
          name: "legend",
          type: "boolean",
          default: "true",
          description: "The Y, N, S legend in the header (from 28rem wide; narrower it says how many are left)."
        },
        {
          name: "noLater",
          type: "boolean",
          default: "false",
          description: "Hides Later and the S key, for decisions that cannot wait."
        },
        {
          name: "empty",
          type: "ReactNode",
          default: "a dashed line",
          description: "Shown when the queue is empty."
        },
        {
          name: "label",
          type: "string",
          default: "\"Decisions\"",
          description: "The stack's accessible name."
        },
        {
          name: "DecisionFigure",
          type: "component",
          description: "For a proof: label, value, aside (a second number) and note (a dot and a line)."
        },
        {
          name: "DecisionChecklist",
          type: "component",
          description: "For a proof: lines that are allowed (check) or not (dash), with an optional heading."
        }
      ]
    }
  ],
  handles: [
    "Shows one decision at a time with the rest peeking underneath, and a counter that stays true while the queue shrinks (2 of 4).",
    "Says who asks, which agent made it or asks for it, why, and the proof: a figure, a chart, the permissions a tool wants, or the draft itself.",
    "Answers in the agent's own words (Keep me, Retire me, Allow install) plus Later, which moves the card to the back of the queue.",
    "Takes Y, N and S only while the stack has focus, ignores modifiers and typing in a field, and keeps focus on the stack after each decision.",
    "Announces the new top card to screen readers and says when nothing is left.",
    "Leaves the queue to you: onDecide reports the decision and the choice, and applyDecision gives the next queue."
  ],
  states: [
    {
      state: "First render",
      moves: "The top card is there as it is",
      timing: "none"
    },
    {
      state: "Decide",
      moves: "The old card fades out while the next one rises into place",
      timing: "120ms out, 180ms in, ease out"
    },
    {
      state: "Later",
      moves: "Same crossfade; the card goes to the back",
      timing: "120ms out, 180ms in"
    },
    {
      state: "Last decision",
      moves: "A dashed line says nothing waits on you",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The next card is there at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "capability-ladder",
      title: "Capability Ladder",
      note: "The gaps behind the install and post requests."
    },
    {
      slug: "bot-roster",
      title: "Bot Roster",
      note: "The team the decisions come from; its faces are the same."
    },
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "For a run's tool calls waiting on Approve or Deny, listed together."
    },
    {
      slug: "swipe-deck",
      title: "Swipe Deck",
      note: "For judging a stack of outputs by throwing cards; this stack is for calls with their own answers."
    },
    {
      slug: "template-agent-team-brief",
      title: "Agent Team Brief",
      note: "The whole morning page built around it."
    }
  ],
  notes: [],
  whenToUse: [
    "The calls an agent team cannot make alone, one at a time with the proof: keep a new agent, allow an install, raise a cap, post a draft.",
    "A keyboard-first queue where a person answers Y, N or S and the next card comes up."
  ],
  whenNotToUse: [
    "A run's tool calls waiting on Approve or Deny: use [Approval Prompt](/docs/approval-prompt).",
    "Everything agents wait on, in bulk, with filters: use [Agent Inbox](/docs/agent-inbox).",
    "Judging outputs by throwing cards left or right: use [Swipe Deck](/docs/swipe-deck)."
  ]
};

export default meta;
