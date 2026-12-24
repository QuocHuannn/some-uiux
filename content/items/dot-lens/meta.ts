import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dot-lens",
  title: "Dot Lens",
  description:
    "A dot grid that swells away from the pointer like a magnifier held over it. Every dot rides its own soft spring, so a quick sweep leaves a wobble that settles back into line, and a click or tap rolls a ring out through the field. Dots inside the lens or under a ring grow and take the accent colour.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["A hero or sign-in backdrop that answers the visitor's pointer", "An empty state or waiting screen people can play with", "A section divider on a playful landing page"],
  examples: [
    {
      title: "Dot Lens",
      controls: ["Density", "Low Medium High", "Speed", "1× 2× Still", "Mask", "Radial Top Bottom Edges None", "Focus", "Center Band None", "Lens", "100px 140px 200px", "Tint", "Rings", "Pause"],
      registry: ["dot-lens"],
    },
  ],
  registry: ["dot-lens"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the field. The root is relative and isolated; size it with className. Links and buttons inside stay clickable and the field still follows the pointer over them." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "How many dots. A number is a multiplier from 0.25 to 3." },
        { name: "speed", type: "number", default: "1", description: "Spring speed multiplier, up to 4. 0 holds the grid still." },
        { name: "color", type: "string", default: "\"foreground\"", description: "Resting dot colour: a theme token (\"muted-foreground\", \"chart-1\"…), a CSS variable (\"--brand\") or any CSS colour. Drawn faint, and it follows light and dark." },
        { name: "activeColor", type: "string", default: "\"var(--su-brand, var(--chart-1))\"", description: "Colour of the dots inside the lens and under a ring. Same forms as color." },
        { name: "mask", type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"", default: "\"radial\"", description: "Where the field stays visible; it fades out elsewhere." },
        { name: "focus", type: "\"center\" | \"band\" | \"none\"", default: "\"none\"", description: "A quiet zone behind your content so body copy keeps AA contrast. Stacks with mask. The demo uses \"center\"." },
        { name: "intensity", type: "number", default: "1", description: "Overall strength of the dots, 0 to 1.5." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the grid where it is. It also holds offscreen and in hidden tabs." },
        { name: "cell", type: "number", default: "20", description: "Dot pitch in px before density. 24 to 32 suits a full-width hero or a slow device." },
        { name: "dot", type: "number", default: "1.3", description: "Resting dot radius in px. Lit dots grow to almost twice that." },
        { name: "radius", type: "number", default: "140", description: "Reach of the lens around the pointer, in px." },
        { name: "strength", type: "number", default: "14", description: "Furthest a dot is pushed, in px, a little inside the middle of the lens. Rings push at about four fifths of it." },
        { name: "ripple", type: "boolean", default: "true", description: "A click or tap sends a ring outward from where it landed. Key presses and scroll swipes start nothing." },
        { name: "className / style", type: "-", description: "On the root." },
      ],
    },
  ],
  handles: [
    "Pushes the dots around the pointer outward along their own direction, strongest a little inside the middle of the lens and fading to nothing at its rim, and eases the lens in and out as the pointer enters and leaves",
    "Moves every dot on its own spring toward where the lens and the rings want it, so the grid jiggles a little before it comes to rest",
    "Rolls up to five overlapping rings out from clicks and taps; each fades over about a second",
    "Draws resting dots in one path and the lit ones in six tint batches, and lets the frame loop sleep once every dot is back in place",
  ],
  states: [
    { state: "Pointer moves over the field", moves: "The lens follows a step behind, dots bulge out and tint", timing: "spring" },
    { state: "Pointer leaves", moves: "The lens fades and the dots wobble back into the grid", timing: "about 0.6s" },
    { state: "Click or tap", moves: "A ring rolls outward, nudging and lighting the dots it passes", timing: "520px/s, 1.3s" },
    { state: "Touch", moves: "The lens shows while a finger rests; a scroll swipe hides it and the page scrolls", timing: "spring" },
    { state: "Reduced motion", moves: "The grid stays put; dots near the pointer only change colour; clicks send nothing", timing: "instant" },
  ],
  worksWith: [
    { slug: "dot-spotlight", title: "Dot Spotlight", note: "A light over the dots instead of a lens; CSS only." },
    { slug: "dot-ripple", title: "Dot Ripple", note: "Waves that keep moving by themselves." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The canvas sits in an aria-hidden layer that never takes the pointer, so it adds nothing to the reading or tab order and everything you put inside keeps its own semantics. Listeners are passive: the page always scrolls on touch.",
        "Under prefers-reduced-motion the dots stay in their grid; the pointer still lights the dots near it so the field responds without moving.",
      ],
    },
  ],
  whenToUse: ["A hero, a sign-in screen or an empty state that should feel alive without a video."],
  whenNotToUse: [
    "Behind tables, forms or long text: moving dots compete with reading.",
    "A calm light that follows the pointer: use [Dot Spotlight](/docs/dot-spotlight).",
    "More than one reactive background on a screen; one is enough.",
  ],
};

export default meta;
