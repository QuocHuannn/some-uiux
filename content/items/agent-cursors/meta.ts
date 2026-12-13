import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-cursors",
  title: "Agent Cursors",
  description: "Agents editing a document like teammates in a shared editor: live pointers with names, what they are doing and what they spent, suggestions typed in as tracked changes, images they resize, code they fix and comments beside the page.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Agents editing a doc",
    "Review tracked changes",
    "Accept all suggestions",
    "Co-edit a table",
    "Show who is where"
  ],
  examples: [
    {
      title: "Agent Cursors",
      controls: [
        "Motion",
        "Calm Lively",
        "Run the agents",
        "Restart"
      ],
      registry: [
        "agent-cursors"
      ],
    }
  ],
  registry: [
    "agent-cursors"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "Agents with label, model, spend, state and activity. Each gets a colour from the house palette, ordered so pointers next to each other differ."
        },
        {
          name: "actors",
          type: "Actor[]",
          default: "[]",
          description: "Plain data instead of a run."
        },
        {
          name: "doc",
          type: "CursorDoc",
          description: "{ path?, blocks }. Blocks: heading (level 1 or 2), paragraph, bullet, code, image { alt, width, height, src?, caption? }."
        },
        {
          name: "table",
          type: "CursorTable",
          description: "{ columns, rows: { id, cells }[] } adds a Table tab. Cell ids are row.id + \":\" + column index."
        },
        {
          name: "suggestions",
          type: "Suggestion[]",
          default: "[]",
          description: "Text: { id, agentId, blockId, range: [start, end], insert } on the original text. Resize: { id, agentId, blockId, kind: \"resize\", width }."
        },
        {
          name: "comments",
          type: "CursorComment[]",
          default: "[]",
          description: "{ id, agentId, blockId, text, at? }, shown in the rail beside their block."
        },
        {
          name: "presence",
          type: "Record<agentId, Presence>",
          default: "{}",
          description: "{ target?, action?, away? }. target is a block, cell, suggestion or comment id. While an agent types, its pointer follows the caret."
        },
        {
          name: "onAccept / onReject",
          type: "(s) => void",
          description: "A suggestion was accepted or rejected. The view applies it with a short highlight; update your document to keep it."
        },
        {
          name: "onAcceptAll",
          type: "(accepted) => void",
          description: "Accept all, with the suggestions it took."
        },
        {
          name: "tab / defaultTab / onTabChange",
          type: "\"doc\" | \"table\"",
          default: "\"doc\"",
          description: "Controlled or uncontrolled tab."
        },
        {
          name: "typing",
          type: "boolean",
          default: "true",
          description: "Type changes in letter by letter. Off (or reduced motion) shows them whole."
        },
        {
          name: "typeSpeed",
          type: "number",
          default: "34",
          description: "ms per character."
        },
        {
          name: "motion",
          type: "\"lively\" | \"calm\"",
          default: "\"lively\"",
          description: "Lively: pointers chase the caret and wander a little while idle, tags re-place every frame. Calm: one eased trip per target, the pointer parks where its edit starts and types there, and its tag sits off the block being edited for the whole trip."
        },
        {
          name: "avoidPointer",
          type: "boolean",
          default: "false",
          description: "Calm only: the agents' pointers steer gently around your own pointer."
        },
        {
          name: "CursorTag icon / detail",
          type: "ReactNode",
          description: "The agent's mark before its name (e.g. actorIcon(actor)), and a short mono line under the status naming what it touches. detail is truncated."
        }
      ]
    }
  ],
  handles: [
    "Draws a coloured pointer for each agent with its name, current action and spend, placed on the block or cell named in presence.",
    "Types suggestions and comments in letter by letter at typeSpeed ms per character, 34 by default, or shows them whole with typing off.",
    "Marks a suggestion as a tracked change that you accept or reject by button, or with Enter and Delete or Backspace on the focused change.",
    "Accepts everything at once with Accept all and calls onAcceptAll with the suggestions it accepted.",
    "Handles image resize and code edits as suggestions too, with a stand-in picture that scales while an agent resizes the block.",
    "Adds a Table tab through the table prop so the same agents edit cells, and an agent marked away fades to grey."
  ],
  states: [
    { state: "First render", moves: "Nothing. Blocks and pointers paint as they are", timing: "none" },
    { state: "A suggestion lands", moves: "Its highlight fades from a tint to the plain colour", timing: "280ms, ease out" },
    { state: "Pointer moves", moves: "It follows its target frame by frame", timing: "none" },
    { state: "Agent goes away", moves: "Its avatar fades and loses colour", timing: "180ms, ease out" },
    { state: "Switch to Table tab", moves: "Rows fade in and settle", timing: "280ms, ease in-out" },
    { state: "Typing dots", moves: "Three dots pulse while an agent types", timing: "none" },
    { state: "Reduced motion", moves: "Suggestions appear whole, with no typing", timing: "0ms" }
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented control", note: "Installed with it. Switches between the Doc and Table tabs." },
    { slug: "button", title: "Button", note: "Installed with it. Accept all is its button." },
    { slug: "agent-plan", title: "Agent plan", note: "Pairs with it: the plan says what the agents mean to change, the cursors show the change." }
  ],
  notes: [
    {
      title: "Usage",
      paragraphs: [
        "Agents work in your document the way teammates do in a shared editor. Each has a pointer in its own colour with its name, what it is doing and what it has spent. Text changes arrive letter by letter as tracked suggestions: the old words struck through, the new ones underlined in the agent's colour, with a bar in the margin beside the block. Images get resize handles and a live size, code blocks are edited like text, and comments land in the rail beside the page with a typing indicator while they are written.",
        "Hover or focus a suggestion to accept or reject it; with the keyboard, Tab to it and press Enter to accept or Delete to reject. Accept all takes every open suggestion. Screen readers hear each suggestion as a sentence (\"Fact-checker suggests: replace 10,000 with 50,000\"); the pointers are decorative and hidden from them. Pointers move with transforms only and stop when the component is offscreen. With reduced motion, pointers sit at their targets and changes appear whole. Below 760px the comments move under their blocks."
      ]
    }
  ],
  whenToUse: [
    "Agents that edit a document, spec or table while people watch, where it matters who changed what.",
    "Keeping every agent edit as a suggestion until a person accepts it, one by one or all at once.",
    "Showing several agents at work in one place, each with its own colour, task and spend."
  ],
  whenNotToUse: [
    "A plain before and after of one file or a code change: use [Inline Diff](/docs/diff).",
    "Following when each call ran and how long it took: use [Trace Waterfall](/docs/trace-waterfall).",
    "Agents that never touch a shared document: show their progress instead: use [Agent Lanes](/docs/agent-lanes)."
  ]
};

export default meta;
