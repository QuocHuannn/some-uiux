import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "resolve-entrance",
  title: "Resolve Entrance",
  description: "A single, short arrival for the main object on a page: it sharpens into focus, a thin outline traces around it, and one band of light sweeps across. The whole thing finishes in under a second, and reduced motion skips straight to the end.",
  section: "Components",
  category: "Effects",
  usedFor: ["Hero objects", "Newly issued keys", "Printed passes", "Onboarding results"],
  examples: [
    {
      title: "Resolve Entrance",
      controls: ["Outline Sheen", "Replay"],
      registry: ["resolve-entrance"],
    },
    {
      title: "On cue",
      controls: [],
      registry: ["resolve-entrance"],
    }
  ],
  registry: ["resolve-entrance"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The object. It is rendered and readable from the very first paint." },
        { name: "trigger", type: "\"mount\" | \"view\" | \"manual\"", default: "\"view\"", description: "Play once mounted, once a third of it is on screen, or when play becomes true." },
        { name: "play", type: "boolean", description: "With the manual trigger, starts the entrance when it turns true. Until then the object waits in its start state." },
        { name: "outline", type: "boolean", default: "true", description: "Traces an outline around the object, which stays once drawn." },
        { name: "outlineOffset / radius", type: "number / number", default: "10 / 20", description: "Space between object and outline, and the object's corner radius in px; the outline's radius adds the offset." },
        { name: "sheen", type: "boolean", default: "true", description: "One band of light across the object as the last beat." },
        { name: "onDone", type: "() => void", description: "Runs after the final beat, or immediately under reduced motion." },
        { name: "outlineClassName", type: "string", description: "Colour and width of the outline stroke, for example stroke-primary." }
      ]
    },
    {
      title: "Beats",
      rows: [
        { name: "Focus", type: "opacity, scale .96 → 1, 3px blur → sharp", default: "0ms", description: "420ms, ease out" },
        { name: "Outline", type: "the stroke traces around", default: "120ms", description: "420ms, ease in-out" },
        { name: "Sheen", type: "one band, left to right", default: "420ms", description: "280ms, ease in-out" },
        { name: "Reduced motion", type: "final state", default: "0ms", description: "no sheen" }
      ]
    }
  ],
  handles: [
    "Brings an object into focus from a soft blur and slight scale, so it feels like it resolves rather than pops.",
    "Traces an outline around it that stays afterwards, framing the object.",
    "Ends with a single sheen across the surface, then stays still.",
    "Plays on mount, on first view, or on cue from your own state, and only once per key.",
    "Keeps the object in the DOM and readable the whole time; only its look waits."
  ],
  states: [
    { state: "Focus", moves: "Opacity, a .96 to 1 scale and a 3px blur clearing", timing: "420ms ease out" },
    { state: "Outline", moves: "The stroke draws around the object", timing: "starts at 120ms, 420ms ease in-out" },
    { state: "Sheen", moves: "One light band crosses left to right", timing: "starts at 420ms, 280ms ease in-out" },
    { state: "Reduced motion", moves: "The final state at once, no sheen", timing: "0ms" }
  ],
  worksWith: [
    { slug: "shine-border", title: "Shine Border", note: "A lasting highlight on the option to pick, rather than an arrival." },
    { slug: "hero", title: "Hero", note: "The object a landing page opens on." }
  ],
  notes: [],
  whenToUse: [
    "The card, badge or device a landing page opens on, arriving once as the hero settles.",
    "Something that was just created, such as an issued key or a printed pass, revealed right after the step that made it."
  ],
  whenNotToUse: [
    "Rows, notifications and anything people see many times a day: use [Toast](/docs/toast).",
    "Drawing attention to the option to choose: use [Shine Border](/docs/shine-border)."
  ]
};

export default meta;
