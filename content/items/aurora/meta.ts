import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "aurora",
  title: "Aurora",
  description: "Northern Lights behind your content: cinematic curtains over a starry sky and a soft ridge that lean toward the pointer, or up to three soft colour fields drifting slowly in your theme tokens or brand colours.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Aurora",
      controls: [
        "Density",
        "Low Medium High",
        "Speed",
        "1× 2× Still",
        "Mask",
        "Radial Top Bottom Edges None",
        "Focus",
        "Center Band None",
        "Colour",
        "Pause"
      ],
      registry: [
        "aurora"
      ],
    },
    {
      title: "Curtains",
      controls: [
        "Palette",
        "Arctic Violet Solar Ice",
        "Ridge",
        "Stars",
        "Pause"
      ],
      registry: [
        "aurora"
      ],
    }
  ],
  registry: [
    "aurora"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "Content drawn above the background. The root is relative and isolated; size it with className."
        },
        {
          name: "variant",
          type: "\"curtains\" | \"fields\"",
          default: "\"curtains\"",
          description: "\"curtains\": Northern Lights curtains on a canvas over a night sky (dark in both themes, so put light copy on it). \"fields\": the lightweight CSS wash of up to three colour fields that follows your theme."
        },
        {
          name: "palette",
          type: "\"arctic\" | \"violet\" | \"solar\" | \"ice\"",
          default: "\"arctic\"",
          description: "Colours of the curtains. color overrides them with your own."
        },
        {
          name: "ridge",
          type: "boolean",
          default: "true",
          description: "Curtains: a soft mountain silhouette along the bottom."
        },
        {
          name: "stars",
          type: "boolean",
          default: "true",
          description: "Curtains: a fixed starfield and a little film grain."
        },
        {
          name: "interactive",
          type: "boolean",
          default: "true",
          description: "Curtains: they lean toward the pointer on a damped spring. Off on touch and with reduced motion."
        },
        {
          name: "seed",
          type: "number",
          default: "19",
          description: "Curtains: places the stars and the curtains' phases, so a page always draws the same sky."
        },
        {
          name: "density",
          type: "\"low\" | \"medium\" | \"high\" | number",
          default: "\"medium\"",
          description: "How much of the box the colour covers."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "Motion multiplier, up to 4. 0 holds a still frame."
        },
        {
          name: "color",
          type: "string | string[]",
          default: "indigo, sky, violet",
          description: "One to three colours. Fields: one per field, a single colour fills all three. Curtains: tints the palette."
        },
        {
          name: "mask",
          type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"",
          default: "\"none\" (curtains), \"radial\" (fields)",
          description: "Where it stays visible; it fades out elsewhere."
        },
        {
          name: "focus",
          type: "\"center\" | \"band\" | \"none\"",
          default: "\"none\"",
          description: "A quiet zone behind your content: the pattern fades out there so body copy stays at AA contrast. Stacks with mask. The demos use \"center\"."
        },
        {
          name: "intensity",
          type: "number",
          default: "1",
          description: "Overall strength, 0 to 1.5."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Stops the motion. It also stops offscreen, in hidden tabs and with prefers-reduced-motion (a still, composed frame)."
        },
        {
          name: "className / style",
          type: "-",
          description: "On the root."
        },
        {
          name: "Motion",
          type: "-",
          description: "Curtains: one canvas, drawn only while on screen, with the pointer lean on a damped spring. Fields: CSS transform keyframes, 26–38 s per drift, alternating."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A dark, cinematic hero: the curtains over a night sky with light copy on top.",
    "Soft colour fields behind a hero or a pricing section, drifting slowly (variant=\"fields\").",
    "Brand moments where a little colour helps and performance matters (transform only, no blur filter)."
  ],
  whenNotToUse: [
    "Data-heavy screens: colour behind numbers competes with them.",
    "A neutral, structured backdrop: use [Perspective Grid](/docs/perspective-grid)."
  ]
};

export default meta;
