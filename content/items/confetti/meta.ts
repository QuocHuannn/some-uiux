import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "confetti",
  title: "Confetti",
  description: "A burst of confetti for a moment worth marking: a finished setup, a first deploy, a goal reached. Burst over the whole page from any point or element, keep it inside a card, or use the button that bursts from itself. A small canvas engine with no dependencies, skipped entirely with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Setup complete",
    "First deploy",
    "Checklist done",
    "Plan upgraded"
  ],
  examples: [
    {
      title: "Confetti",
      controls: [
        "Shapes",
        "Paper Dots Mixed",
        "Spread",
        "Narrow Wide All round"
      ],
      registry: [
        "confetti"
      ],
    },
    {
      title: "Page bursts",
      controls: [
        "Burst",
        "Side cannons Shower Fireworks"
      ],
      registry: [
        "confetti"
      ],
    },
    {
      title: "Inside a card",
      controls: [],
      registry: [
        "confetti"
      ],
    }
  ],
  registry: [
    "confetti"
  ],
  props: [
    {
      title: "fireConfetti(options) and ConfettiOptions",
      rows: [
        {
          name: "count",
          type: "number",
          default: "80",
          description: "Number of pieces in the burst, up to 700 on one canvas."
        },
        {
          name: "angle / spread",
          type: "number / number",
          default: "90 / 60",
          description: "Launch direction in degrees (90 is up, 270 down) and how wide the burst fans out."
        },
        {
          name: "velocity",
          type: "number",
          default: "34",
          description: "Launch speed in px per tick; each piece gets 50% to 150% of it."
        },
        {
          name: "gravity / decay / drift",
          type: "number / number / number",
          default: "1 / 0.9 / 0",
          description: "Fall speed per tick (0 floats), share of speed kept per tick, and sideways drift."
        },
        {
          name: "ticks",
          type: "number",
          default: "200",
          description: "Lifetime in ticks, 60 per second. Pieces fade over the last 30%."
        },
        {
          name: "origin / from",
          type: "{ x, y } / Element",
          default: "centre",
          description: "Start point as fractions of the canvas, or the centre of an element."
        },
        {
          name: "colors / shapes / scalar",
          type: "string[] / (\"square\" | \"strip\" | \"circle\")[] / number",
          default: "CONFETTI_COLORS / [\"square\", \"strip\"] / 1",
          description: "Piece colours (CONFETTI_COLORS), shapes picked at random, and piece size."
        },
        {
          name: "returns",
          type: "Promise<void>",
          description: "Resolves when the burst has fallen, at once with reduced motion."
        }
      ]
    },
    {
      title: "<Confetti> and <ConfettiButton>",
      rows: [
        {
          name: "ref",
          type: "Ref<ConfettiHandle>",
          description: "Confetti: `fire(options)` bursts inside the canvas, `reset()` clears it."
        },
        {
          name: "options",
          type: "ConfettiOptions",
          description: "Confetti: defaults for every burst. ConfettiButton: the burst, which starts at the button's centre."
        },
        {
          name: "autoFire",
          type: "boolean",
          default: "false",
          description: "Confetti: burst once on mount."
        },
        {
          name: "className",
          type: "string",
          description: "Confetti: the canvas fills its `relative` parent; give the parent overflow hidden to keep pieces inside."
        },
        {
          name: "...ButtonProps",
          type: "ButtonProps",
          description: "ConfettiButton takes every Button prop. Call preventDefault in onClick to skip the burst."
        }
      ]
    }
  ],
  handles: [
    "Bursts confetti over the whole page with `fireConfetti`, on a fixed canvas that is added on the first burst and removed when the last piece has fallen.",
    "Starts a burst at an `origin` in fractions of the canvas or at the centre of an element passed as `from`.",
    "Shapes the burst with `count`, `angle`, `spread`, `velocity`, `gravity`, `decay`, `drift` and `ticks`, and the pieces with `colors`, `shapes` and `scalar`.",
    "Keeps a burst inside a card with `<Confetti ref>`, whose `fire()` and `reset()` work on a canvas that fills its parent and pauses while offscreen.",
    "Bursts from a button's own centre with `ConfettiButton`, which takes every Button prop.",
    "Runs the physics per 60fps tick scaled by the real frame time, caps one canvas at 700 pieces, and draws nothing with reduced motion."
  ],
  states: [
    {
      state: "Burst",
      moves: "Pieces fly out from the origin, slow down, tumble and fall",
      timing: "about 3s, physics"
    },
    {
      state: "End of life",
      moves: "Each piece fades out over the last 30% of its life",
      timing: "part of the burst"
    },
    {
      state: "Offscreen (box canvas)",
      moves: "The burst waits where it is and resumes on screen",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Nothing is drawn; fire() resolves at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: ConfettiButton is a Button that bursts from itself."
    },
    {
      slug: "checkbox",
      title: "Checkbox",
      note: "Pairs with it: burst inside the card when the last step of a checklist is ticked."
    }
  ],
  notes: [],
  whenToUse: [
    "A rare moment of real success: setup finished, the first deploy, a goal reached, an upgrade.",
    "Ending an onboarding checklist, inside its card so the rest of the page stays calm."
  ],
  whenNotToUse: [
    "Routine confirmations such as a saved form or a sent message: use a toast.",
    "Telling someone something they must not miss: the canvas is decorative and hidden from screen readers, so say it in text as well."
  ]
};

export default meta;
