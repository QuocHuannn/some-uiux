import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "arming-switch",
  title: "Arming Switch",
  description:
    "A guarded control for an action that must never fire by accident. Raise the hinged cover, flip the lever up until it snaps past centre and the lamp warms, then keep the lamp pressed while its ring fills, and the action runs. Shut the lid and the lever drops back to off; Escape puts everything back; the outcome turns the lamp green or red.",
  section: "Components",
  category: "Actions",
  usedFor: ["Wiping a database, purging a cache or rotating a key: actions that are costly to undo", "The risky section at the bottom of a settings page", "A launch or product page showing how carefully your tool treats risky actions"],
  examples: [{ title: "Arming Switch", controls: ["Wipe", "Succeeds Fails", "Phase"], registry: ["arming-switch", "segmented-control"] }],
  registry: ["arming-switch"],
  props: [
    {
      rows: [
        { name: "title", type: "string", description: "The action, as the card's heading." },
        { name: "description", type: "string", default: "\"\"", description: "What it touches, on one line under the heading: the resource, the size, the environment." },
        { name: "holdMs", type: "number", default: "1400", description: "Hold time for the lamp, 300 to 6000 ms. Releasing early empties the ring at double speed; a new press resumes from its level." },
        { name: "onRun", type: "() => void | boolean | Promise<void | boolean>", description: "Runs when the hold completes. Nothing or true is success; false, a throw or a rejection is failure. Return a promise to keep the lamp pulsing and the controls locked until it settles." },
        { name: "closeAfterDone", type: "boolean", default: "true", description: "Lower the cover by itself a moment after success, which pushes the lever to off. The lamp stays green until the cover is raised again. Switch it off if the same action is often repeated straight after." },
        { name: "disabled", type: "boolean", default: "false", description: "Locks every control; presses say it is locked." },
        { name: "labels", type: "Partial<ArmingLabels>", default: "ARMING_LABELS", description: "Words for the lever's two positions (up, down), the lamp (hold), the status chip per phase and the next step per phase. phase and next merge key by key, so rename only what your action needs." },
        { name: "coverColor", type: "string", default: "safety amber", description: "Any CSS colour for the cover and the hazard stripes around the well." },
        { name: "haptics", type: "boolean", default: "true", description: "Brief vibrations for the lever's snap, the lid landing and the outcome, where the device can vibrate; silent until the person has touched the panel once." },
        { name: "onPhaseChange", type: "(phase: ArmingPhase) => void", description: "Called whenever the phase changes: guarded, uncovered, armed, running, done or failed." },
        { name: "label / className / style", type: "string / string / CSSProperties", description: "Accessible name of the group (default the title), and the root's class and style." },
      ],
    },
  ],
  handles: [
    "Three real buttons are laid over the drawing in the order you use them, so a mouse, a finger and the keyboard all work the very same buttons",
    "The cover swings in 3D on a hinge at the top of the well; drag its lip and it follows the finger, springs into its stops and jolts the panel when it lands",
    "The lever follows the finger until it passes centre, then snaps over; let go before centre and it springs back. With the lid down, the lever bumps it instead and the hint explains",
    "Lowering the cover while armed pushes the lever back to off, like the real thing, and Escape lowers the lid and drops the lever unless the action is running",
    "Nothing ever becomes disabled under focus: controls that cannot act are aria-disabled and their description says what to do first",
  ],
  states: [
    { state: "Raise / lower cover", moves: "Lid swings on its hinge, bounces into the stop; landing jolts the panel", timing: "spring" },
    { state: "Arm", moves: "Lever snaps past centre, lamp warms to amber", timing: "spring, 280ms light" },
    { state: "Hold", moves: "Ring fills with the clock; early release drains it", timing: "holdMs" },
    { state: "Running", moves: "Lamp pulses, chip spins, controls locked", timing: "until onRun settles" },
    { state: "Done / failed", moves: "Lamp turns green and the cover closes, or turns red and stays armed for a retry", timing: "1.3s before closing" },
    { state: "Reduced motion", moves: "Cover and lever jump; lamp fades; the hold still fills", timing: "instant" },
  ],
  worksWith: [
    { slug: "hold-button", title: "Hold Button", note: "One press-and-hold confirm, compact enough for table rows." },
    { slug: "slide-to-run", title: "Slide to Run", note: "A deliberate slide instead of a guarded ritual." },
    { slug: "padlock-toggle", title: "Padlock Toggle", note: "A two-state lock setting, not an action." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a labelled group with a heading. Tab moves through the cover (named Raise the cover or Lower the cover, with aria-expanded), the lever (role=\"switch\" named after the up position, with aria-checked) and the lamp (named by the hold label), in that order. Enter, Space and Arrow Up/Down work the cover and the lever; holding Space or Enter on the lamp fills the ring.",
        "The hint line under the panel is the description of all three buttons, so each one tells you what to do now. A polite live region reads every change as the new status followed by the hint, and refusals such as Raise the cover first are read too. Colour is never the only signal: the chip has an icon and a word, and the steps row ticks off what is done.",
      ],
    },
    {
      title: "Friction, not permission",
      paragraphs: ["The switch makes an accident unlikely; it does not decide who may run the action. Check permissions on the server inside onRun and return false when it does not go through."],
    },
  ],
  whenToUse: ["A single action you would hate to trigger by mistake, where two separate gestures are worth the time."],
  whenNotToUse: ["A quick confirmation inside a busy list or a tool row: use [Hold Button](/docs/hold-button).", "People must prove they know what they delete: ask them to type its name in a dialog.", "An ordinary setting: use [Switch](/docs/switch)."],
};

export default meta;
