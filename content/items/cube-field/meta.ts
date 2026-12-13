import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cube-field",
  title: "Cube Field",
  description: "A field of small shaded cubes that rise under the pointer on a spring and settle back, with a slow wave when nobody is moving. Flat isometric or a perspective floor, in your theme.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Cube Field",
      controls: [
        "Mode",
        "Isometric Perspective",
        "Density",
        "Low Medium High",
        "Speed",
        "1× 2× Still",
        "Mask",
        "Radial Top Bottom Edges None",
        "Focus",
        "Center Band None",
        "Colour",
        "Pause Wave Keep text clear"
      ],
      registry: [
        "cube-field"
      ],
    }
  ],
  registry: [
    "cube-field"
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
          name: "density",
          type: "\"low\" | \"medium\" | \"high\" | number",
          default: "\"medium\"",
          description: "How much is drawn. A number is a multiplier from 0.25 to 3."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "Motion multiplier, up to 4. 0 holds a still frame."
        },
        {
          name: "color",
          type: "string",
          default: "soft blue",
          description: "The tint on raised tops: a theme token, a CSS variable or any CSS colour. The faces always come from --foreground and --background."
        },
        {
          name: "mask",
          type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"",
          default: "\"radial\"",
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
          name: "mode",
          type: "\"isometric\" | \"perspective\"",
          default: "\"isometric\"",
          description: "A flat field seen at 30°, or a floor running toward a horizon."
        },
        {
          name: "cell",
          type: "number",
          default: "52",
          description: "Grid pitch in CSS px; density nudges it."
        },
        {
          name: "height",
          type: "number",
          default: "26",
          description: "How far a cube rises at a crest, in CSS px."
        },
        {
          name: "radius",
          type: "number",
          default: "170",
          description: "Reach of the pointer in CSS px, measured on the floor."
        },
        {
          name: "wave",
          type: "boolean",
          default: "true",
          description: "A slow travelling swell, so the field is alive without a pointer. Off: it rests until the pointer moves."
        },
        {
          name: "glow",
          type: "number",
          default: "0.6",
          description: "Strength of the tint on raised tops, 0 to 1."
        },
        {
          name: "clear",
          type: "boolean | { x, y, w, h }",
          default: "true",
          description: "Keeps the content readable: no cube sits under the children's text or controls, cleared line by line. A box in fractions for a fixed area, or false. Shared with Dither Field."
        },
        {
          name: "Motion",
          type: "-",
          description: "Canvas. Each cube height is pre-rendered into a sprite atlas, so a frame is one spring step and one drawImage per cube. It animates only while the wave runs or a cube is still settling, pauses offscreen, and draws one still frame with reduced motion."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A product or launch hero that should feel tactile: cubes rise under the pointer and a slow wave keeps it alive.",
    "A perspective floor under a headline, when a flat grid feels too quiet."
  ],
  whenNotToUse: [
    "Behind long text or dense UI: moving shapes pull the eye at reading distance.",
    "A flat grid that holds still: use [Grid Pattern](/docs/grid-pattern)."
  ]
};

export default meta;
