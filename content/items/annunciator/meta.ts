import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "annunciator",
  title: "Annunciator",
  description:
    "A panel of engraved lamp windows, one per condition. A lamp that comes on flashes until someone acknowledges it, then burns steady while the condition lasts; one that clears before anyone looked keeps blinking slowly in the dark. Press a lamp or Acknowledge, and hold Test lamps to check every bulb.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Plant, lab and facility screens where several conditions can be live at once and each one must be seen by a person",
    "On-call and operations consoles that separate 'something is wrong' from 'someone has seen it'",
    "Device dashboards (cold rooms, kilns, pumps, chargers) that mirror a physical alarm panel",
  ],
  examples: [
    { title: "Cold room", controls: ["Conditions", "Temp high Mains lost Door ajar Coil icing Defrost cycle Cooling on"], registry: ["annunciator", "button"] },
    { title: "Kiln with a shift log", controls: [], registry: ["annunciator", "button"] },
  ],
  registry: ["annunciator"],
  props: [
    {
      rows: [
        { name: "lamps", type: "{ id: string; label: string; tone?: \"warning\" | \"caution\" | \"advisory\" | \"normal\"; active: boolean }[]", description: "The windows in reading order. `active` is whether the condition is happening now; the panel works out new, acknowledged and cleared-unseen from its changes. Lamps already active when the panel first renders count as new." },
        { name: "label", type: "string", description: "Accessible name of the panel, e.g. \"Cold room B alarms\"." },
        { name: "columns", type: "number", default: "3", description: "Columns from 640px up. Phones always get two, so legends keep room to wrap." },
        { name: "onAcknowledge", type: "(ids: string[]) => void", description: "Called with the lamps someone acknowledged: one when a lamp is pressed, every unseen one from the Acknowledge button. Use it for a shift log or to sync other screens." },
        { name: "lampTest", type: "boolean", default: "true", description: "Shows the hold-to-test button that lights every window steady while it is held (pointer, Space or Enter)." },
        { name: "announce", type: "boolean", default: "true", description: "Reads each new alarm and each cleared condition once. Warnings use an assertive region, everything else a polite one. Turn it off when another part of the page already speaks for these alarms." },
        { name: "labels", type: "Partial<AnnunciatorLabels>", description: "Your own words for the buttons, the summary line and the announcements (acknowledge, nothing, test, raised, cleared, summary)." },
        { name: "className", type: "string", description: "Class on the panel." },
      ],
    },
  ],
  handles: [
    "One Tab stop for the windows: arrows move across and down the grid (mirrored in right-to-left pages), Home and End jump to the first and last, Enter or Space acknowledges the focused lamp",
    "Each window is a button named by its legend, its tone and its state ('new alarm, press to acknowledge', 'active, acknowledged', 'normal'); windows with nothing to acknowledge report aria-disabled but stay in the arrow order",
    "Every alarm is announced exactly once, when it starts; re-renders, acknowledgements and lamp tests say nothing, and the same alarm raised twice is read twice",
    "Flashing is once a second (a slower blink once every two seconds for cleared-unseen), well under the three-flashes-per-second limit; every lamp flashes on the same beat, so lamps raised at different moments never add up to a faster flicker, and each stops as soon as someone acknowledges",
    "The Acknowledge button never disappears or becomes disabled while focused: with nothing to acknowledge it says so and reports aria-disabled",
  ],
  states: [
    { state: "New alarm", moves: "Lamp flashes on and off; the legend swaps between dark ink and engraved grey", timing: "1s cycle, hard steps" },
    { state: "Acknowledged", moves: "Lamp burns steady", timing: "120ms fade in" },
    { state: "Cleared before seen", moves: "Lamp blinks slowly with the window mostly dark", timing: "2s cycle" },
    { state: "Lamp test", moves: "Every window lights steady while held", timing: "instant" },
    { state: "Off screen", moves: "Blinking pauses; state is kept", timing: "none" },
    { state: "Reduced motion", moves: "Nothing flashes: new lamps burn steady with a corner dot, cleared-unseen ones stay dark with a coloured dot", timing: "none" },
  ],
  worksWith: [
    { slug: "status-dot", title: "Status Dot", note: "A single live condition inline in a row or a header." },
    { slug: "alert", title: "Alert", note: "The explanation and next step for the alarm someone just acknowledged." },
    { slug: "dip-switch", title: "DIP Switch", note: "Another piece of the same hardware family for device settings." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Flashing follows WCAG 2.3.1: one flash a second at most, so it is never a seizure risk, and it ends when someone acknowledges the alarm (2.2.2). With reduced motion nothing flashes; a dot in the corner marks what nobody has seen yet.",
        "Colour never carries the meaning alone: every window's name includes its tone word and state, and the summary line under the panel counts unacknowledged and active conditions in text. The lamp colours and the dark panel are the same in light and dark mode, and the legend contrast is checked lit and unlit.",
      ],
    },
    {
      title: "New, acknowledged, cleared",
      paragraphs: [
        "The panel keeps the person's side of the alarm: which conditions they have seen. Your data only says what is active. A condition that ends unseen is not silently dropped; it blinks slowly until someone acknowledges that it happened. Removing a lamp from `lamps` forgets it.",
      ],
    },
  ],
  whenToUse: ["Several conditions that can be live at once, where each one has to be seen and acknowledged by a person, not just shown."],
  whenNotToUse: [
    "A single status: use [Status Dot](/docs/status-dot) or a badge.",
    "Messages that need words and actions: use [Alert](/docs/alert) or a toast.",
    "Long lists of events over time: use an activity feed or a log.",
  ],
};

export default meta;
