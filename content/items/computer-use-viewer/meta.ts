import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "computer-use-viewer",
  title: "Computer Use Viewer",
  description: "Watch an agent work a browser or a desktop: one frame per step with its pointer and clicks, an action log that moves the frame, pause, take over the screen yourself, and approval before a risky step runs.",
  section: "Blocks",
  category: "Review",
  usedFor: [],
  examples: [
    {
      title: "Computer Use Viewer",
      controls: [
        "`Approve or deny the Send step, pause, or take over and click the screen.` Reset demo"
      ],
      registry: [
        "computer-use-viewer"
      ],
    }
  ],
  registry: [
    "computer-use-viewer"
  ],
  props: [
    {
      rows: [
        {
          name: "frames",
          type: "ViewerFrame[]",
          description: "The screens: { id, alt, src? } for screenshots, or { id, alt, render } for a drawn screen laid out at frameSize and scaled to fit. alt describes the screen for screen readers."
        },
        {
          name: "actions",
          type: "ViewerAction[]",
          description: "The steps, oldest first: { id, kind, label, frame, x?, y?, text?, at, risk?, approval? }. kind is click, double_click, move, type, key, scroll or wait; frame is the screen the agent saw; x and y are fractions (0 to 1) of the frame; at is ms from the start."
        },
        {
          name: "frameSize",
          type: "{ width, height }",
          default: "960 x 600",
          description: "The size drawn frames are laid out at, and the aspect ratio of every frame. Also turns x and y into pixels in the raw call."
        },
        {
          name: "agent / target / title",
          type: "Actor / \"Browser\" | \"Desktop\" / string",
          default: "Agent / Browser / -",
          description: "Names the pointer and the approval, and labels the surface in the header."
        },
        {
          name: "index / defaultIndex / onIndexChange",
          type: "number",
          default: "newest",
          description: "The step on screen (0-based). Uncontrolled it follows the newest step while live, until someone picks an earlier one. A Live button returns to it."
        },
        {
          name: "mode / defaultMode / onModeChange",
          type: "\"watching\" | \"paused\" | \"control\"",
          default: "\"watching\"",
          description: "Pause freezes the view and the follow. Take over makes the frame clickable and hides the agent pointer; Hand back returns to watching. Your agent runtime does the pausing: these are callbacks."
        },
        {
          name: "approvals / onDecision",
          type: "Approval[] / (approval, decision) => void",
          description: "A step with risk: \"high\" and an approval id that is not decided dims the frame, parks the pointer on its target and asks with Approval prompt (Approve, Deny)."
        },
        {
          name: "onFrameClick",
          type: "({ x, y }) => void",
          description: "In control mode: where you clicked, as fractions of the frame."
        },
        {
          name: "live / showCall",
          type: "boolean",
          default: "true / true",
          description: "Follow new steps. Show the raw tool call (JSON in a Code Block) for the selected step."
        },
        {
          name: "layout",
          type: "container width",
          description: "From 48rem wide the log is a column beside the frame. Narrower, a Steps button opens it in a bottom Sheet."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Letting a person watch an agent that drives a browser or a desktop, step by step, with the pointer and clicks on screen.",
    "Pausing the agent, taking the screen over, or approving a risky step (sending, paying, deleting) before it runs."
  ],
  whenNotToUse: [
    "A terminal session or a command log with no screen: use [Agent Terminal](/docs/agent-terminal).",
    "Only the order and timing of tool calls, not a screen: use [Trace Waterfall](/docs/trace-waterfall).",
    "A plain approval with no screen behind it: use [Approval Prompt](/docs/approval-prompt)."
  ]
};

export default meta;
