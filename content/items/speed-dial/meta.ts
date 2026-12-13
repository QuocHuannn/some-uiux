import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "speed-dial",
  title: "Speed Dial",
  description: "A floating action button that fans out a few related actions: up, down, left or right, with labels beside them or as tooltips.",
  section: "Components",
  category: "Actions",
  usedFor: ["Create menus on a phone screen: new chat, upload, voice", "Quick actions on a canvas or a map", "The add button of a board or a list", "Shortcuts in a media or document viewer"],
  examples: [{ title: "Speed Dial", controls: ["Opens", "Up · Down · Left · Right", "Labels", "Beside · Tooltip", "Open on", "Click · Hover"], registry: ["speed-dial"] }],
  registry: ["speed-dial"],
  props: [
    {
      rows: [
        { name: "actions", type: "SpeedDialAction[]", description: "{ id, label, icon, onSelect?, disabled?, tone?: \"danger\" }, nearest the trigger first. Three to six read best." },
        { name: "side", type: "\"top\" | \"bottom\" | \"left\" | \"right\"", default: "\"top\"", description: "Which way the actions fan out." },
        { name: "labels", type: "\"visible\" | \"tooltip\"", default: "\"visible\"", description: "Label chips beside the actions (top and bottom), or tooltips. Left and right dials always use tooltips." },
        { name: "labelSide", type: "\"start\" | \"end\"", default: "\"start\"", description: "Which side of the actions the visible labels sit on; put them toward the middle of the screen." },
        { name: "activation", type: "\"click\" | \"hover\"", default: "\"click\"", description: "\"hover\" also opens it while a mouse rests on it; touch and keyboard use the trigger." },
        { name: "label", type: "string", default: "\"Quick actions\"", description: "Names the trigger and the menu." },
        { name: "icon", type: "ReactNode", description: "Trigger icon. The default plus turns into a cross when open; your own icon stays still." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "A 48px trigger with 40px actions, or 40px with 32px." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean", default: "false", description: "Controlled or uncontrolled." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the trigger and keeps it closed." }
      ]
    }
  ],
  handles: [
    "Keeps the actions in the page so they can animate, inert and invisible while closed.",
    "Opens from the keyboard (Enter, Space, or the arrow toward `side`) with focus on the nearest action; a pointer click leaves focus on the trigger.",
    "Walks the actions with the arrows along its axis (wrapping, RTL aware), Home and End; skips disabled ones.",
    "Escape closes it and returns focus to the trigger; Tab closes it and moves on from the trigger; a press or focus outside closes it.",
    "Closes after an action runs and gives focus back to the trigger when it had it.",
    "In hover mode opens after 120ms of rest and closes 280ms after the mouse leaves, unless a keyboard user is inside."
  ],
  states: [
    { state: "First render", moves: "The trigger only", timing: "none" },
    { state: "Open", moves: "The actions pop out from the trigger one after another, 8px and from 75% scale; the plus turns 45° into a cross", timing: "180ms each, 30ms apart, ease out" },
    { state: "Close", moves: "The actions fold back, farthest first", timing: "180ms each, 20ms apart" },
    { state: "Reduced motion", moves: "The actions fade in and out together, no travel or turn", timing: "180ms" }
  ],
  worksWith: [
    { slug: "floating-dock", title: "Floating dock", note: "Pairs with it: pin the dial to a corner with the safe area kept clear." },
    { slug: "menu", title: "Menu", note: "Alternative: more than six actions, or actions with descriptions." },
    { slug: "action-bar", title: "Action bar", note: "Alternative: actions on a selection rather than ways to create." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The trigger is a button with aria-haspopup=\"menu\", aria-expanded and aria-controls; the actions are a labelled role=\"menu\" of menuitems (aria-orientation follows the side) with tabIndex -1, moved with the arrow keys. A visible label is the menuitem's own text; a tooltip label is its aria-label. Disabled actions stay in the menu with aria-disabled so people know they exist."
      ]
    }
  ],
  whenToUse: ["A primary create action that has a few close variants, on a screen with room in one corner."],
  whenNotToUse: ["Unrelated actions: give each its own button.", "Desktop toolbars with space to spare: show the buttons.", "More than six actions: use a [Menu](/docs/menu)."]
};

export default meta;
