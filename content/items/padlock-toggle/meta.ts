import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "padlock-toggle",
  title: "Padlock Toggle",
  description:
    "An on/off setting drawn as a padlock, for the one lock-or-unlock decision on a screen. Click or tap it, use Space or Enter, or drag the raised shackle downward: the shackle turns back over its hole, drops in, the body takes the knock and the keyhole lights, while the state word rolls over. Unlocking springs the shackle up against its stop and turns it aside. Underneath it is a real switch that works in forms.",
  section: "Components",
  category: "Forms",
  usedFor: ["Freezing a sheet, a budget or a release so nobody edits it", "Turning on encryption or a private mode for a vault, a note or a channel", "A settings header where one lock decides everything below it"],
  examples: [{ title: "Padlock Toggle", controls: ["Signed in as", "Owner Viewer"], registry: ["padlock-toggle", "segmented-control"] }],
  registry: ["padlock-toggle"],
  props: [
    {
      rows: [
        { name: "checked / defaultChecked", type: "boolean", default: "false", description: "Locked or not, controlled or uncontrolled. When a controlled parent does not follow a request, the shackle goes back to where it was." },
        { name: "onCheckedChange", type: "(locked: boolean) => void", description: "Called for every tap, key press, push or pull that asks to change it." },
        { name: "onLatch", type: "(locked: boolean) => void", description: "The physical moment: the shackle hits the bottom of the body (true) or its stop on the way up (false). Play a click here so it lands with the drawing." },
        { name: "lockedText / unlockedText", type: "string", default: "\"Locked\" / \"Unlocked\"", description: "The state word under the padlock. Both share one cell, so the caption keeps its size." },
        { name: "lockedHint / unlockedHint", type: "string", default: "\"\"", description: "A line under the word saying what the state means; only the current one is exposed and it describes the switch." },
        { name: "label", type: "string", default: "lockedText", description: "Accessible name of the switch, read with on or off." },
        { name: "size", type: "number", default: "104", description: "Width of the drawing in px; it shrinks with a narrow container." },
        { name: "name / value", type: "string", default: "value \"on\"", description: "Submit value under name with a form while locked." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims it and ignores every input." },
        { name: "glow", type: "string", default: "emerald", description: "Any CSS colour for the lit keyhole and the ring it sends out." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root." },
      ],
    },
  ],
  handles: [
    "Three springs (the shackle's lift, its turn about the long leg and a dip of the body) run in one frame loop only while something moves, writing SVG transforms directly",
    "Locking is ordered by the physics: the shackle turns back first and only falls once it is over the hole; the landing dips the body, lights the keyhole and sends a ring out",
    "Unlocking springs the shackle up into its stop, where it bounces, and turns it aside a beat later",
    "Drag the raised shackle downward: it tracks the pointer, sits on the body until it is over the hole, then catches when low enough. Drag a closed one up and it stretches slightly, then releases",
    "The keyhole light waits for the landing, not the request, so the light always agrees with the metal",
  ],
  states: [
    { state: "Lock", moves: "Shackle turns over the hole, drops in; body dips, keyhole lights, ring goes out, word rolls down", timing: "springs, about 0.5s" },
    { state: "Unlock", moves: "Shackle springs up to its stop, bounces, turns aside; light fades", timing: "springs, about 0.5s" },
    { state: "Push / pull", moves: "Shackle follows the finger, catches or pops past a point", timing: "1:1, then springs" },
    { state: "Refused", moves: "The shackle goes back where the parent says", timing: "springs" },
    { state: "Reduced motion", moves: "Shackle and light change at once, the word crossfades", timing: "instant" },
  ],
  worksWith: [
    { slug: "switch", title: "Switch", note: "For lists of ordinary settings." },
    { slug: "arming-switch", title: "Arming Switch", note: "For a dangerous action that needs a guarded confirmation, not a setting." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Under the drawing sits a native button acting as a switch (role=\"switch\" with aria-checked). Its name comes from label (the locked word by default), so it reads such as \"Read-only, switch, on\". The line under the word describes it through aria-describedby. Space and Enter toggle it like any switch; dragging is an extra and never the only way.",
        "Screen readers skip the drawing. The glow is never the only cue, because the word and the line below change too.",
      ],
    },
  ],
  whenToUse: ["One prominent two-state decision about access or protection: read-only, private, encrypted."],
  whenNotToUse: ["Ordinary options in a settings list: use [Switch](/docs/switch).", "Three or more access levels (only me, my team, everyone): use [Segmented Control](/docs/segmented-control)."],
};

export default meta;
