import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "custom-cursor",
  title: "Custom Cursor",
  description: "Inside an area, the pointer becomes the Agent Cursors arrow with your name, a dot that grows into a label over links and cards, or a crosshair with coordinates. It follows with a light spring. On touch screens and with reduced motion the area keeps the normal cursor, and inputs always do.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Agent cursor demos",
    "Gallery hover labels",
    "Canvas tools",
    "Product showcases"
  ],
  examples: [
    {
      title: "Custom Cursor",
      controls: [
        "Variant",
        "Arrow Dot Crosshair"
      ],
      registry: [
        "custom-cursor"
      ],
    },
    {
      title: "Opting out",
      controls: [],
      registry: [
        "custom-cursor"
      ],
    }
  ],
  registry: [
    "custom-cursor"
  ],
  props: [
    {
      rows: [
        {
          name: "variant",
          type: "\"arrow\" | \"dot\" | \"crosshair\"",
          default: "\"arrow\"",
          description: "Arrow with a name pill, a dot that becomes a label, or hairlines with x/y."
        },
        {
          name: "label",
          type: "string",
          default: "\"You\"",
          description: "The arrow's pill. A target's data-cursor-label replaces it."
        },
        {
          name: "color",
          type: "string",
          default: "\"var(--primary)\"",
          description: "Arrow fill and the pill dot."
        },
        {
          name: "stiffness",
          type: "number",
          default: "0.28",
          description: "How quickly it catches up, 0 to 1. 1 follows exactly."
        },
        {
          name: "nativeOverInputs",
          type: "boolean",
          default: "true",
          description: "Inputs, selects, text areas and editable text keep the system cursor."
        },
        {
          name: "data-cursor-label",
          type: "attribute",
          description: "On any element inside: the text shown while over it."
        },
        {
          name: "data-cursor=\"native\" | \"hidden\"",
          type: "attribute",
          description: "On any element inside: the system cursor there, always."
        }
      ]
    }
  ],
  handles: [
    "Draws the pointer inside its area as an `arrow` with a name pill, a `dot` that grows into a label, or a `crosshair` with live x and y values.",
    "Follows the pointer with a light spring whose `stiffness` runs from 0 to 1, where 1 means no smoothing.",
    "Reads `data-cursor-label` on any target under the pointer and swaps the pill or dot text for it.",
    "Keeps the system cursor over inputs, text areas, selects and editable text when `nativeOverInputs` is on, and over anything marked `data-cursor` native or hidden.",
    "Runs only for a fine pointer, so touch and other coarse pointers get the area untouched.",
    "Leaves the area exactly as it was under reduced motion and hides the custom cursor when the pointer leaves."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The area keeps its native cursor",
      timing: "none"
    },
    {
      state: "Pointer enters or leaves",
      moves: "The cursor layer fades in and out",
      timing: "120ms, ease out"
    },
    {
      state: "Pointer moves",
      moves: "The cursor follows with a spring",
      timing: "none"
    },
    {
      state: "Press",
      moves: "The arrow shrinks slightly",
      timing: "120ms, ease out"
    },
    {
      state: "Over a labelled target",
      moves: "The dot or pill grows into the label",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The custom cursor is off",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "agent-cursors",
      title: "Agent cursors",
      note: "Pairs with it: the arrow variant uses the same arrow and name pill as the agent cursors."
    },
    {
      slug: "parallax-card",
      title: "Parallax card",
      note: "Pairs with it: a labelled card inside the area grows the dot into its label."
    }
  ],
  notes: [],
  whenToUse: [
    "One showcase area: a hero, a gallery or a canvas where the pointer is part of the moment.",
    "Labelling what a click does over large targets, with data-cursor-label (Read, Drag, Open).",
    "Showing your own presence in a demo of multiplayer features, next to Agent Cursors."
  ],
  whenNotToUse: [
    "A whole app or long forms: people rely on the system cursor for precise work.",
    "Other people's or agents' pointers: use [Agent Cursors](/docs/agent-cursors).",
    "Hiding what is clickable: links and buttons still need their own hover styles."
  ]
};

export default meta;
