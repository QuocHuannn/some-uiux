import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-whiteboard",
  title: "AI whiteboard",
  description: "A whiteboard that a person and an AI draw on together. Notes, shapes, text, frames, pen and connectors on a pan and zoom canvas, with one typed document and one function, applyOps, behind every change, so an AI's edits are marked, grouped and undone as one step.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "A shared board for a person and an AI",
    "Planning and brainstorming with sticky notes",
    "Flow charts and diagrams that stay connected",
    "A canvas an agent can draw on and a person can undo"
  ],
  examples: [
    {
      title: "AI whiteboard",
      controls: [],
      registry: [
        "ai-whiteboard"
      ],
    },
    {
      title: "Driven from code",
      controls: [],
      registry: [
        "ai-whiteboard"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "ai-whiteboard"
      ],
    },
    {
      title: "Your own object kinds",
      controls: [],
      registry: [
        "whiteboard-checklist"
      ],
    }
  ],
  registry: [
    "ai-whiteboard",
    "whiteboard-checklist"
  ],
  props: [
    {
      rows: [
        {
          name: "doc",
          type: "BoardDoc",
          description: "The board: { objects: BoardObject[] }. The array order is the z order, first at the back."
        },
        {
          name: "onChange",
          type: "(doc, meta) => void",
          description: "Every change, with meta { author, group, ops, inverse, touched }. Store the new doc. Ops with the same group undo as one step."
        },
        {
          name: "viewport / onViewportChange",
          type: "{ x, y, k }",
          default: "uncontrolled",
          description: "The pan and zoom, when you want to own it (for a minimap elsewhere or to follow an AI cursor)."
        },
        {
          name: "onSelectionChange",
          type: "(ids: string[]) => void",
          description: "The selected ids, whenever they change."
        },
        {
          name: "renderOverlay",
          type: "({ viewport, toScreen, size }) => ReactNode",
          description: "Drawn above the objects in the same space, never takes the pointer. For cursors, comments or highlights."
        },
        {
          name: "kinds",
          type: "BoardKind[]",
          default: "builtinKinds",
          description: "The kinds of object the board knows, with their tools. `[...builtinKinds, mathKind]` draws formulas too; add your own the same way. Objects of a type not in the list are kept and shown as a labelled box."
        },
        {
          name: "toolbar",
          type: "{ before?, after? }",
          description: "Extra content in the tool dock, before or after the kind tools."
        },
        {
          name: "onImageFile",
          type: "(file: File) => Promise<string>",
          description: "Turns a dropped image into a src (a URL or data URL). Without it, drops do nothing."
        },
        {
          name: "readOnly",
          type: "boolean",
          default: "false",
          description: "Look, pan and zoom only."
        },
        {
          name: "ref",
          type: "WhiteboardHandle",
          description: "apply(ops, { author, groupId }), undo(), redo(), undoGroup(group), fit(), exportPng(), exportSvg()."
        },
        {
          name: "Objects",
          type: "note | shape | text | pen | image | frame | connector",
          description: "Every object has id, x, y, author and ai; sized ones add w and h. A frame child has frameId and a position relative to the frame. A connector end is { id, side? } to stay stuck, or { x, y } to float."
        },
        {
          name: "Ops",
          type: "add | update | remove | move | reorder | reparent",
          description: "applyOps(doc, ops, { author, groupId }) is pure: it returns the new doc, what was applied, the exact inverse, any rejected op and the touched ids. Locked objects refuse edits."
        }
      ]
    }
  ],
  handles: [
    "Draws sticky notes in six colours, rectangles, ellipses and diamonds, text, frames, freehand pen strokes and images the host supplies, on a pan and zoom canvas.",
    "Keeps connectors stuck to their shapes: move a shape and the line re-routes. Drag from a dot on a selected shape to connect it, or use the connector tool.",
    "Selects with a click, shift click and a marquee; moves, resizes from eight handles and nudges with the arrow keys. Align, spread, bring to front, send to back, duplicate, copy and paste.",
    "Groups a frame's contents: drop a note in a frame and it belongs to it, move the frame and its notes go along.",
    "Carries every change through one function, `applyOps`, with an author on each object. Objects an AI made wear a small mark until a person edits or keeps them.",
    "Undoes in groups. A drag, a typing session or a whole AI run is one step, and `undoGroup` takes back one run even after the person edited something else."
  ],
  states: [
    {
      state: "Drag, resize, pan, zoom",
      moves: "Follow the pointer",
      timing: "none"
    },
    {
      state: "Hover a tool or a bar button",
      moves: "Colour changes",
      timing: "120ms, ease out"
    },
    {
      state: "Connect dots on a selected shape",
      moves: "Fade in on hover (always shown on touch)",
      timing: "120ms, ease out"
    },
    {
      state: "Drop target frame",
      moves: "Its ring lights while a note is over it",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Every change lands at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "node-graph-editor",
      title: "Node Graph Editor",
      note: "The other canvas block; both use the same pan and zoom maths."
    },
    {
      slug: "agent-cursors",
      title: "Agent Cursors",
      note: "Shows who is acting where; the overlay slot is built for it."
    }
  ],
  notes: [],
  whenToUse: [
    "A shared board where a person and an AI work on the same notes, shapes and diagrams.",
    "Brainstorming, planning and flow charts where an agent adds to the board and the person can undo the whole run."
  ],
  whenNotToUse: [
    "A graph of typed nodes that runs a pipeline: use [Node Graph Editor](/docs/node-graph-editor).",
    "A workflow with steps and branches: use [Workflow Builder](/docs/workflow-builder)."
  ]
};

export default meta;
