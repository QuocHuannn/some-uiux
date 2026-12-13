import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "notch-island",
  title: "Notch Island",
  description: "A black shape at the top of the screen for an agent working in the background: a notch with curved shoulders or a floating island. It sits as two small ears, grows a little for an event and opens into a panel for a decision, as one continuous change of shape.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Agent running in the background",
    "Approval at the top of the screen",
    "Run finished",
    "Desktop and phone app shells",
    "Product video"
  ],
  examples: [
    {
      title: "Notch Island",
      controls: [
        "Shape",
        "Notch Island",
        "Scene",
        "Running Approval Done Drop Voice Budget",
        "Replay"
      ],
      registry: [
        "notch-island"
      ],
    },
    {
      title: "Three states",
      controls: [
        "Shape",
        "Notch Island",
        "State",
        "Compact Peek Expanded"
      ],
      registry: [
        "notch-island"
      ],
    }
  ],
  registry: [
    "notch-island"
  ],
  props: [
    {
      rows: [
        {
          name: "shape",
          type: "\"notch\" | \"island\"",
          default: "\"notch\"",
          description: "A notch is glued to the top edge with concave shoulders. An island floats 8px below it as a pill."
        },
        {
          name: "state",
          type: "\"compact\" | \"peek\" | \"expanded\"",
          description: "Controlled state. Compact shows the ears, peek adds one line under them, expanded opens the panel."
        },
        {
          name: "defaultState",
          type: "NotchState",
          default: "\"compact\"",
          description: "Starting state when uncontrolled."
        },
        {
          name: "onStateChange",
          type: "(state) => void",
          description: "Called when the ears are pressed (open or close) and on Escape (compact)."
        },
        {
          name: "left",
          type: "ReactNode",
          description: "The left ear: an icon first, then a short title. A compact island is a 124px pill that keeps only the icon; the title shows once it widens."
        },
        {
          name: "right",
          type: "ReactNode",
          description: "The right ear: one value, such as the elapsed time."
        },
        {
          name: "peek",
          type: "ReactNode",
          description: "The line under the ears in the peek state."
        },
        {
          name: "children",
          type: "ReactNode",
          description: "The panel in the expanded state."
        },
        {
          name: "label",
          type: "string",
          description: "Names the region and the ears button."
        },
        {
          name: "message",
          type: "string",
          description: "Announced politely when it changes."
        },
        {
          name: "cutout",
          type: "number",
          default: "120 notch, 40 island",
          description: "The camera's width between the ears. It shrinks, to 40px at least, so the ears fit a narrow screen."
        },
        {
          name: "expandedWidth",
          type: "number",
          default: "380",
          description: "The panel's width, clamped to the screen less 24px."
        },
        {
          name: "className",
          type: "string",
          description: "Placement. Default: across the top of the nearest positioned parent."
        },
        {
          name: "NotchElapsed",
          type: "startedAt, running?, endedAt?, now?",
          description: "The time since startedAt for the right ear, from live-activity's clock."
        },
        {
          name: "NotchCheck",
          type: "done",
          description: "A check that draws once when done turns true."
        }
      ]
    }
  ],
  handles: [
    "Draws a black shape glued to the top edge: a notch with curved shoulders, or a floating island pill.",
    "Shows an icon on the left ear and one value on the right, either side of the camera cutout. A compact island stays a short pill with just the icon and the value.",
    "Grows a little for an event (peek) and opens into a panel for a decision (expanded), as one continuous change of shape.",
    "Widens first, then grows taller; closing plays the same path backwards, so the shape never jumps.",
    "Fades the old content out before the new one fades in, and clips both to the shape while it moves.",
    "Collapses on Escape with focus back on the ears, and announces each state's message politely."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The shape paints at its size, open or shut",
      timing: "none"
    },
    {
      state: "Compact to peek or expanded",
      moves: "The shape widens, then grows down",
      timing: "280ms, then 280ms, both ease in and out"
    },
    {
      state: "Back to compact",
      moves: "It gets shorter, then narrower",
      timing: "280ms, then 280ms, both ease in and out"
    },
    {
      state: "Ear text changes width",
      moves: "Only the width moves; under 24px it moves together with a peek's height",
      timing: "280ms, ease in and out"
    },
    {
      state: "Old content",
      moves: "Fades out",
      timing: "120ms, ease out"
    },
    {
      state: "New content",
      moves: "Fades in as the shape settles",
      timing: "180ms, ease out"
    },
    {
      state: "Done",
      moves: "The check draws once",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Every change lands at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "live-activity",
      title: "Live Activity",
      note: "The capsule this builds on: its clock, ticks and page tone."
    },
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "Approve and Deny inside the expanded panel."
    },
    {
      slug: "agent-loader",
      title: "Agent Loader",
      note: "The small glyph on the left ear while a step runs."
    },
    {
      slug: "agent-activities",
      title: "Agent Activities",
      note: "The same agent states as capsules in a list or a corner."
    }
  ],
  notes: [],
  whenToUse: [
    "An agent working while the person uses the rest of the app: the step and the time sit in two small ears at the top.",
    "A decision that should not get lost: it opens into Approve and Deny at the top of the screen, then shrinks back."
  ],
  whenNotToUse: []
};

export default meta;
