import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dither-field",
  title: "Dither Field",
  description: "A soft light rendered as crisp ordered-dither dots: a glow that eases after the pointer, a rising horizon, flowing noise, aurora curtains, rolling waves or drifting clouds, in one colour or a low, mid and high ramp. Pictures and muted video redraw as dither cells. Canvas, and it only redraws while the light changes. Move the pointer over the preview to steer the glow.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Dither Field",
      controls: [
        "Shape",
        "Glow Horizon Noise Aurora Waves Clouds",
        "Matrix",
        "4×4 8×8",
        "Density",
        "Low Medium High",
        "Speed",
        "1× 2× Still",
        "Mask",
        "Radial Top Bottom Edges None",
        "Focus",
        "Center Band None",
        "Colour",
        "Pause Keep text clear",
        "![Dither Field preview]",
        "Colour",
        "One colour Violet ramp",
        "Matrix",
        "4×4 8×8",
        "Pause",
        "![Dither Field preview]",
        "Colour",
        "One colour Violet ramp",
        "Matrix",
        "4×4 8×8",
        "Pause",
        "![Dither Field preview]",
        "Colour",
        "One colour Violet ramp",
        "Matrix",
        "4×4 8×8",
        "Pause",
        "![Dither Field preview]",
        "Shape",
        "Waves Aurora Clouds Glow",
        "![Dither Field preview]",
        "Tone",
        "Luma Channel",
        "Levels",
        "3 4 6 8",
        "Cell",
        "2 px 3 px 4 px 6 px",
        "Blur",
        "0 px 1 px 2 px",
        "![Dither Field preview]",
        "Colour",
        "Clip colours Violet ramp",
        "Cell",
        "3 px 4 px 6 px",
        "Frame rate",
        "30 fps 12 fps",
        "Pause"
      ],
      registry: [
        "dither-field"
      ],
    },
    {
      title: "Dither Field 2",
      controls: [],
      registry: [
        "dither-field"
      ],
    },
    {
      title: "Dither Field 3",
      controls: [],
      registry: [
        "dither-field"
      ],
    },
    {
      title: "Dither Field 4",
      controls: [],
      registry: [
        "dither-field"
      ],
    },
    {
      title: "Dither Field 5",
      controls: [],
      registry: [
        "dither-field"
      ],
    },
    {
      title: "Dither Field 6",
      controls: [],
      registry: [
        "dither-field"
      ],
    },
    {
      title: "Dither Field 7",
      controls: [],
      registry: [
        "dither-field"
      ],
    }
  ],
  registry: [
    "dither-field"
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
          description: "How much is drawn. A number is a multiplier from 0.25 to 3.",
          default: "\"medium\""
        },
        {
          name: "speed",
          type: "number",
          description: "Motion multiplier, up to 4. 0 holds a still frame.",
          default: "1"
        },
        {
          name: "mask",
          type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"",
          description: "Where it stays visible; it fades out elsewhere.",
          default: "\"radial\""
        },
        {
          name: "focus",
          type: "\"center\" | \"band\" | \"none\"",
          description: "A quiet zone behind your content: the pattern fades out there so body copy stays at AA contrast. Stacks with mask. The demos use \"center\".",
          default: "\"none\""
        },
        {
          name: "intensity",
          type: "number",
          description: "Overall strength, 0 to 1.5.",
          default: "1"
        },
        {
          name: "paused",
          type: "boolean",
          description: "Stops the motion. It also stops offscreen, in hidden tabs and with prefers-reduced-motion (a still, composed frame).",
          default: "false"
        },
        {
          name: "className / style",
          type: "-",
          description: "On the root."
        },
        {
          name: "color",
          type: "string | [low, mid, high]",
          description: "One theme token, CSS variable or CSS colour, or a ramp of three: dim dots take low, bright dots take high. Re-resolved when the theme changes. In image and video mode a ramp maps each cell's lightness onto it.",
          default: "\"foreground\""
        },
        {
          name: "shape",
          type: "\"glow\" | \"horizon\" | \"noise\" | \"aurora\" | \"waves\" | \"clouds\"",
          description: "The light the dots render. Aurora hangs curtains from the top, waves roll diagonally and gather low, clouds cover the whole field evenly.",
          default: "\"glow\""
        },
        {
          name: "dot",
          type: "number",
          description: ""
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
