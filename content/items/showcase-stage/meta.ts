import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "showcase-stage",
  title: "Showcase Stage",
  description: "Any real component on a studio stage in a gentle 3D tilt, with your own comments beside the card and a hairline leader from each to a part. The camera tours comment to comment.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "The hero or a feature section of a product page",
    "Marketing stills and video frames",
    "A guided tour of one screen in docs or onboarding"
  ],
  examples: [
    {
      title: "Showcase Stage",
      controls: [
        "Still frame",
        "Replay"
      ],
      registry: [
        "showcase-stage"
      ],
    },
    {
      title: "Composer, mirrored",
      controls: [],
      registry: [
        "showcase-stage"
      ],
    },
    {
      title: "Agent card",
      controls: [],
      registry: [
        "showcase-stage"
      ],
    },
    {
      title: "CRM record header",
      controls: [],
      registry: [
        "showcase-stage"
      ],
    },
    {
      title: "Point at your own UI",
      controls: [],
      registry: [
        "showcase-stage"
      ],
    }
  ],
  registry: [
    "showcase-stage"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "The real component."
        },
        {
          name: "comments",
          type: "{ target, text, side? }[]",
          description: "In tour order. `target` is a selector inside the component, a ref, `(root) => Element` or the name of an element marked data-inspect=\"Name\"; `side` is left or right (default: nearer the part)."
        },
        {
          name: "active / defaultActive",
          type: "number",
          default: "0",
          description: "The comment in focus, controlled or not."
        },
        {
          name: "onActiveChange",
          type: "(index: number) => void",
          description: "Called when the tour or the visitor picks a comment."
        },
        {
          name: "autoplay",
          type: "boolean",
          default: "true",
          description: "The camera tours the comments while on screen, until the visitor points, taps or uses the keys. Off under reduced motion."
        },
        {
          name: "still",
          type: "boolean",
          default: "false",
          description: "A still frame for posts and video: the active comment in focus, no tour."
        },
        {
          name: "tilt",
          type: "boolean",
          default: "true",
          description: "The 3D tilt. Always off under `narrowBelow`."
        },
        {
          name: "sides",
          type: "\"auto\" | \"both\" | \"left\" | \"right\"",
          default: "\"auto\"",
          description: "Which sides of the card hold comments. Auto keeps both while the card fits at full size and moves every comment to the side most of them prefer before it would shrink the card."
        },
        {
          name: "mirror",
          type: "boolean",
          default: "false",
          description: "Tilt the other way."
        },
        {
          name: "delay",
          type: "number",
          default: "0",
          description: "Wait this long (ms) after first view before the tour starts."
        },
        {
          name: "before, after",
          type: "ReactNode",
          description: "The neighbouring items, shown faded around the card (inert, hidden from screen readers)."
        },
        {
          name: "narrowBelow",
          type: "number",
          default: "640",
          description: "Under this container width: no tilt, no neighbours, one comment at a time."
        },
        {
          name: "label",
          type: "string",
          description: "Names the figure; the comments are read out as a list."
        },
        {
          name: "controls, link",
          type: "ReactNode, { href, label }",
          description: "Under the stage: a switch on the left, a link on the right."
        },
        {
          name: "className",
          type: "string",
          description: "On the wrapper."
        }
      ]
    }
  ],
  handles: [
    "Renders the real component, live, tilted on a studio stage between whole neighbouring items.",
    "Places each comment beside the card on the side nearer its part, level with it, never over a part or another comment.",
    "Draws a hairline leader from each comment to its part's edge, straight when level and bent once otherwise.",
    "Tours the comments with the camera while on screen; pointing at a comment or a part, tapping or the arrow keys take over.",
    "Finds parts by selector, ref, function or the name of an element marked data-inspect=\"Name\".",
    "Keeps the card at full size: the stage grows to fit, and comments move to one side before the card would shrink."
  ],
  states: [
    {
      state: "First render",
      moves: "The first comment in focus, still",
      timing: "none"
    },
    {
      state: "Tour step",
      moves: "The camera glides to the next comment's part; that comment brightens and its leader draws in",
      timing: "240 to 600ms by distance, ease in and out; 120ms fade, 180ms draw"
    },
    {
      state: "The visitor points, taps or uses the keys",
      moves: "The tour stops; the picked comment comes into focus",
      timing: "280ms glide"
    },
    {
      state: "Under 640px",
      moves: "No tilt and no neighbours; one comment above or below the card, its part outlined in the accent (no leader across the card)",
      timing: "120ms fade"
    },
    {
      state: "Still",
      moves: "The active comment in focus, no tour",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "No tour; every change snaps",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "inspect",
      title: "Inspect",
      note: "The same stage with a live measure overlay."
    },
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "The component in the first example."
    },
    {
      slug: "chat-composer",
      title: "Chat Composer",
      note: "The component in the second example."
    },
    {
      slug: "record-header",
      title: "Record Header",
      note: "A plain CRM block on the stage, used as is."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The stage is a figure named by `label` and takes focus: the arrow keys step through the comments, and the one picked is read out politely with its place in the list.",
        "Every comment is in the page as text, in tour order, so a screen reader gets them all without the camera.",
        "The component inside keeps its own roles, names and keyboard; the comments and leaders never take a pointer from it.",
        "The neighbouring items are inert and hidden from screen readers. Reduced motion stops the tour and snaps every change.",
      ],
    },
  ],
  whenToUse: [
    "A hero or feature section that walks through one real screen with a few short notes.",
    "Marketing stills and video frames: a still frame with one note in focus.",
    "A guided tour of a component in docs or onboarding, one note at a time."
  ],
  whenNotToUse: [
    "Padding, gaps and sizes measured live instead of notes: use [Inspect](/docs/inspect).",
    "A step-by-step product tour inside your app: use [Onboarding Checklist](/docs/onboarding-checklist)."
  ]
};

export default meta;
