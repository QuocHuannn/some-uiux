import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "orbit-menu",
  title: "Orbit Menu",
  description:
    "A round button whose actions swing out along an arc. Press, slide toward an action and let go to run it in one gesture, aimed by angle like a pie menu, or tap to keep the arc open and pick. A pill names what you are aimed at, offers Release to cancel off the arc, and confirms what ran.",
  section: "Components",
  category: "Actions",
  usedFor: ["Quick actions on one card, photo or note", "Touch-first canvases where press, slide and release should be one motion", "Reactions or pins on a message", "A compact action hub where a toolbar would be too loud"],
  examples: [
    { title: "Orbit Menu", controls: ["Actions", "3 · 5 · 6", "Arc", "110° · 150° · 180°"], registry: ["orbit-menu"] },
    { title: "Edge cases", controls: [], registry: ["orbit-menu"] },
  ],
  registry: ["orbit-menu"],
  props: [
    {
      rows: [
        { name: "actions", type: "OrbitAction[]", description: "{ id, label, icon, done?, tone?: \"neutral\" | \"danger\" }, three to six, in reading order along the arc. done is the confirmation (defaults to the label)." },
        { name: "onAction", type: "(id: string) => void", description: "An action ran: released on, tapped, or chosen with Enter." },
        { name: "label", type: "string", default: "\"Actions\"", description: "Names the button and the menu, and fills the pill while nothing is aimed at." },
        { name: "radius / spread / direction", type: "number", default: "96 / 150 / -90", description: "How far each action sits from the button (px), how wide the arc is (degrees), and the screen angle of its middle (0 right, -90 up). It is never flipped to fit the screen, so aim it at free space." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the button and folds the arc away." },
        { name: "announce", type: "boolean", default: "true", description: "Reads each confirmation in a polite status region; turn off when the page announces the result itself." },
        { name: "onOpenChange", type: "(open: boolean) => void", description: "The arc opened or folded away." },
        { name: "className", type: "string", description: "Class on the root, which is exactly the 56px button. The arc and the pill overflow it on purpose." },
      ],
    },
  ],
  handles: [
    "Aimed by angle outside a 34px dead zone: the hand only has to head toward an action, not land on it",
    "Releasing off the arc, or a long press without a slide, folds it away without running anything; a short tap keeps it open to pick",
    "The pill names the aimed action, shows Release to cancel off the arc, and shows the confirmation for 1.4s with a check on the button",
    "Arrow keys on the button open the arc and focus the first action (ArrowUp the last); arrows walk the arc, Home and End jump, Enter runs, Escape folds it and returns focus, Tab folds it and moves on",
    "A press outside, or focus leaving, folds the arc; closed actions are inert",
    "The pill stays inside the viewport and cuts a very long name with an ellipsis; on a sideways arc it sits past the actions so it never covers one",
  ],
  states: [
    { state: "Open", moves: "Actions swing out along the arc in reading order while the hairline orbit draws; the dots turn into a cross", timing: "pop spring, 32ms apart" },
    { state: "Aim", moves: "The aimed action grows to 122%, fills dark (red for danger) and steps 6px outward; the pill's text settles in", timing: "pop spring; 180ms" },
    { state: "Run", moves: "The arc folds back in reverse order, the cross turns into a check and the pill moves next to the button with the confirmation", timing: "120ms fold; glide" },
    { state: "Reduced motion", moves: "Actions fade in and out in place, no swing, growth or travel", timing: "120ms" },
  ],
  worksWith: [
    { slug: "speed-dial", title: "Speed Dial", note: "Alternative: a create button that fans a straight row of labelled actions, opened by click or hover." },
    { slug: "menu", title: "Menu", note: "Alternative: longer lists or actions that need text." },
    { slug: "tool-dock", title: "Tool Dock", note: "Alternative: tools that stay chosen." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The round button announces that it opens a menu and whether it is open, and points at the menu it controls (aria-haspopup, aria-expanded, aria-controls). Each action is a menuitem in a menu named after the button, with one tab stop at a time, and is named by its text label (icons are hidden). After an action runs, the button's name adds the confirmation (\"Board actions: Pinned\") and the confirmation is announced politely. The gesture is optional: every action can be tapped once the arc is open, or reached with the keyboard.",
      ],
    },
    {
      title: "Orbit Menu or Speed Dial",
      paragraphs: ["Speed Dial lists a few create actions in a straight line with labels beside them. Orbit Menu is for acting on one object with a single press, slide and release, with the labels in one pill."],
    },
  ],
  whenToUse: ["A handful of quick actions (three to six) on a single card, photo or note, when a full menu would feel slow and a row of buttons would crowd the object."],
  whenNotToUse: [
    "More than six actions, or actions that need descriptions: use a [Menu](/docs/menu).",
    "A create button with a few labelled options: use a [Speed Dial](/docs/speed-dial).",
    "A single action: use a [Button](/docs/button).",
  ],
};

export default meta;
