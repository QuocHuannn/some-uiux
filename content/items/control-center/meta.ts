import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "control-center",
  title: "Control Center",
  description:
    "Quick settings for a meeting room in one rounded panel: tiles that toggle with a press and grow into a detail sheet from their chevron, a dial you turn to set how long to hold the room (it counts on past the hour and warns when the hold runs into the next booking), and level bars for the speaker and the blinds that follow the hand from where you grab them and stretch past their ends.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["A room or device panel on a tablet by the door", "Quick settings tucked into a popover or a sidebar of a workspace app", "Instant switches and levels for one room or one device"],
  examples: [{ title: "Control Center", controls: ["Next booking", "In 40 min In 2.5 h None", "Last change"], registry: ["control-center", "segmented-control"] }],
  registry: ["control-center"],
  props: [
    {
      rows: [
        { name: "zones", type: "ControlCenterZone[]", default: "sampleZones", description: "Lighting zones in the Lights sheet: { id, label, defaultOn? }. The Lights tile is on while any zone is." },
        { name: "nextBooking", type: "{ title: string; at: Date } | null", default: "null", description: "The room's next booking. The hold sheet names it, and warns in amber with the minutes of overlap when the dial runs past it." },
        { name: "defaultHoldMinutes", type: "number", default: "30", description: "The dial's starting length, 10 to 180 in steps of 5. A press on the Hold tile holds for this long." },
        { name: "defaultSpeaker / defaultBlinds", type: "number", default: "45 / 20", description: "Starting levels, 0 to 100. Blinds count how far down they are." },
        { name: "formatTime", type: "(date: Date) => string", default: "short local time", description: "Formats the end of a hold and the booking time." },
        { name: "onStateChange", type: "(state: ControlCenterState) => void", description: "The whole state after every change: { heldUntil, holdMinutes, lights, scene, zones, micMuted, speaker, blinds }, including each step of a meter drag and a hold running out." },
        { name: "label", type: "string", default: "\"Room controls\"", description: "The panel's accessible name." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of zones or nextBooking is given. Pass one, and what is missing is left out. Without zones the Lights sheet has scenes only." },
      ],
    },
  ],
  handles: [
    "A sheet grows out of the tile it belongs to and shrinks back into it on close, with the grid behind made inert; Escape, the scrim and Close all go back, and focus returns to the chevron that opened it",
    "The dial adds up every turn, so 60 minutes is one lap and 95 is one lap and a half; past 10 or 180 it gives a little and springs back, and it lands on 5 minute steps",
    "Sheet edits to the hold apply on Hold or Update hold; End hold frees the room. A hold ends by itself when its time passes, and the tile goes back to Free",
    "A meter moves with the hand relative to the grab point, a quick press that does not move sets the level right there, and pulling past an end stretches the bar with resistance; it swells slightly while held and keeps vertical page scroll for touch",
    "Scenes turn the lights on with every zone when none was on; switching the last zone off turns the Lights tile off",
    "Clocks are read after mount and every 15 seconds, never during render, so the server and the browser render the same markup",
  ],
  states: [
    { state: "Tile pressed", moves: "Fill swaps between muted and solid", timing: "200ms" },
    { state: "Sheet opens / closes", moves: "Grows from the tile's box to the panel, contents rise in after; shrinks back on close", timing: "410ms glide / 280ms" },
    { state: "Dial released", moves: "Knob and number spring to the nearest 5 minutes", timing: "spring" },
    { state: "Meter held / released", moves: "Bar swells; a stretch past an end springs back", timing: "spring" },
    { state: "Reduced motion", moves: "Sheets fade without travel; dial and meters land at once", timing: "120ms" },
  ],
  worksWith: [
    { slug: "settings-layout", title: "Settings Layout", note: "Full settings pages behind the quick toggles." },
    { slug: "segmented-control", title: "Segmented Control", note: "The scene picker in the Lights sheet." },
    { slug: "switch", title: "Switch", note: "The zone switches." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The panel is a named section. Each tile is a button whose aria-pressed tells on from off; each chevron is a named button with aria-haspopup=\"dialog\". A sheet is a modal dialog named by its heading: focus moves to its first control, Tab and Shift+Tab stay inside, Escape closes it.",
        "The dial and both meters are sliders with readable values (\"45 minutes, until 14:35\", \"60% down\"). Dial keys: arrows by 5 minutes, Page Up and Page Down by 30, Home and End to 10 and 180. Meter keys: arrows by one step (1% for the speaker, 5% for the blinds), Page keys by 10% and 25%, Home and End to the ends. Starting and ending a hold is announced in a polite live region.",
      ],
    },
  ],
  whenToUse: ["A small panel of immediate controls: a few toggles, one duration, a couple of levels.", "Room, device or workspace quick settings that change things right away."],
  whenNotToUse: ["Settings that need saving, review or explanation: use [Settings Layout](/docs/settings-layout).", "A single toggle or level: use [Switch](/docs/switch) or [Slider](/docs/slider) on their own."],
};

export default meta;
