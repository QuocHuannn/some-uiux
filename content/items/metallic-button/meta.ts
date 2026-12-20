import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "metallic-button",
  title: "Metallic Button",
  description:
    "A quiet button in a polished chrome frame: the rim's greys drift slowly like metal catching the room's light, one reflection runs along it on hover or keyboard focus, and a press sinks it. The kit Button's sizes, icons and loading state; pauses offscreen; still under reduced motion.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "The one call to action on a launch, a waitlist or a premium plan, where a solid primary button feels too loud",
    "Product pages for physical or crafted goods, where a material look fits the story",
    "A single standout action in a dark hero or a showcase section",
  ],
  examples: [
    { title: "Metallic button", controls: ["Rim", "Pause the drift", "State", "Loading"], registry: ["metallic-button", "switch"] },
    { title: "Launch card", controls: [], registry: ["metallic-button", "button"] },
  ],
  registry: ["metallic-button"],
  props: [
    {
      rows: [
        { name: "size", type: "\"xs\" | \"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "The kit Button's heights and paddings (taller on touch screens)." },
        { name: "icon / iconRight", type: "ReactNode", description: "Icons before and after the label. With no children the button is square: give it an aria-label." },
        { name: "loading", type: "boolean", default: "false", description: "A spinner replaces the left icon; the button stays focusable, says aria-busy and ignores clicks." },
        { name: "paused", type: "boolean", default: "false", description: "Stops the rim's drift. The reflection on hover still plays." },
        { name: "disabled / onClick / type / …", type: "button attributes", description: "Everything a native button takes. Disabled dims it and skips the reflection and the press." },
        { name: "className", type: "string", description: "Radius, padding or width: the rim and face follow the button's radius (rounded-full makes a pill)." },
      ],
    },
  ],
  handles: [
    "The face is the page background with a soft bevel, so the label keeps full contrast in both themes; only the 1.5px rim is metal",
    "The rim is one wide band of greys moving slowly behind the face: no images, no canvas, transform only",
    "The reflection plays for keyboard focus as well as hover, and jumps back unseen when the pointer leaves, so it never plays in reverse",
    "The drift pauses when the button is offscreen or the tab is hidden",
  ],
  states: [
    { state: "Idle", moves: "Rim greys drift side to side", timing: "8s each way" },
    { state: "Hover / focus", moves: "One bright reflection runs along the rim", timing: "900ms, ease out" },
    { state: "Press", moves: "Scales to 0.97", timing: "120ms" },
    { state: "Loading", moves: "Spinner instead of the left icon", timing: "continuous" },
    { state: "Disabled", moves: "Dimmed; no reflection or press", timing: "instant" },
    { state: "Offscreen / hidden tab / paused", moves: "Drift paused in place", timing: "instant" },
    { state: "Reduced motion", moves: "Still rim, no reflection, no press scale", timing: "none" },
  ],
  worksWith: [
    { slug: "button", title: "Button", note: "Use plain buttons for the secondary actions around it." },
    { slug: "liquid-metal", title: "Liquid Metal", note: "A GPU-drawn chrome material for a logo or a mark beside it." },
    { slug: "shine-border", title: "Shine Border", note: "A travelling light around a whole card instead of one button." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is a native button with the kit's focus ring. The chrome is decorative and the label sits on the plain background colour, so contrast is the same as body text. Motion is slow and small; reduced motion removes it entirely.",
      ],
    },
    {
      title: "Use one",
      paragraphs: [
        "The effect works because it is rare. Put one metallic button on a screen, next to plain buttons, rather than turning a whole toolbar into chrome.",
      ],
    },
  ],
  whenToUse: ["One standout action on a showcase or launch surface, where a refined material look suits the product."],
  whenNotToUse: [
    "Everyday actions in forms, toolbars and dialogs: use [Button](/docs/button).",
    "Destructive actions: the chrome reads as special, not dangerous; use the destructive Button.",
  ],
};

export default meta;
