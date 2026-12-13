import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "holographic-sheen",
  title: "Holographic Sheen",
  description: "A foil finish for a pass, a plan card or a badge. Bands of your theme colours shift as the pointer moves across it, a soft glare follows the pointer, and a fine diffraction texture catches the light. Always on with a slow drift, or only on hover and focus.",
  section: "Components",
  category: "Effects",
  usedFor: ["Membership or early-access pass", "Milestone and achievement badges", "Highlighted plan card", "Invite or referral card"],
  examples: [
    {
      title: "Holographic Sheen",
      controls: ["Trigger", "Always Hover", "Intensity", "Subtle Default Vivid", "Colours", "Theme Pastel Cool", "Glare Texture"],
      registry: ["holographic-sheen"],
    },
    {
      title: "Milestone badges",
      controls: [],
      registry: ["holographic-sheen"],
    },
  ],
  registry: ["holographic-sheen"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The content. It sits above the foil and below the glare, so text keeps its colour." },
        { name: "trigger", type: "\"always\" | \"hover\"", default: "\"always\"", description: "always: the foil shows at rest with a slow drift and shifts with the pointer. hover: it fades in under the pointer or when a control inside gets keyboard focus, and out on leave." },
        { name: "intensity", type: "number", default: "1", description: "Strength of the foil, texture and glare, 0 to 1.5." },
        { name: "colors", type: "string[]", default: "HOLO_COLORS", description: "Foil colours: theme tokens (\"chart-1\"), CSS variables (\"--brand\") or CSS colours. A pale silver stop goes between each pair. The default uses chart-1, chart-3, chart-4 and chart-5." },
        { name: "glare", type: "boolean", default: "true", description: "A soft light under the pointer, blended over the content." },
        { name: "texture", type: "boolean", default: "true", description: "Fine diagonal diffraction lines over the foil." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the idle drift. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "disabled", type: "boolean", default: "false", description: "Stops following the pointer; the foil stays as at rest." },
        { name: "className / style", type: "-", description: "The surface: radius, border, padding and fill. Default \"rounded-2xl border bg-card p-6\". The foil is clipped to the radius." },
        { name: "foilGradient(colors)", type: "(colors: string[]) => string", description: "The foil band as a CSS gradient, for matching a progress bar or a divider to the card." },
      ],
    },
  ],
  handles: [
    "Paints a band of theme colours, each followed by a pale silver stop, behind the content and above the surface's fill.",
    "Shifts the band sideways as the pointer moves (the vertical position counts half), so the colour under the pointer changes like foil tilted in the light.",
    "Moves a soft glare with the pointer, blended over the content (soft-light in light mode, overlay in dark mode).",
    "Lights the focused control when focus moves inside with the keyboard, so the effect is not pointer-only.",
    "Drifts slowly at rest in the always mode, and holds the drift while the pointer is over it.",
    "Fades in and out on hover in the hover mode, with no drift while hidden.",
  ],
  states: [
    { state: "At rest (always)", moves: "The foil band drifts slowly left and right", timing: "14s each way, ease in-out" },
    { state: "Pointer over", moves: "The band shifts with the pointer; the glare follows it", timing: "eased per frame, settles in about 0.3s" },
    { state: "At rest (hover)", moves: "No foil, no glare", timing: "none" },
    { state: "Hover / focus (hover)", moves: "Foil and glare fade in where the pointer or the focused control is", timing: "about 0.25s fade" },
    { state: "Touch", moves: "No pointer tracking; always shows the drifting foil", timing: "as at rest" },
    { state: "Offscreen / hidden tab / paused", moves: "The drift holds", timing: "none" },
    { state: "Reduced motion", moves: "No drift; the glare is placed once where the pointer enters and does not follow", timing: "0ms" },
  ],
  worksWith: [
    { slug: "shine-border", title: "Shine Border", note: "Shine Border runs a sheen round the border only; Holographic Sheen colours the whole surface." },
    { slug: "magic-card", title: "Magic Card", note: "Magic Card lights the border under the pointer in one accent; this is a multi-colour foil for a special object." },
    { slug: "parallax-card", title: "Parallax Card", note: "Wrap the sheen in a Parallax Card to tilt the pass as the foil shifts." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The foil and glare are decoration: aria-hidden layers with pointer-events off. The content is untouched and keeps its own roles and focus order.",
        "Text sits above the foil, which is drawn at 34% to 42% strength, so body copy stays readable. Give small text a light backing (bg-background/70) when you raise the intensity.",
        "Motion is transform and opacity. The drift pauses offscreen, in hidden tabs and with `paused`; with prefers-reduced-motion it does not run. Forced-colours mode hides the foil.",
      ],
    },
  ],
  whenToUse: [
    "One special object on a page: an early-access pass, a member card, an earned badge, the plan you recommend.",
    "A reward moment where a little shine says this is worth keeping.",
  ],
  whenNotToUse: [
    "Many cards in a grid all at once: the foil stops being special. Use the hover trigger, or a [Magic Card](/docs/magic-card).",
    "Cards with dense data or long text: the shifting colour competes with reading.",
  ],
};

export default meta;
