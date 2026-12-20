import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "toggle-lever",
  title: "Toggle Lever",
  description:
    "An on/off switch built like a bat-handle toggle on a brushed plate: the bat points at the word that is on and a lamp lights beside it. Click or tap to throw it, or push the bat sideways and feel it snap over the centre detent; let go early and it springs back.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Settings that switch real equipment or long-running processes, where the change should feel deliberate",
    "Device and console screens built in a hardware style, beside dials and DIP switches",
    "Dense rows of independent on/off channels (pumps, relays, outputs) with the small size",
  ],
  examples: [
    { title: "Workshop power", controls: ["Size", "Small Medium Large"], registry: ["toggle-lever", "segmented-control"] },
    { title: "Console row, one locked", controls: [], registry: ["toggle-lever"] },
  ],
  registry: ["toggle-lever"],
  props: [
    {
      rows: [
        { name: "checked / defaultChecked", type: "boolean", default: "false", description: "On or off, controlled or uncontrolled." },
        { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Called once per throw: by a tap, a push past the detent, Space or Enter." },
        { name: "label / description", type: "ReactNode", description: "Renders a settings row: label and description on the left, the lever on the right. The label names the switch and clicking it throws the lever; the description is announced with it." },
        { name: "aria-label", type: "string", description: "Name of the switch when there is no visible label." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "sm is the bat and lamp alone for dense rows; md and lg print the legends either side." },
        { name: "offLabel / onLabel", type: "string", default: "\"Off\" / \"On\"", description: "The engraved words. Keep them short: they are printed, not read aloud (the switch reports its state itself)." },
        { name: "lamp", type: "\"green\" | \"amber\" | \"red\"", default: "\"green\"", description: "Colour of the lamp while on." },
        { name: "disabled", type: "boolean", description: "Locks the lever and dims the plate." },
        { name: "name", type: "string", description: "Submits \"on\" under this name while on, like a native checkbox; nothing while off or disabled. A form reset throws it back to `defaultChecked`." },
        { name: "id / className / style", type: "string / string / CSSProperties", description: "Id of the switch button; class and style of the outer element." },
      ],
    },
  ],
  handles: [
    "A real button with role=\"switch\" and aria-checked: Space and Enter throw it, as the WAI-ARIA switch pattern expects",
    "Pushing the bat sideways moves it at 85% of your hand; past 20% beyond the centre it snaps over and changes once, before you let go, and stays there however far you keep pushing",
    "Let go before the detent and it springs back; a push never also counts as a click",
    "Vertical swipes over the lever still scroll the page on a phone; the push only starts after a sideways move",
    "In right-to-left pages the legends swap sides and the bat and the push mirror with them",
  ],
  states: [
    { state: "Throw", moves: "Bat swings through the bushing to the other side and settles with a small overshoot; legend and lamp change", timing: "280ms spring" },
    { state: "Push", moves: "Bat follows the pointer, then snaps over at the detent", timing: "live, then 280ms" },
    { state: "Released early", moves: "Bat springs back to where it was", timing: "280ms spring" },
    { state: "Disabled", moves: "Plate dimmed, nothing moves", timing: "none" },
    { state: "Reduced motion", moves: "Bat jumps between sides; pushing still works", timing: "instant" },
  ],
  worksWith: [
    { slug: "switch", title: "Switch", note: "The everyday on/off for ordinary settings." },
    { slug: "arming-switch", title: "Arming Switch", note: "When the switch needs a guard lifted first." },
    { slug: "dip-switch", title: "DIP Switch", note: "Many bits at once that read as a number." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The state is never colour alone: the bat's direction, the darker legend and the lamp all change, and screen readers hear the switch's checked state. The focus outline sits outside the plate in the kit's ring colour. In high contrast (forced colours) modes the bat, bushing and plate edge are drawn in system colours and the lamp in Highlight.",
        "Pushing is a nicety, not a requirement: a single tap or click throws the lever, so nobody needs a drag gesture (WCAG 2.5.7).",
      ],
    },
  ],
  whenToUse: ["An on/off that switches something real and should feel deliberate, in a screen that already speaks the hardware language."],
  whenNotToUse: [
    "Ordinary preferences in a settings page: use [Switch](/docs/switch).",
    "An action that must be confirmed or guarded: use [Arming Switch](/docs/arming-switch).",
    "Choosing between more than two states: use [Segmented Control](/docs/segmented-control) or [Engine Telegraph](/docs/engine-telegraph).",
  ],
};

export default meta;
