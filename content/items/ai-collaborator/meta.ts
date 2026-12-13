import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-collaborator",
  title: "AI Collaborator",
  description: "A board where the AI works beside you as a cursor. It moves to a spot, adds notes, connectors and frames one by one, and the whole run is a single undo step. Controlled: you pass the document and the async plans, and get the new document back.",
  section: "Unlisted",
  category: "",
  usedFor: [
    "Brainstorming boards",
    "Planning and roadmaps",
    "Mind maps",
    "Workshops with an AI helper",
    "Tidying a messy board"
  ],
  examples: [
    {
      title: "AI Collaborator",
      controls: [],
      registry: [
        "ai-collaborator"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "ai-collaborator"
      ],
    },
    {
      title: "Math tutor",
      controls: [],
      registry: [
        "ai-collaborator"
      ],
    },
    {
      title: "Ask on the board",
      controls: [],
      registry: [
        "ai-collaborator"
      ],
    }
  ],
  registry: [
    "ai-collaborator"
  ],
  props: [
    {
      rows: [
        {
          name: "useAiCollaborator({ board, planners })",
          type: "hook",
          description: "Runs an action. Returns state, cursor, run, stop, keep, undo and dismiss."
        },
        {
          name: "board",
          type: "AiBoard",
          description: "What the AI edits. handleBoard(() => ref.current, () => doc) connects it to the Whiteboard handle."
        },
        {
          name: "planners",
          type: "Partial<Record<AiActionId, AiPlanner>>",
          description: "Your async calls. A planner gets the action, the prompt, the selection, the document and an abort signal, and returns steps or an async stream of steps."
        },
        {
          name: "AiStep",
          type: "{ say?, at?, ops, pace? }",
          description: "One move: what the AI says, where the cursor goes (default the first object it touches) and the edit operations to apply there."
        },
        {
          name: "choreography",
          type: "\"tools\" | \"quick\"",
          default: "quick",
          description: "An option of useAiCollaborator. quick places each object where it belongs. tools works like a person: it presses on the top left and drags a growing outline to the bottom right for a frame, shape or note (the cursor shows the tool), clicks tiny things, shows a caret while text types, holds a pulsing placeholder with a spinner badge while a formula or an image renders, and drags a connector from the source edge to the target. A drag takes 160 to 600ms, so a long board stays quick. Reduced motion is instant in both."
        },
        {
          name: "AiCursor",
          type: "{ cursor, viewport?, name?, color? }",
          default: "name AI",
          description: "Put it in the board's renderOverlay. Pass the overlay's viewport so the outline and line the AI draws in tools mode sit in the same space as the cursor. It is decorative; the run bar says the same in words."
        },
        {
          name: "AiPromptBar",
          type: "{ onRun, selectedCount, running, actions? }",
          description: "One line to ask, and Extend, Cluster, Summarise and Tidy beside it. A button that needs a selection says so."
        },
        {
          name: "AiRunBar",
          type: "{ state, onStop, onKeep, onUndo, onDismiss }",
          description: "Shows progress with Stop, then Keep or Undo. Renders nothing while idle."
        },
        {
          name: "boardToContext(doc, opts)",
          type: "string",
          description: "The board as text for a model. format outline (frames as sections, bullets with ids, connections as A -> B, relations instead of coordinates) or json (a compact graph). opts: selection, viewport (only what is in view), maxText. The same board always gives the same string, so a prompt that starts with it can be cached."
        },
        {
          name: "math object",
          type: "{ type: \"math\", x, y, w, h, src }",
          description: "A formula. src is LaTeX, drawn with KaTeX as MathML (no stylesheet needed) and shown as plain text until KaTeX has loaded or when the source does not parse."
        },
        {
          name: "AskBar",
          type: "{ doc, selection, viewport, size, onAction, onPlace?, actions?, labels?, running?, noMore? }",
          description: "The bar for a selected question. Put it in renderOverlay with its viewport and size. It sits under the question when that spot is free, else above or beside it, never on another object, and hides while a run builds. onAction(action, question) starts the run; onPlace reports its board box for askPlanners' avoid. A one-off action that already built its panels says so."
        },
        {
          name: "askPlanners(content)",
          type: "Partial<Record<\"explain\" | \"answer\" | \"hint\" | \"steps\", AiPlanner>>",
          description: "Planners for the question actions; opts.avoid returns board boxes new panels keep clear of (the bar). Each content call gets { action, question, text, shown, doc, view, signal } and returns panels { title, text, math?, link? }; Hint takes one panel per click and [] means no more."
        },
        {
          name: "question object",
          type: "{ type: \"text\", ask: true, ... }",
          description: "A text box flagged as a question. Any text or note ending in a question mark counts too; markQuestion(q) flags it. boardToContext lists it as a question."
        },
        {
          name: "actions",
          type: "AiActionId[]",
          default: "ask, extend, cluster, summarise, tidy",
          description: "On AiPromptBar. Two more can be switched on: explain (writes next to the selected object) and reveal (shows the next step of something the AI holds back)."
        }
      ]
    }
  ],
  handles: [
    "Shows the AI as a cursor on the board. It moves to each spot and adds the notes, connectors and frames one at a time, so a person can follow what it does.",
    "Takes a plan from your app as a stream of steps, and applies each one through the board's own edit operations with the author set to ai.",
    "Offers Ask, Extend, Cluster, Summarise and Tidy. Your app supplies each one as an async callback; the demo uses scripted stand-ins.",
    "Lets the person keep working while the AI works. Stop halts it at once, and what it already added stays.",
    "Records the whole run as one undo group, and marks everything the AI added with a small AI badge until the person edits it or keeps it.",
    "Ends with a bar that asks Keep or Undo. Reduced motion makes the cursor jump and each step land together."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The board and the bars paint as they are",
      timing: "none"
    },
    {
      state: "AI starts",
      moves: "The cursor appears at the first spot and says what it is doing",
      timing: "120ms, ease out"
    },
    {
      state: "AI moves to the next spot",
      moves: "The cursor crosses the board",
      timing: "180 to 600ms by distance, ease in out"
    },
    {
      state: "AI adds an object",
      moves: "The object appears with an AI badge",
      timing: "none"
    },
    {
      state: "Stop",
      moves: "The cursor stops and the run bar shows what was added",
      timing: "none"
    },
    {
      state: "Finished",
      moves: "The run bar asks Keep or Undo",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The cursor jumps and each step lands at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "agent-cursors",
      title: "Agent Cursors",
      note: "Shares the cursor and name tag."
    },
    {
      slug: "ai-whiteboard",
      title: "AI Whiteboard",
      note: "The board the AI works on, installed with it."
    }
  ],
  notes: [],
  whenToUse: [
    "A board where an AI adds notes, connectors and frames while the person watches and keeps working.",
    "Brainstorm, cluster, summarise or tidy on request, with one Undo for the whole run."
  ],
  whenNotToUse: [
    "Other people's or agents' pointers on a document, without a board: use [Agent Cursors](/docs/agent-cursors).",
    "The board alone, with no AI: use [AI Whiteboard](/docs/ai-whiteboard)."
  ]
};

export default meta;
